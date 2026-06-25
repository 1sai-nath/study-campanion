export type PriorityType = "high" | "medium" | "low";
export type TaskStatusType = "todo" | "completed";

export interface SubTask {
  id: string;
  text: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  deadline: string; // ISO date-time string
  priority: PriorityType;
  status: TaskStatusType;
  subtasks: SubTask[];
  category: string;
}

export interface StudyTrackStep {
  id: string;
  title: string;
  description: string;
  estimatedMinutes: number;
  resources: string[];
  completed: boolean;
}

export interface StudyTrack {
  id: string;
  title: string;
  description: string;
  estimatedHours: number;
  steps: StudyTrackStep[];
  status: "not-started" | "active" | "completed";
  createdAt: string;
}

export interface Flashcard {
  id: string;
  question: string;
  answer: string;
  know: boolean; // simple user rating: mastered or review-needed
}

export interface FlashcardDeck {
  id: string;
  title: string;
  description: string;
  cards: Flashcard[];
  createdAt: string;
}

export interface StudyNote {
  id: string;
  title: string;
  content: string;
  category: string;
  updatedAt: string;
}

export interface ProactiveSuggestion {
  title: string;
  description: string;
  type: "alert" | "suggestion" | "tip";
  priority: PriorityType;
  associatedTaskId?: string;
}

export interface RecommendedTrack {
  topic: string;
  justification: string;
  estimatedMinutes: number;
  steps: string[];
}

export interface AIAnalysis {
  proactiveSuggestions: ProactiveSuggestion[];
  recommendedTrack: RecommendedTrack;
  coachingInsight: string;
}
