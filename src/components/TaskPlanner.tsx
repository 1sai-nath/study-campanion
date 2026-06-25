import React, { useState, FormEvent } from "react";
import { Task, PriorityType, SubTask } from "../types";
import { Calendar, AlertCircle, Plus, Trash2, CheckCircle, Circle, ClipboardList, CheckSquare, Clock } from "lucide-react";

interface TaskPlannerProps {
  tasks: Task[];
  onAddTask: (task: Omit<Task, "id" | "status">) => void;
  onUpdateTask: (task: Task) => void;
  onDeleteTask: (id: string) => void;
}

export default function TaskPlanner({ tasks, onAddTask, onUpdateTask, onDeleteTask }: TaskPlannerProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState<PriorityType>("medium");
  const [category, setCategory] = useState("Study");
  const [subtasksInput, setSubtasksInput] = useState<string>("");

  // Helper to format remaining time human-readably
  const getRelativeDeadline = (deadlineStr: string) => {
    const diff = new Date(deadlineStr).getTime() - Date.now();
    if (diff < 0) {
      return { text: "Overdue", style: "text-rose-400 font-semibold bg-rose-500/10 border border-rose-500/20" };
    }
    const mins = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) {
      return { 
        text: `Due in ${days} ${days === 1 ? "day" : "days"}`, 
        style: days <= 1 ? "text-amber-300 bg-amber-500/10 border border-amber-500/20 font-medium" : "text-slate-300 bg-white/5 border border-white/10" 
      };
    }
    if (hours > 0) {
      return { text: `Due in ${hours}h`, style: "text-rose-400 bg-rose-500/10 border border-rose-500/20 font-bold animate-pulse" };
    }
    return { text: `Due in ${mins}m`, style: "text-rose-400 bg-rose-500/10 border border-rose-500/20 font-bold animate-pulse" };
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !deadline) return;

    // Split subtasks by line
    const subs: SubTask[] = subtasksInput
      .split("\n")
      .map((line, idx) => line.trim())
      .filter((line) => line.length > 0)
      .map((text, idx) => ({
        id: `sub-${Date.now()}-${idx}`,
        text,
        completed: false
      }));

    onAddTask({
      title,
      description,
      deadline: new Date(deadline).toISOString(),
      priority,
      category: category || "Study",
      subtasks: subs
    });

    // Reset Form
    setTitle("");
    setDescription("");
    setDeadline("");
    setPriority("medium");
    setCategory("Study");
    setSubtasksInput("");
    setIsAdding(false);
  };

  const toggleTaskStatus = (task: Task) => {
    onUpdateTask({
      ...task,
      status: task.status === "completed" ? "todo" : "completed"
    });
  };

  const toggleSubtask = (task: Task, subtaskId: string) => {
    const updatedSubtasks = task.subtasks.map((st) =>
      st.id === subtaskId ? { ...st, completed: !st.completed } : st
    );

    // If all subtasks completed, recommend completing the task, or keep it separate
    onUpdateTask({
      ...task,
      subtasks: updatedSubtasks
    });
  };

  const getPriorityBadge = (p: PriorityType) => {
    switch (p) {
      case "high":
        return <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-rose-500/10 text-rose-300 border border-rose-500/20">High</span>;
      case "medium":
        return <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-amber-500/10 text-amber-300 border border-amber-500/20">Medium</span>;
      case "low":
        return <span className="px-2 py-0.5 text-[10px] font-bold uppercase rounded bg-blue-500/10 text-blue-300 border border-blue-500/20">Low</span>;
    }
  };

  return (
    <div id="task-planner-root" className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-3xl shadow-xl p-6 text-slate-200">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <ClipboardList className="h-5 w-5 text-indigo-400" />
          Proactive Task Planner
        </h3>
        <button
          id="add-task-toggle-btn"
          onClick={() => setIsAdding(!isAdding)}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-white/5 border border-white/10 text-slate-200 hover:bg-white/10 transition-all"
        >
          <Plus className="h-3.5 w-3.5" />
          {isAdding ? "Cancel" : "Add Task"}
        </button>
      </div>

      {isAdding && (
        <form id="add-task-form" onSubmit={handleFormSubmit} className="bg-white/5 border border-white/10 rounded-2xl p-4 mb-6">
          <h4 className="text-sm font-semibold text-white mb-3">Create New Priority Task</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Task Title *</label>
              <input
                id="task-title-input"
                type="text"
                required
                placeholder="e.g. Prepare for Physics quiz"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full text-xs bg-slate-950/40 border border-white/10 text-white rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 outline-none placeholder-slate-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Deadline Date & Time *</label>
              <input
                id="task-deadline-input"
                type="datetime-local"
                required
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full text-xs bg-slate-950/40 border border-white/10 text-white rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>

          <div className="mb-3">
            <label className="block text-xs font-medium text-slate-400 mb-1">Description</label>
            <textarea
              id="task-desc-input"
              rows={2}
              placeholder="Provide context, references, or instructions..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full text-xs bg-slate-950/40 border border-white/10 text-white rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 outline-none resize-none placeholder-slate-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Priority</label>
              <select
                id="task-priority-input"
                value={priority}
                onChange={(e) => setPriority(e.target.value as PriorityType)}
                className="w-full text-xs bg-slate-950/40 border border-white/10 text-white rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 outline-none"
              >
                <option value="high" className="bg-slate-900 text-white">🔥 High Priority (Strict Deadline)</option>
                <option value="medium" className="bg-slate-900 text-white">⚡ Medium Priority</option>
                <option value="low" className="bg-slate-900 text-white">🌱 Low Priority (Flexible)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Subject / Category</label>
              <input
                id="task-category-input"
                type="text"
                placeholder="e.g. Computer Science, Humanities"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-xs bg-slate-950/40 border border-white/10 text-white rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 outline-none placeholder-slate-500"
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="block text-xs font-medium text-slate-400 mb-1">
              Checklist / Subtasks <span className="text-[10px] text-slate-500 font-normal">(One per line)</span>
            </label>
            <textarea
              id="task-subtasks-input"
              rows={2}
              placeholder="Step 1: Read lecture notes&#10;Step 2: Solve past papers"
              value={subtasksInput}
              onChange={(e) => setSubtasksInput(e.target.value)}
              className="w-full text-xs bg-slate-950/40 border border-white/10 text-white rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 outline-none resize-none placeholder-slate-500"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              id="task-cancel-btn"
              type="button"
              onClick={() => setIsAdding(false)}
              className="px-3 py-1.5 text-xs font-medium text-slate-400 rounded-lg hover:bg-white/5 hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              id="task-save-btn"
              type="submit"
              className="px-4 py-1.5 text-xs font-semibold text-white bg-indigo-600/80 border border-indigo-500/30 hover:bg-indigo-500 rounded-lg shadow-lg shadow-indigo-500/10 transition-all"
            >
              Add Priority Task
            </button>
          </div>
        </form>
      )}

      {/* Task List */}
      {tasks.length === 0 ? (
        <div className="text-center py-8 text-slate-400">
          <AlertCircle className="h-8 w-8 mx-auto mb-2 text-slate-300" />
          <p className="text-xs">No active tasks found. Click "Add Task" to plan ahead!</p>
        </div>
      ) : (
        <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
          {tasks.map((task) => {
            const relTime = getRelativeDeadline(task.deadline);
            const isCompleted = task.status === "completed";

            return (
              <div
                key={task.id}
                id={`task-item-${task.id}`}
                className={`p-4 rounded-xl border transition-all ${
                  isCompleted
                    ? "bg-white/5 border-white/5 opacity-50"
                    : "bg-white/5 border border-white/10 hover:bg-white/10 shadow-lg"
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    id={`toggle-task-${task.id}`}
                    onClick={() => toggleTaskStatus(task)}
                    className="mt-0.5 text-slate-400 hover:text-indigo-400 transition-colors shrink-0"
                  >
                    {isCompleted ? (
                      <CheckCircle className="h-5 w-5 text-emerald-400 fill-emerald-500/10" />
                    ) : (
                      <Circle className="h-5 w-5 text-slate-500" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="text-[10px] font-semibold text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                        {task.category}
                      </span>
                      {getPriorityBadge(task.priority)}
                      {!isCompleted && (
                        <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-[10px] ${relTime.style}`}>
                          <Clock className="h-3 w-3 shrink-0" />
                          {relTime.text}
                        </span>
                      )}
                    </div>

                    <h4 className={`text-sm font-semibold text-white ${isCompleted ? "line-through text-slate-500" : ""}`}>
                      {task.title}
                    </h4>

                    {task.description && (
                      <p className={`text-xs mt-1 text-slate-300 ${isCompleted ? "line-through opacity-70" : ""}`}>
                        {task.description}
                      </p>
                    )}

                    {/* Subtasks checklist */}
                    {task.subtasks && task.subtasks.length > 0 && (
                      <div className="mt-3 border-t border-white/5 pt-2.5">
                        <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1">
                          <CheckSquare className="h-3.5 w-3.5" />
                          Sub-tasks Checklist
                        </div>
                        <div className="space-y-1.5">
                          {task.subtasks.map((st) => (
                            <label
                              key={st.id}
                              className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer hover:text-white transition-colors"
                            >
                              <input
                                type="checkbox"
                                checked={st.completed}
                                onChange={() => toggleSubtask(task, st.id)}
                                className="rounded text-indigo-500 focus:ring-indigo-500 h-3.5 w-3.5 border-white/10 bg-slate-900 accent-indigo-500"
                              />
                              <span className={st.completed ? "line-through text-slate-500" : ""}>
                                {st.text}
                              </span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Meta info & delete */}
                    <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 border-t border-white/5 pt-2">
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {new Date(task.deadline).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit"
                        })}
                      </span>
                      <button
                        id={`delete-task-${task.id}`}
                        onClick={() => onDeleteTask(task.id)}
                        className="text-slate-500 hover:text-rose-400 transition-colors"
                        title="Delete task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
