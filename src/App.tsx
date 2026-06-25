import { useState, useEffect } from "react";
import { Task, StudyNote, StudyTrack, FlashcardDeck, ProactiveSuggestion, RecommendedTrack } from "./types";
import {
  DEFAULT_TASKS,
  DEFAULT_NOTES,
  DEFAULT_TRACKS,
  DEFAULT_DECKS,
} from "./utils/defaultData";
import AICoachDashboard from "./components/AICoachDashboard";
import TaskPlanner from "./components/TaskPlanner";
import StudyTrackManager from "./components/StudyTrackManager";
import FlashcardStudio from "./components/FlashcardStudio";
import SmartNotepad from "./components/SmartNotepad";
import PomodoroTimer from "./components/PomodoroTimer";
import { Sparkles, ClipboardList, Compass, Layers, FileText, Zap, HelpCircle } from "lucide-react";
import Interactive3DBackground from "./components/Interactive3DBackground";
import { motion, AnimatePresence } from "motion/react";

// Pre-cached coaching suggestions to ensure beautiful fallback experience
const FALLBACK_INSIGHT = "Keep pushing forward! You have 1 highly urgent exam prep deadline approaching. Use focused 25-minute Pomodoro sprints to pace your learning.";
const FALLBACK_SUGGESTIONS: ProactiveSuggestion[] = [
  {
    title: "Urgent: Prepare for Algorithms Exam",
    description: "Your Algorithms Exam prep task is due in less than 24 hours. We recommend prioritizing Graph Traversals and BFS review sessions.",
    type: "alert",
    priority: "high",
    associatedTaskId: "task-1"
  },
  {
    title: "Draft Thesis Outline for History",
    description: "You have verified resources for the Industrial Revolution. Try drafting the outline sections today to secure steady progress.",
    type: "suggestion",
    priority: "medium",
    associatedTaskId: "task-2"
  },
  {
    title: "Synthesize Traversals Note",
    description: "We noticed you took detailed notes on Binary Tree traversals. Try converting these notes into interactive active-recall flashcards!",
    type: "tip",
    priority: "low"
  }
];
const FALLBACK_RECOMMENDED_TRACK: RecommendedTrack = {
  topic: "Data Structures & Tree Traversals",
  justification: "Derived from your binary tree traversal study notes to reinforce recursive search concepts prior to your Algorithms exam.",
  estimatedMinutes: 120,
  steps: ["Review Pre-order & In-order Traversal", "Practice Level-order (BFS) Recursion", "Analyze BST Time Complexity"]
};

