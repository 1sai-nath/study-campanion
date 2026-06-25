import express from "express";
import path from "path";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "10mb" }));

// Lazy initializer for Google GenAI to avoid crashing if API key is not defined at startup
let aiClient: GoogleGenAI | null = null;

function getAi(): GoogleGenAI {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      throw new Error("GEMINI_API_KEY environment variable is not defined. Please add your Gemini API key in the Secrets panel in AI Studio UI.");
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

// Helper to retry transient requests with exponential backoff
async function retryWithBackoff<T>(fn: () => Promise<T>, retries = 2, delay = 1000): Promise<T> {
  try {
    return await fn();
  } catch (error: any) {
    const isTransient = 
      error?.status === 503 || 
      error?.code === 503 || 
      error?.status === 429 || 
      error?.code === 429 || 
      String(error?.message || "").includes("503") ||
      String(error || "").includes("503");

    if (retries > 0 && isTransient) {
      console.warn(`Transient API error encountered. Retrying in ${delay}ms... (${retries} retries left)`);
      await new Promise((resolve) => setTimeout(resolve, delay));
      return retryWithBackoff(fn, retries - 1, delay * 2);
    }
    throw error;
  }
}

// Programmatic fallback generator for Productivity Analysis if Gemini is overloaded
function generateProgrammaticFallback(tasks: any[], notes: any[], studyTracks: any[]) {
  const suggestions: any[] = [];
  let coachingInsight = "Keep pushing forward! Consistency is the secret of learning. Take it one task at a time.";
  let recommendedTopic = "General Study & Revision Techniques";
  let recommendedJustification = "Establish a balanced study workflow to organize your tasks and retain information better.";
  let recommendedSteps = [
    "Plan your session goals using the SMART technique",
    "Revise your notes and summarize key points",
    "Complete interactive flashcards or quiz questions",
    "Conduct a mock exam or quick reflection session"
  ];

  const now = new Date();
  const activeTasks = tasks.filter((t: any) => t.status !== "completed");
  const urgentTasks = activeTasks.filter((t: any) => {
    if (!t.dueDate) return false;
    const due = new Date(t.dueDate);
    const diffHours = (due.getTime() - now.getTime()) / (1000 * 60 * 60);
    return diffHours > 0 && diffHours <= 48;
  });

  if (urgentTasks.length > 0) {
    const mainUrgent = urgentTasks[0];
    suggestions.push({
      title: `Urgent Deadline: ${mainUrgent.title}`,
      description: `This task is due very soon (${new Date(mainUrgent.dueDate).toLocaleDateString()}). Prioritize this session for active recall and deep study.`,
      type: "alert",
      priority: "high",
      associatedTaskId: mainUrgent.id
    });
    coachingInsight = `Focus on your upcoming deadline: "${mainUrgent.title}". Break it down into smaller, bite-sized study blocks.`;
  }

  const highPriorityTasks = activeTasks.filter((t: any) => t.priority === "high" && !urgentTasks.some((ut) => ut.id === t.id));
  if (highPriorityTasks.length > 0) {
    const mainHigh = highPriorityTasks[0];
    suggestions.push({
      title: `Prioritize ${mainHigh.title}`,
      description: `As a high-priority task, allocating time today will reduce exam-week stress. Try a focused 25-minute study sprint.`,
      type: "suggestion",
      priority: "high",
      associatedTaskId: mainHigh.id
    });
  }

  if (notes.length > 0) {
    const latestNote = notes[0];
    recommendedTopic = `${latestNote.title} Mastery`;
    recommendedJustification = `Based on your recent study note under the category '${latestNote.category || "General"}', let's deepen your conceptual understanding.`;
    recommendedSteps = [
      `Review key terms in "${latestNote.title}"`,
      "Create custom flashcards for the active concepts",
      "Do active recall practice of the challenging sections",
      "Solve a practical study problem or summarize main takeaways"
    ];

    suggestions.push({
      title: `Review: ${latestNote.title}`,
      description: `You've made great notes on this topic. Converting them to flashcards or active recall questions will improve retention.`,
      type: "tip",
      priority: "medium"
    });
  } else if (activeTasks.length > 0) {
    const firstTask = activeTasks[0];
    recommendedTopic = `${firstTask.title} Preparation`;
    recommendedJustification = `We recommend building a structured study track specifically to conquer: "${firstTask.title}".`;
    recommendedSteps = [
      `Outline the requirements for "${firstTask.title}"`,
      "Deconstruct complex concepts and take smart notes",
      "Perform a focused Pomodoro session to draft or practice",
      "Review study tracks and check off completed subtasks"
    ];
  }

  if (suggestions.length === 0) {
    suggestions.push({
      title: "Establish a Study Routine",
      description: "Start by writing down your study topics as notes, setting deadlines, and tracking progress with custom roadmaps.",
      type: "suggestion",
      priority: "medium"
    });
    suggestions.push({
      title: "Pomodoro Technique Tip",
      description: "Studying in 25-minute intervals separated by short breaks is proven to maintain peak mental focus and reduce fatigue.",
      type: "tip",
      priority: "low"
    });
  }

  return {
    proactiveSuggestions: suggestions,
    recommendedTrack: {
      topic: recommendedTopic,
      justification: recommendedJustification,
      estimatedMinutes: 120,
      steps: recommendedSteps
    },
    coachingInsight: coachingInsight
  };
}

// Programmatic fallback generator for Study Tracks if Gemini is overloaded
function generateProgrammaticStudyTrackFallback(topic: string, notesContext?: string) {
  return {
    title: `${topic} Roadmap`,
    description: `A customized learning roadmap compiled to help you master "${topic}".`,
    estimatedHours: 4,
    steps: [
      {
        id: "step-1",
        title: `Introduction to ${topic}`,
        description: `Read introductory articles or watch foundational tutorials about "${topic}". Take clean, categorized notes on core vocabulary.`,
        estimatedMinutes: 45,
        resources: [`Foundations of ${topic}`, `MDN/Google Search: ${topic} guide`]
      },
      {
        id: "step-2",
        title: `Core Principles & Architecture`,
        description: `Explore structural blocks, practical use-cases, and common pitfalls associated with "${topic}". Work through standard practice cases.`,
        estimatedMinutes: 60,
        resources: [`${topic} deep dive`, `${topic} tutorials for beginners`]
      },
      {
        id: "step-3",
        title: `Hands-on Practice & Exercises`,
        description: `Build a small practice prototype, solve challenges, or write an active recall summary in your Notepad detailing how "${topic}" operates.`,
        estimatedMinutes: 90,
        resources: [`${topic} interactive exercises`, `Practice problems on ${topic}`]
      },
      {
        id: "step-4",
        title: `Comprehensive Review & Active Recall`,
        description: `Use Flashcards to self-test on critical concepts. Explain the topic out loud to consolidate your understanding.`,
        estimatedMinutes: 45,
        resources: [`${topic} flashcard deck`, `Final checklist for ${topic}`]
      }
    ]
  };
}

// Programmatic fallback generator for Flashcards if Gemini is overloaded
function generateProgrammaticFlashcardsFallback(content: string, count: number = 6) {
  const cleanContent = content.trim();
  const sentences = cleanContent.split(/[.!?]+/).map(s => s.trim()).filter(s => s.length > 10);
  
  const flashcards: any[] = [];
  
  if (sentences.length >= 2) {
    const limit = Math.min(count, sentences.length);
    for (let i = 0; i < limit; i++) {
      const sentence = sentences[i];
      const words = sentence.split(/\s+/);
      if (words.length > 5) {
        const candidates = words.filter(w => w.length > 5 && !/^(the|should|would|could|about|there|their|these|those)$/i.test(w));
        const blankWord = candidates.length > 0 ? candidates[Math.floor(Math.random() * candidates.length)] : words[0];
        
        const cleanBlankWord = blankWord.replace(/[^a-zA-Z]/g, "");
        const questionText = sentence.replace(blankWord, "_____");
        
        flashcards.push({
          question: `Fill in the blank for active recall:\n"${questionText}"`,
          answer: `The blank word is: "${cleanBlankWord}". Full sentence: "${sentence}"`
        });
      } else {
        flashcards.push({
          question: `Summarize or define the following concept in your own words:\n"${sentence}"`,
          answer: `This relates to: "${sentence}". Ensure your explanation covers all the main keywords.`
        });
      }
    }
  }

  const topicName = cleanContent.substring(0, 40) + (cleanContent.length > 40 ? "..." : "");
  const genericQuestions = [
    {
      question: `What are the core foundational pillars of: "${topicName}"?`,
      answer: `The core pillars of "${topicName}" include its central definition, main use-cases, and how it differentiates from related subjects.`
    },
    {
      question: `Can you explain the main real-world application of: "${topicName}"?`,
      answer: `It is commonly used to solve practical problems, streamline workflows, or provide structured methodologies in its respective field.`
    },
    {
      question: `What is the most common mistake or misconception when learning: "${topicName}"?`,
      answer: `Misconceptions typically involve confusing introductory concepts with advanced execution, or neglecting active, hands-on practice.`
    },
    {
      question: `How would you explain the significance of "${topicName}" to a beginner?`,
      answer: `Focus on explaining the 'why' before the 'how'. Focus on key benefits, primary rules, and basic terms.`
    }
  ];

  while (flashcards.length < count) {
    const idx = flashcards.length % genericQuestions.length;
    flashcards.push(genericQuestions[idx]);
  }

  return { flashcards: flashcards.slice(0, count) };
}

// 1. Proactive Productivity & Goal Coach Endpoint
app.post("/api/ai/analyze-productivity", async (req, res) => {
  const { tasks = [], notes = [], studyTracks = [] } = req.body;
  try {
    const ai = getAi();

    const prompt = `
You are a proactive, supportive, and highly organized AI Productivity and Goal Coach. 
Analyze the user's current status and provide actionable suggestions, alerts, and insights to assist them in planning, prioritizing, and completing tasks before deadlines are missed.

Current Tasks:
${JSON.stringify(tasks, null, 2)}

Current Notes:
${JSON.stringify(notes.map((n: any) => ({ title: n.title, content: n.content, category: n.category })), null, 2)}

Active Study Tracks:
${JSON.stringify(studyTracks, null, 2)}

Instructions:
1. Examine task deadlines. Highlight anything urgent (due in less than 48 hours) or tasks at high risk of being missed, creating an 'alert' or 'suggestion'.
2. Compare notes and tasks. If a note content is relevant to an upcoming task or study track, mention it as a 'tip' or 'suggestion' (e.g. "We noticed you took notes on 'Linear Algebra'. Don't forget your upcoming exam task!").
3. Suggest one concrete study track topic matching their current tasks or notes that they could create to help them study.
4. Draft an encouraging, non-judgmental coaching insight to boost their motivation. Do not exceed 2 sentences.

Ensure all outputs are clear, friendly, and practical.
`;

    // Wrap in retryWithBackoff for robust transient error handling
    const response = await retryWithBackoff(() => 
      ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              proactiveSuggestions: {
                type: Type.ARRAY,
                description: "Urgent alerts, smart prioritization suggestions, and helpful tips.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING, description: "A punchy, informative title." },
                    description: { type: Type.STRING, description: "Detailed actionable advice." },
                    type: { type: Type.STRING, description: "Must be: alert (red/warning), suggestion (blue/actionable), or tip (green/insight)." },
                    priority: { type: Type.STRING, description: "Must be: high, medium, or low." },
                    associatedTaskId: { type: Type.STRING, description: "The ID of the task this suggestion is related to, if any. Otherwise leave empty." }
                  },
                  required: ["title", "description", "type", "priority"]
                }
              },
              recommendedTrack: {
                type: Type.OBJECT,
                description: "A recommended new study track they should create.",
                properties: {
                  topic: { type: Type.STRING, description: "Suggested topic name." },
                  justification: { type: Type.STRING, description: "Why we recommend this based on notes or tasks." },
                  estimatedMinutes: { type: Type.INTEGER, description: "Estimated focus time in minutes." },
                  steps: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "3-4 direct actionable learning steps for this track."
                  }
                },
                required: ["topic", "justification", "estimatedMinutes", "steps"]
              },
              coachingInsight: { 
                type: Type.STRING, 
                description: "A short, encouraging statement directly addressing the user (max 2 sentences)." 
              }
            },
            required: ["proactiveSuggestions", "recommendedTrack", "coachingInsight"]
          }
        }
      })
    );

    const resultText = response.text || "{}";
    res.json(JSON.parse(resultText));
  } catch (error: any) {
    console.warn("Unable to generate live AI productivity analysis, using intelligent programmatic fallback:", error?.message || error);
    // Return custom fallback so UI remains fully operational and delightful
    const fallbackData = generateProgrammaticFallback(tasks, notes, studyTracks);
    res.json({
      ...fallbackData,
      isFallback: true
    });
  }
});

