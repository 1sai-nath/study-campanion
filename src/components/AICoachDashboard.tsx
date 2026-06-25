import { useState } from "react";
import { ProactiveSuggestion, RecommendedTrack, Task, StudyNote, StudyTrack } from "../types";
import { Sparkles, AlertTriangle, Lightbulb, CheckSquare, Compass, Loader2, ArrowRight, ShieldCheck, HeartPulse } from "lucide-react";

interface AICoachDashboardProps {
  tasks: Task[];
  notes: StudyNote[];
  studyTracks: StudyTrack[];
  suggestions: ProactiveSuggestion[];
  recommendedTrack: RecommendedTrack | null;
  coachingInsight: string;
  isAnalyzing: boolean;
  onRefreshAnalysis: () => Promise<void>;
  onTriggerRecommendedTrack: (track: RecommendedTrack) => void;
  onScrollToTask: (taskId: string) => void;
}

export default function AICoachDashboard({
  tasks,
  notes,
  studyTracks,
  suggestions,
  recommendedTrack,
  coachingInsight,
  isAnalyzing,
  onRefreshAnalysis,
  onTriggerRecommendedTrack,
  onScrollToTask,
}: AICoachDashboardProps) {

  const getIconForType = (type: string) => {
    switch (type) {
      case "alert":
        return <AlertTriangle className="h-4.5 w-4.5 text-rose-400 fill-rose-500/10 shrink-0" />;
      case "suggestion":
        return <Lightbulb className="h-4.5 w-4.5 text-amber-400 fill-amber-500/10 shrink-0" />;
      case "tip":
        return <ShieldCheck className="h-4.5 w-4.5 text-emerald-400 fill-emerald-500/10 shrink-0" />;
      default:
        return <Lightbulb className="h-4.5 w-4.5 text-indigo-400 shrink-0" />;
    }
  };

  const getColorClassForType = (type: string) => {
    switch (type) {
      case "alert":
        return "bg-rose-500/10 border-rose-500/20 hover:bg-rose-500/15 text-rose-100";
      case "suggestion":
        return "bg-amber-500/10 border-amber-500/20 hover:bg-amber-500/15 text-amber-100";
      case "tip":
        return "bg-emerald-500/10 border-emerald-500/20 hover:bg-emerald-500/15 text-emerald-100";
      default:
        return "bg-white/5 border-white/10 hover:bg-white/10 text-slate-200";
    }
  };

  return (
    <div id="ai-coach-dashboard-root" className="bg-slate-950/40 backdrop-blur-lg text-white rounded-3xl border border-white/10 p-6 shadow-2xl relative overflow-hidden">
      
      {/* Background radial highlight */}
      <div className="absolute top-0 right-0 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-80 h-80 bg-violet-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Header section */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-white/10 pb-5 mb-5 relative z-10">
        <div className="flex items-center gap-2.5">
          <div className="bg-white/5 border border-white/10 p-2.5 rounded-2xl shadow-md">
            <Sparkles className="h-5 w-5 text-indigo-400 fill-indigo-400/20 animate-pulse" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-white">AI Co-Pilot & Productivity Coach</h2>
            <p className="text-[11px] text-slate-400">Proactive deadline checks and study recommendations</p>
          </div>
        </div>

        <button
          id="refresh-analysis-btn"
          onClick={onRefreshAnalysis}
          disabled={isAnalyzing}
          className="flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600/80 hover:bg-indigo-500/80 border border-indigo-500/30 disabled:bg-slate-800 disabled:text-slate-500 disabled:border-transparent rounded-xl shadow-lg transition-all active:scale-98 backdrop-blur-sm"
        >
          {isAnalyzing ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Recalculating...
            </>
          ) : (
            <>
              <RefreshCwIcon className="h-3.5 w-3.5 text-indigo-200" />
              Refresh My Day
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 relative z-10">
        {/* Left: Coaching Quote & Suggestions List */}
        <div className="lg:col-span-3 space-y-4">
          
          {/* Coaching Insight / Quote */}
          {coachingInsight && (
            <div className="bg-indigo-500/10 border border-indigo-500/20 rounded-2xl p-4 flex gap-3 items-start backdrop-blur-md">
              <HeartPulse className="h-5 w-5 text-amber-400 shrink-0 mt-0.5 animate-pulse" />
              <p className="text-xs italic leading-relaxed text-indigo-200">
                "{coachingInsight}"
              </p>
            </div>
          )}

          {/* Suggestions List */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
              Urgent Priority & Goal Alerts
            </h3>
            
            {isAnalyzing && suggestions.length === 0 ? (
              <div className="py-8 text-center text-slate-400 text-xs">
                <Loader2 className="h-5 w-5 animate-spin mx-auto mb-2 text-indigo-400" />
                Analyzing your schedule and notes...
              </div>
            ) : suggestions.length === 0 ? (
              <div className="bg-white/5 border border-white/5 rounded-2xl p-6 text-center text-slate-500 text-xs">
                No coaching alerts at this time. Keep up the clean work schedule!
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
                {suggestions.map((suggestion, idx) => (
                  <div
                    key={idx}
                    className={`p-3.5 rounded-2xl border transition-all text-left flex gap-3 items-start group ${getColorClassForType(suggestion.type)}`}
                  >
                    {getIconForType(suggestion.type)}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-xs font-bold leading-normal text-white">
                        {suggestion.title}
                      </h4>
                      <p className="text-[11px] text-slate-300 mt-1 leading-relaxed">
                        {suggestion.description}
                      </p>
                      {suggestion.associatedTaskId && (
                        <button
                          id={`focus-task-btn-${idx}`}
                          onClick={() => onScrollToTask(suggestion.associatedTaskId!)}
                          className="mt-2 text-[10px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform"
                        >
                          Focus on task <ArrowRight className="h-3 w-3" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Recommended Study Track Feature */}
        <div className="lg:col-span-2">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-5 flex flex-col justify-between h-full backdrop-blur-md">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <span className="p-1.5 bg-emerald-500/10 rounded-lg text-emerald-400 border border-emerald-500/20">
                  <Compass className="h-4.5 w-4.5" />
                </span>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Recommended Study Track
                </span>
              </div>

              {recommendedTrack ? (
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-bold text-white tracking-tight">{recommendedTrack.topic}</h4>
                    <p className="text-[11px] text-slate-400 mt-1 leading-normal italic">
                      "{recommendedTrack.justification}"
                    </p>
                  </div>

                  <div className="border-t border-white/10 pt-3">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
                      Suggested Steps Roadmap
                    </span>
                    <ul className="space-y-1.5">
                      {recommendedTrack.steps.map((step, sIdx) => (
                        <li key={sIdx} className="flex items-center gap-2 text-xs text-slate-200">
                          <span className="flex items-center justify-center w-4 h-4 bg-white/5 rounded-full text-[9px] font-bold border border-white/10 text-indigo-300">
                            {sIdx + 1}
                          </span>
                          <span className="truncate">{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ) : (
                <div className="py-8 text-center text-slate-500 text-xs">
                  Analyzing your tasks to recommend a custom roadmap path...
                </div>
              )}
            </div>

            {recommendedTrack && (
              <div className="mt-5 border-t border-white/10 pt-4">
                <button
                  id="activate-ai-roadmap-btn"
                  onClick={() => onTriggerRecommendedTrack(recommendedTrack)}
                  className="w-full py-2.5 text-xs font-bold text-white bg-emerald-600/80 hover:bg-emerald-500/80 border border-emerald-500/30 rounded-xl transition-all shadow-md flex items-center justify-center gap-1.5 active:scale-98 backdrop-blur-sm"
                >
                  <Sparkles className="h-3.5 w-3.5 text-emerald-200" />
                  Compile & Activate AI Study Track
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Inline helper Refresh Icon
function RefreshCwIcon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M16 3h5v5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 21H3v-5" />
    </svg>
  );
}
