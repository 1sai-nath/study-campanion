import { Task, StudyNote, StudyTrack, FlashcardDeck } from "../types";

export const DEFAULT_TASKS: Task[] = [
  {
    id: "task-1",
    title: "Algorithms Exam Preparation",
    description: "Review graph traversals (BFS, DFS) and Dijkstra's shortest path algorithm.",
    deadline: new Date(Date.now() + 1000 * 60 * 60 * 25).toISOString(), // ~25 hours from now (High Priority alert trigger!)
    priority: "high",
    status: "todo",
    category: "Computer Science",
    subtasks: [
      { id: "sub-1-1", text: "Implement Dijkstra's in TypeScript", completed: false },
      { id: "sub-1-2", text: "Solve 3 practice questions on BFS", completed: false },
      { id: "sub-1-3", text: "Read Chapter 4 of Cormen textbook", completed: false }
    ]
  },
  {
    id: "task-2",
    title: "History Essay Submission",
    description: "Write a 1500-word essay on the socio-economic impacts of the Industrial Revolution.",
    deadline: new Date(Date.now() + 1000 * 60 * 60 * 72).toISOString(), // 3 days from now
    priority: "medium",
    status: "todo",
    category: "Humanities",
    subtasks: [
      { id: "sub-2-1", text: "Brainstorm thesis and outline", completed: true },
      { id: "sub-2-2", text: "Find 3 reputable academic sources", completed: true },
      { id: "sub-2-3", text: "Draft introduction and body paragraphs", completed: false }
    ]
  },
  {
    id: "task-3",
    title: "Learn Tailwind CSS v4 Basics",
    description: "Read about the new @theme declarations and Vite integration.",
    deadline: new Date(Date.now() + 1000 * 60 * 60 * 120).toISOString(), // 5 days from now
    priority: "low",
    status: "todo",
    category: "Web Development",
    subtasks: [
      { id: "sub-3-1", text: "Read the Tailwind v4 upgrade guide", completed: true },
      { id: "sub-3-2", text: "Experiment with custom theme extensions", completed: false }
    ]
  }
];

export const DEFAULT_NOTES: StudyNote[] = [
  {
    id: "note-1",
    title: "Binary Tree Traversal Quick Notes",
    content: "Pre-order: Root -> Left -> Right.\nIn-order: Left -> Root -> Right (Produces sorted order for BST!).\nPost-order: Left -> Right -> Root.\nLevel-order: Breadth-First Search using a Queue. Time complexity is O(N) where N is number of nodes.",
    category: "Computer Science",
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString()
  },
  {
    id: "note-2",
    title: "Industrial Revolution - Great Britain",
    content: "Why Britain? Coal abundance, high wages, colony trade, and stable property laws.\nKey Inventions:\n- Steam Engine (James Watt)\n- Spinning Jenny (James Hargreaves)\n- Railroad expansion led to massive urban migration.",
    category: "Humanities",
    updatedAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString()
  }
];

export const DEFAULT_TRACKS: StudyTrack[] = [
  {
    id: "track-1",
    title: "React Hooks Deep Dive",
    description: "Master the mechanics of React's state, effect, and memoization hooks.",
    estimatedHours: 4,
    status: "active",
    createdAt: new Date().toISOString(),
    steps: [
      {
        id: "step-1-1",
        title: "Understand the Rules of Hooks",
        description: "Learn about the top-level execution rule, state preservation per call index, and fiber node mechanics.",
        estimatedMinutes: 45,
        resources: ["React Official Documentation - Rules of Hooks", "Dan Abramov's 'Overreacted' Blog"],
        completed: true
      },
      {
        id: "step-1-2",
        title: "Master useEffect Dependency Arrays",
        description: "Deep dive into primitive vs object references, stale closures, and cleanups.",
        estimatedMinutes: 60,
        resources: ["A Complete Guide to useEffect", "Practice with a custom auto-interval clock"],
        completed: false
      },
      {
        id: "step-1-3",
        title: "Learn Performance Hooks (useMemo, useCallback)",
        description: "Explore when to use optimization hooks and avoid over-use. Measure rendering speed differences.",
        estimatedMinutes: 60,
        resources: ["React DevTools Profiler", "Advanced React Patterns"],
        completed: false
      }
    ]
  }
];

export const DEFAULT_DECKS: FlashcardDeck[] = [
  {
    id: "deck-1",
    title: "Graph Algorithms Core Concepts",
    description: "Essential questions on BFS, DFS, Dijkstra, and cycle detection.",
    createdAt: new Date().toISOString(),
    cards: [
      {
        id: "card-1-1",
        question: "What is the time complexity of Dijkstra's algorithm with a binary heap?",
        answer: "O((V + E) log V) where V is the number of vertices and E is the number of edges.",
        know: false
      },
      {
        id: "card-1-2",
        question: "How does BFS determine the shortest path in an unweighted graph?",
        answer: "Since BFS explores nodes layer-by-layer (level order), the first time it visits a target node, it is guaranteed to be via the path with the fewest edges.",
        know: true
      },
      {
        id: "card-1-3",
        question: "What is the key difference between BFS and DFS traversal?",
        answer: "BFS uses a Queue data structure and explores neighbor nodes first, while DFS uses a Stack (or call stack recursion) and explores down a single branch as deeply as possible before backtracking.",
        know: false
      }
    ]
  }
];
