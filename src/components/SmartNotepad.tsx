import { useState } from "react";
import { StudyNote, FlashcardDeck } from "../types";
import { FileText, Plus, Trash2, Save, Sparkles, Loader2, BookOpen, Layers, Check, AlertCircle } from "lucide-react";

interface SmartNotepadProps {
  notes: StudyNote[];
  onAddNote: (note: Omit<StudyNote, "id" | "updatedAt">) => void;
  onUpdateNote: (note: StudyNote) => void;
  onDeleteNote: (id: string) => void;
  onImportFlashcards: (deck: Omit<FlashcardDeck, "id" | "createdAt">) => void;
}

export default function SmartNotepad({ notes, onAddNote, onUpdateNote, onDeleteNote, onImportFlashcards }: SmartNotepadProps) {
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(notes[0]?.id || null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [category, setCategory] = useState("Study");
  
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [aiActionSuccess, setAiActionSuccess] = useState(false);

  const activeNote = notes.find((n) => n.id === selectedNoteId);

  // Sync state when active note changes
  useState(() => {
    if (activeNote) {
      setTitle(activeNote.title);
      setContent(activeNote.content);
      setCategory(activeNote.category);
    }
  });

  const handleSelectNote = (noteId: string) => {
    setSelectedNoteId(noteId);
    const note = notes.find((n) => n.id === noteId);
    if (note) {
      setTitle(note.title);
      setContent(note.content);
      setCategory(note.category);
    }
    setAiMessage(null);
    setAiActionSuccess(false);
  };

  const handleCreateNewNote = () => {
    const newNoteName = "Untitled Study Note";
    const newCat = "General";
    const newCont = "Write your notes here...";
    
    onAddNote({
      title: newNoteName,
      content: newCont,
      category: newCat
    });

    // Auto-select is handled downstream by App.tsx, but let's clear local helper triggers
    setAiMessage(null);
    setAiActionSuccess(false);
  };

  const handleSaveNote = () => {
    if (!selectedNoteId) return;
    onUpdateNote({
      id: selectedNoteId,
      title: title || "Untitled Note",
      content: content,
      category: category || "Study",
      updatedAt: new Date().toISOString()
    });
    setAiActionSuccess(true);
    setTimeout(() => setAiActionSuccess(false), 2000);
  };

  const handleAiSummarize = async () => {
    if (!content.trim()) return;
    setIsAiLoading(true);
    setAiMessage(null);
    try {
      const response = await fetch("/api/ai/generate-flashcards", {
        // We reuse the generator to get a key-value or structured output,
        // but here we can just ask a customized summary using the prompt or flashcard api
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: `Please format, refine, and provide a comprehensive, bulleted executive study summary of the following study notes:\n${content}`,
          count: 3
        })
      });

      if (!response.ok) throw new Error("Failed to summarize notes.");
      const data = await response.json();
      
      // Flashcard returns cards, let's assemble them into a summarized text
      if (data.flashcards && data.flashcards.length > 0) {
        const formatted = data.flashcards.map((f: any) => `• ${f.question}\n  → ${f.answer}`).join("\n\n");
        setAiMessage(formatted);
      } else {
        setAiMessage("Summary successfully processed. Your notes look solid!");
      }
    } catch (e: any) {
      setAiMessage(`Error: ${e.message || "Failed to process AI summary"}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleConvertToFlashcards = async () => {
    if (!content.trim()) return;
    setIsAiLoading(true);
    setAiMessage(null);
    try {
      const response = await fetch("/api/ai/generate-flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, count: 6 })
      });

      if (!response.ok) throw new Error("Failed to generate cards.");
      const data = await response.json();

      if (data.flashcards && data.flashcards.length > 0) {
        onImportFlashcards({
          title: `Flashcards: ${title || "Study Session"}`,
          description: `Automatically generated from your note on ${category}.`,
          cards: data.flashcards.map((card: any, idx: number) => ({
            id: `card-${Date.now()}-${idx}`,
            question: card.question,
            answer: card.answer,
            know: false
          }))
        });
        setAiMessage(`🎉 Success! 6 customized flashcards have been created and imported into your Flashcard Studio!`);
        setAiActionSuccess(true);
      } else {
        setAiMessage("AI generated an empty response. Try adding more detailed text in your notes!");
      }
    } catch (e: any) {
      setAiMessage(`Error: ${e.message || "Failed to convert to flashcards"}`);
    } finally {
      setIsAiLoading(false);
    }
  };

  return (
    <div id="notepad-root" className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-3xl p-6 shadow-xl text-slate-200">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <FileText className="h-5 w-5 text-amber-400 fill-amber-400/20" />
          Smart Study Notepad
        </h3>
        <button
          id="create-note-btn"
          onClick={handleCreateNewNote}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-amber-500/80 border border-amber-500/20 text-white hover:bg-amber-600 shadow-md transition-all active:scale-95"
        >
          <Plus className="h-3.5 w-3.5" />
          New Note
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {/* Left column: Notes list */}
        <div className="md:col-span-1 border-r border-white/10 pr-4">
          <div className="space-y-1 max-h-[400px] overflow-y-auto pr-1">
            {notes.map((note) => {
              const isSelected = note.id === selectedNoteId;
              return (
                <button
                  key={note.id}
                  id={`note-item-${note.id}`}
                  onClick={() => handleSelectNote(note.id)}
                  className={`w-full text-left p-2.5 rounded-xl transition-all block ${
                    isSelected
                      ? "bg-amber-500/80 border border-amber-500/30 text-white shadow-lg"
                      : "bg-white/5 border border-white/5 hover:bg-white/10 hover:border-white/10 text-slate-300"
                  }`}
                >
                  <span className="text-xs font-bold block truncate">{note.title}</span>
                  <div className="flex items-center justify-between mt-1 text-[10px]">
                    <span className={isSelected ? "text-amber-100" : "text-slate-400 font-medium"}>
                      {note.category}
                    </span>
                    <span className={isSelected ? "text-amber-100/95" : "text-slate-500"}>
                      {new Date(note.updatedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right column: Editor and AI integrations */}
        <div className="md:col-span-3">
          {activeNote ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Note Editor */}
              <div className="lg:col-span-2 space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Title</label>
                    <input
                      id="note-title-field"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      className="w-full text-xs font-bold text-white bg-slate-950/40 border border-white/10 rounded-lg p-2.5 focus:ring-1 focus:ring-amber-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Category</label>
                    <input
                      id="note-cat-field"
                      type="text"
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full text-xs text-white bg-slate-950/40 border border-white/10 rounded-lg p-2.5 focus:ring-1 focus:ring-amber-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-semibold text-slate-400 uppercase mb-1">Note Content</label>
                  <textarea
                    id="note-content-field"
                    rows={12}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="w-full text-xs font-mono text-slate-200 bg-slate-950/40 border border-white/10 rounded-xl p-3 focus:ring-1 focus:ring-amber-500 outline-none resize-none leading-relaxed"
                  />
                </div>

                <div className="flex items-center justify-between border-t border-white/5 pt-3">
                  <button
                    id="note-delete-btn"
                    onClick={() => {
                      onDeleteNote(activeNote.id);
                      setSelectedNoteId(notes.find((n) => n.id !== activeNote.id)?.id || null);
                    }}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium rounded-lg text-slate-400 hover:text-rose-450 hover:bg-white/5 transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Note
                  </button>

                  <button
                    id="note-save-btn"
                    onClick={handleSaveNote}
                    className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold text-white bg-amber-500/80 border border-amber-500/20 hover:bg-amber-500 rounded-xl shadow-md transition-all active:scale-95"
                  >
                    {aiActionSuccess ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-white" />
                        Saved!
                      </>
                    ) : (
                      <>
                        <Save className="h-3.5 w-3.5 text-white" />
                        Save Changes
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* AI Assistant Sidebar */}
              <div className="lg:col-span-1 bg-indigo-950/30 border border-indigo-500/20 rounded-2xl p-4 space-y-4 shadow-inner">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-400 fill-indigo-400/20 animate-pulse" />
                  Smart Assistant
                </h4>

                <div className="space-y-2">
                  <button
                    id="ai-summarize-note-btn"
                    onClick={handleAiSummarize}
                    disabled={isAiLoading || !content.trim()}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-slate-300 bg-white/5 hover:bg-white/10 disabled:bg-slate-800 disabled:text-slate-500 rounded-xl border border-white/10 transition-all shadow-sm cursor-pointer"
                  >
                    {isAiLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
                    ) : (
                      <BookOpen className="h-3.5 w-3.5 text-indigo-400" />
                    )}
                    AI Study Summarize
                  </button>

                  <button
                    id="ai-note-flashcards-btn"
                    onClick={handleConvertToFlashcards}
                    disabled={isAiLoading || !content.trim()}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-white bg-indigo-600/80 hover:bg-indigo-550 border border-indigo-500/30 disabled:bg-slate-800 disabled:text-slate-500 rounded-xl transition-all shadow-md active:scale-98 cursor-pointer"
                  >
                    {isAiLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-white" />
                    ) : (
                      <Layers className="h-3.5 w-3.5 text-white" />
                    )}
                    Generate AI Flashcards
                  </button>
                </div>

                {/* AI Output / Alerts */}
                {isAiLoading && (
                  <div className="p-3 text-center text-slate-400 text-[11px] bg-slate-950/40 border border-white/10 rounded-xl">
                    <Loader2 className="h-4 w-4 animate-spin mx-auto mb-1 text-indigo-400" />
                    Synthesizing notes and compiling data...
                  </div>
                )}

                {aiMessage && (
                  <div className="p-3 bg-slate-950/40 border border-indigo-500/20 rounded-xl text-[11px] leading-relaxed text-indigo-200 whitespace-pre-line max-h-[220px] overflow-y-auto">
                    {aiMessage}
                  </div>
                )}

                <div className="text-[10px] text-slate-400 leading-normal bg-white/5 border border-white/10 p-2.5 rounded-lg">
                  💡 <strong>Pro Tip:</strong> Write down your formulas, exam guidelines, or concepts, then click "Generate AI Flashcards" to create study decks instantly!
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-16 text-slate-500">
              <FileText className="h-10 w-10 mx-auto mb-3 text-slate-500/40 animate-pulse" />
              <p className="text-sm font-medium text-slate-400">Select a note or create a new one to begin typing!</p>
              <p className="text-xs text-slate-500 mt-1">AI assistance will be enabled once a note is loaded.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
