import { useState, FormEvent } from "react";
import { FlashcardDeck, Flashcard } from "../types";
import { Layers, Sparkles, Loader2, Check, ArrowRight, ArrowLeft, RefreshCw, Plus, Trash2, Heart, CircleCheck, HelpCircle } from "lucide-react";

interface FlashcardStudioProps {
  decks: FlashcardDeck[];
  onAddDeck: (deck: FlashcardDeck) => void;
  onUpdateDeck: (deck: FlashcardDeck) => void;
  onDeleteDeck: (id: string) => void;
}

export default function FlashcardStudio({ decks, onAddDeck, onUpdateDeck, onDeleteDeck }: FlashcardStudioProps) {
  const [activeDeckId, setActiveDeckId] = useState<string | null>(decks[0]?.id || null);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  
  // AI Deck Builder Form
  const [topicInput, setTopicInput] = useState("");
  const [cardCount, setCardCount] = useState(6);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Manual Card Creation Form
  const [manualQuestion, setManualQuestion] = useState("");
  const [manualAnswer, setManualAnswer] = useState("");
  const [isAddingCard, setIsAddingCard] = useState(false);

  const activeDeck = decks.find((d) => d.id === activeDeckId) || decks[0];

  const handleSelectDeck = (deckId: string) => {
    setActiveDeckId(deckId);
    setCurrentCardIndex(0);
    setIsFlipped(false);
    setError(null);
  };

  const handleGenerateDeck = async (e: FormEvent) => {
    e.preventDefault();
    if (!topicInput.trim()) return;

    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch("/api/ai/generate-flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: topicInput, count: cardCount })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to generate flashcards");
      }

      const data = await response.json();

      if (data.flashcards && data.flashcards.length > 0) {
        const newDeck: FlashcardDeck = {
          id: `deck-${Date.now()}`,
          title: `AI: ${topicInput}`,
          description: `Custom active-recall flashcards about ${topicInput}.`,
          createdAt: new Date().toISOString(),
          cards: data.flashcards.map((card: any, idx: number) => ({
            id: `card-${Date.now()}-${idx}`,
            question: card.question,
            answer: card.answer,
            know: false
          }))
        };

        onAddDeck(newDeck);
        setActiveDeckId(newDeck.id);
        setCurrentCardIndex(0);
        setIsFlipped(false);
        setTopicInput("");
      } else {
        throw new Error("Received empty list of cards from AI.");
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An error occurred while generating flashcards.");
    } finally {
      setIsGenerating(false);
    }
  };

  const handleToggleCardKnown = (deck: FlashcardDeck, cardId: string) => {
    const updatedCards = deck.cards.map((card) =>
      card.id === cardId ? { ...card, know: !card.know } : card
    );

    onUpdateDeck({
      ...deck,
      cards: updatedCards
    });
  };

  const handleAddManualCard = (e: FormEvent) => {
    e.preventDefault();
    if (!activeDeck || !manualQuestion.trim() || !manualAnswer.trim()) return;

    const newCard: Flashcard = {
      id: `card-${Date.now()}`,
      question: manualQuestion,
      answer: manualAnswer,
      know: false
    };

    onUpdateDeck({
      ...activeDeck,
      cards: [...activeDeck.cards, newCard]
    });

    setManualQuestion("");
    setManualAnswer("");
    setIsAddingCard(false);
  };

  const handleDeleteCard = (deck: FlashcardDeck, cardId: string) => {
    const updatedCards = deck.cards.filter((c) => c.id !== cardId);
    
    // adjust index if needed
    if (currentCardIndex >= updatedCards.length && currentCardIndex > 0) {
      setCurrentCardIndex(updatedCards.length - 1);
    }

    onUpdateDeck({
      ...deck,
      cards: updatedCards
    });
    setIsFlipped(false);
  };

  const scoreMastered = activeDeck ? activeDeck.cards.filter((c) => c.know).length : 0;
  const scoreTotal = activeDeck ? activeDeck.cards.length : 0;
  const activeCard = activeDeck?.cards[currentCardIndex];

  return (
    <div id="flashcard-root" className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-3xl p-6 shadow-xl text-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <Layers className="h-5 w-5 text-indigo-400 animate-pulse" />
          Active Recall Flashcards
        </h3>

        {/* Deck Selectors */}
        {decks.length > 0 && (
          <div className="flex gap-2 max-w-full overflow-x-auto pb-1">
            {decks.map((deck) => {
              const isActive = activeDeck?.id === deck.id;
              return (
                <button
                  key={deck.id}
                  id={`deck-selector-${deck.id}`}
                  onClick={() => handleSelectDeck(deck.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-xl border transition-all shrink-0 flex items-center gap-2 ${
                    isActive
                      ? "bg-indigo-600/80 border border-indigo-500/30 text-white shadow-lg"
                      : "bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <span>{deck.title}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${isActive ? "bg-indigo-700 text-indigo-100" : "bg-white/10 text-slate-400"}`}>
                    {deck.cards.length}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Side: Deck management & AI Builder */}
        <div className="lg:col-span-2 border-r border-white/10 lg:pr-6 space-y-6">
          {/* AI Generator Card */}
          <div className="bg-indigo-950/40 border border-indigo-500/20 rounded-2xl p-4 shadow-inner">
            <h4 className="text-sm font-bold text-indigo-300 flex items-center gap-1.5 mb-2">
              <Sparkles className="h-4 w-4 fill-indigo-400/20 text-indigo-400 animate-pulse" />
              AI Deck Generator
            </h4>
            <p className="text-xs text-indigo-200/80 mb-4 leading-relaxed">
              Generate a custom study study deck with answers and active recall challenges about any subject instantly.
            </p>

            <form onSubmit={handleGenerateDeck} className="space-y-3">
              <div>
                <label className="block text-[10px] font-semibold text-indigo-400 uppercase mb-1">Enter Study Topic / Concept</label>
                <input
                  id="ai-deck-topic"
                  type="text"
                  required
                  placeholder="e.g. Mitochondria & Cell Energy, French Subjunctive"
                  value={topicInput}
                  onChange={(e) => setTopicInput(e.target.value)}
                  disabled={isGenerating}
                  className="w-full text-xs bg-slate-950/40 border border-white/10 text-white rounded-xl p-2.5 outline-none focus:border-indigo-500 shadow-sm placeholder-slate-500"
                />
              </div>

              <div>
                <label className="block text-[10px] font-semibold text-indigo-400 uppercase mb-1">Number of Cards ({cardCount})</label>
                <input
                  type="range"
                  min="4"
                  max="12"
                  value={cardCount}
                  onChange={(e) => setCardCount(parseInt(e.target.value))}
                  disabled={isGenerating}
                  className="w-full accent-indigo-500 cursor-pointer"
                />
              </div>

              <button
                id="generate-deck-btn"
                type="submit"
                disabled={isGenerating || !topicInput.trim()}
                className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-bold text-white bg-indigo-600/80 hover:bg-indigo-500 border border-indigo-500/30 disabled:bg-slate-800 disabled:text-slate-500 rounded-xl shadow-md transition-all active:scale-98"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    AI Crafting Cards...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" />
                    Generate Flashcard Deck
                  </>
                )}
              </button>
            </form>

            {error && (
              <div className="mt-3 p-3 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/20 text-[11px] leading-relaxed">
                {error}
              </div>
            )}
          </div>

          {/* Add Manual Card to Active Deck */}
          {activeDeck && (
            <div className="bg-white/5 border border-white/5 rounded-2xl p-4">
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-2 flex items-center gap-1">
                <Plus className="h-3.5 w-3.5 text-indigo-400" />
                Add Card manually
              </h4>
              <p className="text-[11px] text-slate-400 mb-3">Add cards manually to expand "{activeDeck.title}".</p>

              {isAddingCard ? (
                <form onSubmit={handleAddManualCard} className="space-y-3">
                  <div>
                    <label className="block text-[10px] font-medium text-slate-400 mb-1">Question (Front)</label>
                    <input
                      id="manual-question-input"
                      type="text"
                      required
                      placeholder="e.g. What is the powerhouse of the cell?"
                      value={manualQuestion}
                      onChange={(e) => setManualQuestion(e.target.value)}
                      className="w-full text-xs bg-slate-950/40 border border-white/10 text-white rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 outline-none placeholder-slate-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-medium text-slate-400 mb-1">Answer (Back)</label>
                    <textarea
                      id="manual-answer-input"
                      rows={2}
                      required
                      placeholder="e.g. The Mitochondrion generates ATP..."
                      value={manualAnswer}
                      onChange={(e) => setManualAnswer(e.target.value)}
                      className="w-full text-xs bg-slate-950/40 border border-white/10 text-white rounded-lg p-2 focus:ring-1 focus:ring-indigo-500 outline-none resize-none placeholder-slate-500"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setIsAddingCard(false)}
                      className="px-2 py-1 text-[11px] font-medium text-slate-400 rounded hover:bg-white/5 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-3 py-1 text-[11px] font-bold text-white bg-indigo-600/80 border border-indigo-500/30 hover:bg-indigo-500 rounded shadow-sm"
                    >
                      Save Card
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  id="add-manual-card-btn"
                  onClick={() => setIsAddingCard(true)}
                  className="w-full py-1.5 text-xs font-bold text-indigo-400 border border-dashed border-white/10 rounded-xl hover:bg-white/5 transition-colors"
                >
                  Create Custom Flashcard
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right Side: Revision Card Box */}
        <div className="lg:col-span-3 flex flex-col justify-between">
          {activeDeck && scoreTotal > 0 ? (
            <div className="space-y-6">
              {/* Deck Heading & Stats */}
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-base font-bold text-white">{activeDeck.title}</h4>
                  <p className="text-xs text-slate-400">{activeDeck.description}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-slate-300 font-mono">Mastered: {scoreMastered} / {scoreTotal}</span>
                  <div className="w-24 bg-white/5 border border-white/10 rounded-full h-1.5 overflow-hidden mt-1">
                    <div
                      className="bg-indigo-500 h-full rounded-full transition-all duration-300"
                      style={{ width: `${(scoreMastered / scoreTotal) * 100}%` }}
                    />
                  </div>
                </div>
              </div>

              {/* FLIP CARD CONTAINER */}
              {activeCard ? (
                <div className="space-y-4">
                  <div
                    id="revision-flashcard-body"
                    onClick={() => setIsFlipped(!isFlipped)}
                    className={`relative min-h-[220px] rounded-2xl border cursor-pointer transition-all duration-500 transform preserve-3d p-6 flex flex-col items-center justify-center text-center ${
                      isFlipped
                        ? "bg-indigo-950/20 border-indigo-500/50 scale-[1.01] backdrop-blur-md"
                        : "bg-white/5 border-white/10 hover:border-indigo-500/30 shadow-2xl backdrop-blur-lg"
                    }`}
                  >
                    <span className="absolute top-3 left-4 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Card {currentCardIndex + 1} of {scoreTotal}
                    </span>
                    
                    {activeCard.know && (
                      <span className="absolute top-3 right-4 text-[10px] font-bold text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                        Mastered
                      </span>
                    )}

                    <div className="max-w-md">
                      {isFlipped ? (
                        <div className="space-y-2">
                          <span className="text-[10px] font-bold uppercase text-indigo-400 tracking-wider">Answer</span>
                          <p className="text-sm font-semibold text-white leading-relaxed">
                            {activeCard.answer}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <span className="text-[10px] font-bold uppercase text-slate-400 tracking-wider">Question</span>
                          <p className="text-base font-bold text-white leading-normal">
                            {activeCard.question}
                          </p>
                        </div>
                      )}
                    </div>

                    <span className="absolute bottom-3 text-[10px] text-slate-500 animate-pulse">
                      ⚡ Click card to flip
                    </span>
                  </div>

                  {/* Evaluation Controls */}
                  <div className="flex items-center justify-between gap-4 p-2.5 bg-white/5 border border-white/10 rounded-xl">
                    <div className="text-[11px] font-semibold text-slate-400">
                      Do you know this card?
                    </div>
                    <div className="flex gap-2">
                      <button
                        id="card-review-btn"
                        onClick={() => handleToggleCardKnown(activeDeck, activeCard.id)}
                        className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-colors ${
                          activeCard.know
                            ? "bg-emerald-600/80 border-emerald-500/30 text-white"
                            : "bg-white/5 border-white/10 text-slate-300 hover:bg-white/10"
                        }`}
                      >
                        <CircleCheck className="h-4 w-4 inline mr-1" />
                        {activeCard.know ? "Mastered" : "Mark Mastered"}
                      </button>

                      <button
                        id="card-delete-btn"
                        onClick={() => handleDeleteCard(activeDeck, activeCard.id)}
                        className="p-1.5 border border-white/10 rounded-lg hover:border-rose-450 text-slate-400 hover:text-rose-450 bg-white/5 hover:bg-white/10"
                        title="Delete this card"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Next / Previous Controls */}
                  <div className="flex justify-between items-center pt-2">
                    <button
                      id="card-prev-btn"
                      onClick={() => {
                        setCurrentCardIndex((i) => Math.max(0, i - 1));
                        setIsFlipped(false);
                      }}
                      disabled={currentCardIndex === 0}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-white/5 border border-white/10 hover:bg-white/10 disabled:opacity-50 disabled:pointer-events-none rounded-xl transition-all"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Previous
                    </button>

                    <button
                      id="card-next-btn"
                      onClick={() => {
                        setCurrentCardIndex((i) => Math.min(scoreTotal - 1, i + 1));
                        setIsFlipped(false);
                      }}
                      disabled={currentCardIndex === scoreTotal - 1}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-300 hover:text-white bg-indigo-500/10 border border-indigo-500/20 hover:bg-indigo-500/20 disabled:opacity-50 disabled:pointer-events-none rounded-xl transition-all"
                    >
                      Next
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-8 text-slate-500">
                  <HelpCircle className="h-8 w-8 mx-auto mb-2 text-slate-500/40" />
                  <p className="text-xs">All cards deleted from this deck.</p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-16 text-slate-500">
              <Layers className="h-10 w-10 mx-auto mb-3 text-slate-500/40 animate-pulse" />
              <p className="text-sm font-medium text-slate-400">Select a deck or use the generator to start active recall study!</p>
              <p className="text-xs text-slate-500 mt-1">AI assistance will help you compile flashcards on the fly.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