// 2. Study Track Generator Endpoint
app.post("/api/ai/generate-study-track", async (req, res) => {
  const { topic, notesContext = "" } = req.body;
  if (!topic) {
    return res.status(400).json({ error: "Topic is required" });
  }

  try {
    const ai = getAi();
    const prompt = `
Create a highly structured, progressive study track/roadmap for the topic: "${topic}".
${notesContext ? `Use the following notes for context to personalize it:\n${notesContext}` : ""}

Provide 4 to 6 progressive learning steps. Each step must build on the previous one. Each step should include practical instructions, estimated time (in minutes), and 1-2 suggested resources (e.g., "Read documentation on MDN", "Build a small demo in the playground").
`;

    const response = await retryWithBackoff(() => 
      ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING, description: "A high-quality title for the study track." },
              description: { type: Type.STRING, description: "A summary of what this study track will achieve." },
              estimatedHours: { type: Type.NUMBER, description: "Overall estimated hours to complete this track." },
              steps: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING, description: "A unique slug or ID like step-1" },
                    title: { type: Type.STRING, description: "Title of the step." },
                    description: { type: Type.STRING, description: "Clear, specific instructions for what to study/do." },
                    estimatedMinutes: { type: Type.INTEGER, description: "Estimated time for this step in minutes." },
                    resources: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                      description: "Specific websites, documentation, or exercises to look at."
                    }
                  },
                  required: ["id", "title", "description", "estimatedMinutes", "resources"]
                }
              }
            },
            required: ["title", "description", "estimatedHours", "steps"]
          }
        }
      })
    );

    const resultText = response.text || "{}";
    res.json(JSON.parse(resultText));
  } catch (error: any) {
    console.warn(`Unable to generate live AI study track for "${topic}", using intelligent programmatic fallback:`, error?.message || error);
    const fallbackTrack = generateProgrammaticStudyTrackFallback(topic, notesContext);
    res.json({
      ...fallbackTrack,
      isFallback: true
    });
  }
});