export default function App() {
  const [activeTab, setActiveTab] = useState<"dashboard" | "tasks" | "tracks" | "flashcards" | "notes">("dashboard");

  // Core App States (loaded from localStorage or default static mock data)
  const [tasks, setTasks] = useState<Task[]>([]);
  const [notes, setNotes] = useState<StudyNote[]>([]);
  const [studyTracks, setStudyTracks] = useState<StudyTrack[]>([]);
  const [flashcardDecks, setFlashcardDecks] = useState<FlashcardDeck[]>([]);

  // AI Assistant States
  const [suggestions, setSuggestions] = useState<ProactiveSuggestion[]>([]);
  const [recommendedTrack, setRecommendedTrack] = useState<RecommendedTrack | null>(null);
  const [coachingInsight, setCoachingInsight] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  // Initialize and Sync LocalStorage
  useEffect(() => {
    const localTasks = localStorage.getItem("ai_companion_tasks");
    const localNotes = localStorage.getItem("ai_companion_notes");
    const localTracks = localStorage.getItem("ai_companion_tracks");
    const localDecks = localStorage.getItem("ai_companion_decks");

    const localSuggestions = localStorage.getItem("ai_companion_suggestions");
    const localRecTrack = localStorage.getItem("ai_companion_recommended_track");
    const localInsight = localStorage.getItem("ai_companion_insight");

    if (localTasks) setTasks(JSON.parse(localTasks));
    else setTasks(DEFAULT_TASKS);

    if (localNotes) setNotes(JSON.parse(localNotes));
    else setNotes(DEFAULT_NOTES);

    if (localTracks) setStudyTracks(JSON.parse(localTracks));
    else setStudyTracks(DEFAULT_TRACKS);

    if (localDecks) setFlashcardDecks(JSON.parse(localDecks));
    else setFlashcardDecks(DEFAULT_DECKS);

    if (localSuggestions) setSuggestions(JSON.parse(localSuggestions));
    else setSuggestions(FALLBACK_SUGGESTIONS);

    if (localRecTrack) setRecommendedTrack(JSON.parse(localRecTrack));
    else setRecommendedTrack(FALLBACK_RECOMMENDED_TRACK);

    if (localInsight) setCoachingInsight(localInsight);
    else setCoachingInsight(FALLBACK_INSIGHT);
  }, []);

  // Save to LocalStorage helpers
  const saveTasks = (newTasks: Task[]) => {
    setTasks(newTasks);
    localStorage.setItem("ai_companion_tasks", JSON.stringify(newTasks));
  };

  const saveNotes = (newNotes: StudyNote[]) => {
    setNotes(newNotes);
    localStorage.setItem("ai_companion_notes", JSON.stringify(newNotes));
  };

  const saveTracks = (newTracks: StudyTrack[]) => {
    setStudyTracks(newTracks);
    localStorage.setItem("ai_companion_tracks", JSON.stringify(newTracks));
  };

  const saveDecks = (newDecks: FlashcardDeck[]) => {
    setFlashcardDecks(newDecks);
    localStorage.setItem("ai_companion_decks", JSON.stringify(newDecks));
  };

  // AI Productivity Analysis Call
  const handleRefreshAnalysis = async () => {
    setIsAnalyzing(true);
    try {
      const response = await fetch("/api/ai/analyze-productivity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tasks: tasks.filter((t) => t.status === "todo"),
          notes,
          studyTracks: studyTracks.filter((t) => t.status !== "completed")
        })
      });

      if (!response.ok) {
        throw new Error("Failed to contact the AI Co-Pilot");
      }

      const data = await response.json();

      if (data.proactiveSuggestions) {
        setSuggestions(data.proactiveSuggestions);
        localStorage.setItem("ai_companion_suggestions", JSON.stringify(data.proactiveSuggestions));
      }
      if (data.recommendedTrack) {
        setRecommendedTrack(data.recommendedTrack);
        localStorage.setItem("ai_companion_recommended_track", JSON.stringify(data.recommendedTrack));
      }
      if (data.coachingInsight) {
        setCoachingInsight(data.coachingInsight);
        localStorage.setItem("ai_companion_insight", data.coachingInsight);
      }
    } catch (e: any) {
      console.warn("Using fallback/cached proactive suggestions. Configure Gemini API key for live analysis.", e);
      // fallback stays intact
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Run initial analysis shortly after startup if there's no custom cached values
  useEffect(() => {
    if (tasks.length > 0 && suggestions.length === FALLBACK_SUGGESTIONS.length && coachingInsight === FALLBACK_INSIGHT) {
      // Lazy, non-blocking initial fetch on startup
      setTimeout(() => {
        handleRefreshAnalysis();
      }, 1500);
    }
  }, [tasks]);

  // Tasks Handlers
  const handleAddTask = (taskData: Omit<Task, "id" | "status">) => {
    const newTask: Task = {
      ...taskData,
      id: `task-${Date.now()}`,
      status: "todo"
    };
    const updated = [newTask, ...tasks];
    saveTasks(updated);
  };

  const handleUpdateTask = (updatedTask: Task) => {
    const updated = tasks.map((t) => (t.id === updatedTask.id ? updatedTask : t));
    saveTasks(updated);
  };

  const handleDeleteTask = (id: string) => {
    const updated = tasks.filter((t) => t.id !== id);
    saveTasks(updated);
  };

  // Tracks Handlers
  const handleAddTrack = (track: StudyTrack) => {
    const updated = [track, ...studyTracks];
    saveTracks(updated);
  };

  const handleUpdateTrack = (updatedTrack: StudyTrack) => {
    const updated = studyTracks.map((t) => (t.id === updatedTrack.id ? updatedTrack : t));
    saveTracks(updated);
  };

  const handleDeleteTrack = (id: string) => {
    const updated = studyTracks.filter((t) => t.id !== id);
    saveTracks(updated);
  };

  // Flashcards Handlers
  const handleAddDeck = (deck: FlashcardDeck) => {
    const updated = [deck, ...flashcardDecks];
    saveDecks(updated);
  };

  const handleUpdateDeck = (updatedDeck: FlashcardDeck) => {
    const updated = flashcardDecks.map((d) => (d.id === updatedDeck.id ? updatedDeck : d));
    saveDecks(updated);
  };

  const handleDeleteDeck = (id: string) => {
    const updated = flashcardDecks.filter((d) => d.id !== id);
    saveDecks(updated);
  };

  const handleImportFlashcards = (importedDeckData: Omit<FlashcardDeck, "id" | "createdAt">) => {
    const newDeck: FlashcardDeck = {
      ...importedDeckData,
      id: `deck-${Date.now()}`,
      createdAt: new Date().toISOString()
    };
    const updated = [newDeck, ...flashcardDecks];
    saveDecks(updated);
    setActiveTab("flashcards");
  };

  // Notes Handlers
  const handleAddNote = (noteData: Omit<StudyNote, "id" | "updatedAt">) => {
    const newNote: StudyNote = {
      ...noteData,
      id: `note-${Date.now()}`,
      updatedAt: new Date().toISOString()
    };
    const updated = [newNote, ...notes];
    saveNotes(updated);
  };

  const handleUpdateNote = (updatedNote: StudyNote) => {
    const updated = notes.map((n) => (n.id === updatedNote.id ? updatedNote : n));
    saveNotes(updated);
  };

  const handleDeleteNote = (id: string) => {
    const updated = notes.filter((n) => n.id !== id);
    saveNotes(updated);
  };

  // Interactive UI Actions Triggered from Coach Suggestions
  const onTriggerRecommendedTrack = (rec: RecommendedTrack) => {
    const newTrack: StudyTrack = {
      id: `track-${Date.now()}`,
      title: rec.topic,
      description: rec.justification,
      estimatedHours: Math.ceil(rec.estimatedMinutes / 60),
      createdAt: new Date().toISOString(),
      status: "active",
      steps: rec.steps.map((stepTitle, idx) => ({
        id: `step-${Date.now()}-${idx}`,
        title: stepTitle,
        description: `Independently study, read, and test yourself on: "${stepTitle}". Use notepad to write takeaways.`,
        estimatedMinutes: Math.round(rec.estimatedMinutes / rec.steps.length),
        resources: [stepTitle, `${rec.topic} tutorial`],
        completed: false
      }))
    };
    handleAddTrack(newTrack);
    setActiveTab("tracks");
  };

  const onScrollToTask = (taskId: string) => {
    setActiveTab("tasks");
    setTimeout(() => {
      const el = document.getElementById(`task-item-${taskId}`);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.classList.add("ring-2", "ring-indigo-500", "transition-all");
        setTimeout(() => {
          el.classList.remove("ring-2", "ring-indigo-500");
        }, 3000);
      }
    }, 100);
  };

  const onFocusSessionComplete = (minutes: number) => {
    // Notify user of completion and trigger study track / task update and AI suggestions rebuild
    setTimeout(() => {
      handleRefreshAnalysis();
    }, 2000);
  };

  return (
    <div className="min-h-screen bg-transparent text-slate-200 font-sans flex flex-col antialiased relative overflow-hidden">
      {/* Interactive 3D Background with cursor tracking */}
      <Interactive3DBackground />
      
      {/* Decorative ambient glowing background blobs */}
      <div className="absolute top-[-200px] left-1/4 w-[500px] h-[500px] bg-indigo-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-100px] right-1/4 w-[600px] h-[600px] bg-violet-500/10 rounded-full blur-[140px] pointer-events-none" />

      {/* Premium Frosted Glass Header */}
      <header className="bg-slate-950/40 border-b border-white/10 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            
            {/* Title / Brand logo */}
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-indigo-600/40 border border-indigo-500/30 rounded-xl flex items-center justify-center text-white shadow-lg shadow-indigo-500/10">
                <Sparkles className="h-5 w-5 fill-indigo-300 text-indigo-200" />
              </div>
              <div>
                <h1 className="text-sm font-extrabold text-white tracking-tight font-display">
                  StudyCo-Pilot
                </h1>
                <p className="text-[10px] text-slate-400 font-medium">AI Productivity Companion</p>
              </div>
            </div>

            {/* Navigation Tabs (Glass Style) */}
            <nav className="flex space-x-1 bg-white/5 border border-white/10 p-1 rounded-xl backdrop-blur-sm">
              <button
                id="tab-dashboard"
                onClick={() => setActiveTab("dashboard")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  activeTab === "dashboard"
                    ? "bg-white/10 border border-white/15 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Dashboard</span>
              </button>

              <button
                id="tab-tasks"
                onClick={() => setActiveTab("tasks")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  activeTab === "tasks"
                    ? "bg-white/10 border border-white/15 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <ClipboardList className="h-3.5 w-3.5" />
                <span>Planner</span>
              </button>

              <button
                id="tab-tracks"
                onClick={() => setActiveTab("tracks")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  activeTab === "tracks"
                    ? "bg-white/10 border border-white/15 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Compass className="h-3.5 w-3.5" />
                <span>Tracks</span>
              </button>

              <button
                id="tab-flashcards"
                onClick={() => setActiveTab("flashcards")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  activeTab === "flashcards"
                    ? "bg-white/10 border border-white/15 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Flashcards</span>
              </button>

              <button
                id="tab-notes"
                onClick={() => setActiveTab("notes")}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all ${
                  activeTab === "notes"
                    ? "bg-white/10 border border-white/15 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                <FileText className="h-3.5 w-3.5" />
                <span>Notes</span>
              </button>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
        
        {/* Tab Router Switch with fluid transition */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.22, ease: "easeInOut" }}
            className="w-full"
          >
            {activeTab === "dashboard" && (
              <div className="space-y-6">
                
                {/* Proactive AI Coach Core panel */}
                <AICoachDashboard
                  tasks={tasks}
                  notes={notes}
                  studyTracks={studyTracks}
                  suggestions={suggestions}
                  recommendedTrack={recommendedTrack}
                  coachingInsight={coachingInsight}
                  isAnalyzing={isAnalyzing}
                  onRefreshAnalysis={handleRefreshAnalysis}
                  onTriggerRecommendedTrack={onTriggerRecommendedTrack}
                  onScrollToTask={onScrollToTask}
                />

                {/* Bottom Row: Quick Focus Timer alongside stats recap */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  {/* Pomodoro Focus session */}
                  <div className="md:col-span-2">
                    <PomodoroTimer onFocusSessionComplete={onFocusSessionComplete} />
                  </div>

                  {/* Study Stats & Quick Tips recap */}
                  <div className="md:col-span-1 bg-white/5 border border-white/10 backdrop-blur-lg rounded-3xl p-6 shadow-xl flex flex-col justify-between text-slate-200">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-1.5 mb-4">
                        <Zap className="h-4.5 w-4.5 text-indigo-400 fill-indigo-400/20" />
                        Focus Stats Recap
                      </h3>
                      
                      <div className="space-y-3.5 text-xs">
                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                          <span className="text-slate-400 font-medium">Active Planned Tasks</span>
                          <span className="font-bold text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                            {tasks.filter((t) => t.status === "todo").length} active
                          </span>
                        </div>

                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                          <span className="text-slate-400 font-medium">AI Study Tracks Activated</span>
                          <span className="font-bold text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                            {studyTracks.length} roadmaps
                          </span>
                        </div>

                        <div className="flex items-center justify-between border-b border-white/5 pb-2">
                          <span className="text-slate-400 font-medium">Flashcard Decks Built</span>
                          <span className="font-bold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                            {flashcardDecks.length} decks
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="bg-white/5 rounded-2xl p-3 border border-white/10 text-[11px] leading-relaxed text-slate-400 mt-5">
                      🚀 <strong>Action tip:</strong> Update your task deadlines in the Planner tab, then click <strong>"Refresh My Day"</strong> to let the Coach build a personalized study roadmap!
                    </div>
                  </div>

                </div>
              </div>
            )}

            {activeTab === "tasks" && (
              <TaskPlanner
                tasks={tasks}
                onAddTask={handleAddTask}
                onUpdateTask={handleUpdateTask}
                onDeleteTask={handleDeleteTask}
              />
            )}

            {activeTab === "tracks" && (
              <StudyTrackManager
                tracks={studyTracks}
                notes={notes}
                onAddTrack={handleAddTrack}
                onUpdateTrack={handleUpdateTrack}
                onDeleteTrack={handleDeleteTrack}
              />
            )}

            {activeTab === "flashcards" && (
              <FlashcardStudio
                decks={flashcardDecks}
                onAddDeck={handleAddDeck}
                onUpdateDeck={handleUpdateDeck}
                onDeleteDeck={handleDeleteDeck}
              />
            )}

            {activeTab === "notes" && (
              <SmartNotepad
                notes={notes}
                onAddNote={handleAddNote}
                onUpdateNote={handleUpdateNote}
                onDeleteNote={handleDeleteNote}
                onImportFlashcards={handleImportFlashcards}
              />
            )}
          </motion.div>
        </AnimatePresence>

      </main>

      {/* Footer */}
      <footer className="bg-slate-950/20 border-t border-white/10 py-6 mt-12 text-center text-xs text-slate-400 relative z-10">
        <p className="font-medium">StudyCo-Pilot — Proactive AI-Powered Productivity Workspace</p>
        <p className="text-[10px] text-slate-500 mt-1">Harnessing Gemini-3.5-Flash for intelligent, automated learning roadmaps.</p>
      </footer>
    </div>
  );
}