// 3. AI Flashcard Generator Endpoint
app.post("/api/ai/generate-flashcards", async (req, res) => {
  const { content, count = 6 } = req.body;
  if (!content) {
    return res.status(400).json({ error: "Study content or topic is required to generate flashcards." });
  }

  try {
    const ai = getAi();
    const prompt = `
Create exactly ${count} educational flashcards based on the following text or topic:
"${content}"

Ensure the cards utilize active recall:
- The question should be challenging, clear, and prompt the user to explain or define a concept.
- The answer should be concise (1-3 sentences) but highly informative.
`;

    const response = await retryWithBackoff(() => 
      ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              flashcards: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    question: { type: Type.STRING, description: "The front side question." },
                    answer: { type: Type.STRING, description: "The back side answer (concise explanation)." }
                  },
                  required: ["question", "answer"]
                }
              }
            },
            required: ["flashcards"]
          }
        }
      })
    );

    const resultText = response.text || "{}";
    res.json(JSON.parse(resultText));
  } catch (error: any) {
    console.warn("Unable to generate live AI flashcards, using intelligent programmatic fallback:", error?.message || error);
    const fallbackCards = generateProgrammaticFlashcardsFallback(content, count);
    res.json({
      ...fallbackCards,
      isFallback: true
    });
  }
});

// Start the Express + Vite server wrapped inside an async container to resolve ESM vs CJS packaging
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Full-stack server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start full-stack server:", err);
});
