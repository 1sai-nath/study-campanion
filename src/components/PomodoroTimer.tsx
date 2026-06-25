import { useState, useEffect, useRef } from "react";
import { Play, Pause, RotateCcw, Award, Coffee, Zap, Plus, Minus } from "lucide-react";

interface PomodoroTimerProps {
  onFocusSessionComplete: (minutes: number) => void;
}

export default function PomodoroTimer({ onFocusSessionComplete }: PomodoroTimerProps) {
  const [mode, setMode] = useState<"focus" | "shortBreak" | "longBreak">("focus");
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [customDurations, setCustomDurations] = useState({
    focus: 25,
    shortBreak: 5,
    longBreak: 15,
  });
  const [sessionsCompleted, setSessionsCompleted] = useState(0);
  const [totalMinutesFocused, setTotalMinutesFocused] = useState(0);

  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // Sound generator using Web Audio API
  const playChime = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);

      osc.type = "sine";
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.15); // A5

      gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.8);

      osc.start();
      osc.stop(audioCtx.currentTime + 0.8);
    } catch (e) {
      console.warn("AudioContext chime failed:", e);
    }
  };

  // Sync mode duration changes
  useEffect(() => {
    setTimeLeft(customDurations[mode] * 60);
    setIsRunning(false);
  }, [mode, customDurations]);

  // Timer loop
  useEffect(() => {
    if (isRunning) {
      intervalRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            // Timer finished!
            setIsRunning(false);
            playChime();
            
            if (mode === "focus") {
              setSessionsCompleted((s) => s + 1);
              const durationFocused = customDurations.focus;
              setTotalMinutesFocused((t) => t + durationFocused);
              onFocusSessionComplete(durationFocused);
            }
            
            // Auto switch modes
            if (mode === "focus") {
              setMode("shortBreak");
            } else {
              setMode("focus");
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
    }

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning, mode, customDurations, onFocusSessionComplete]);

  const toggleTimer = () => setIsRunning(!isRunning);

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(customDurations[mode] * 60);
  };

  const adjustDuration = (timerMode: "focus" | "shortBreak" | "longBreak", amount: number) => {
    setCustomDurations((prev) => {
      const current = prev[timerMode];
      const newVal = Math.max(1, Math.min(60, current + amount));
      return { ...prev, [timerMode]: newVal };
    });
  };

  // Percentage calculations
  const totalSecondsForMode = customDurations[mode] * 60;
  const progressPercent = ((totalSecondsForMode - timeLeft) / totalSecondsForMode) * 100;

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  return (
    <div id="pomodoro-timer-card" className="bg-white/5 border border-white/10 backdrop-blur-lg rounded-3xl p-6 shadow-xl">
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
          <Zap className="h-5 w-5 text-amber-400 fill-amber-400/20" />
          Pomodoro Timer
        </h3>
        <div className="flex gap-1 bg-white/5 border border-white/10 p-1 rounded-lg">
          <button
            id="mode-focus-btn"
            onClick={() => setMode("focus")}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
              mode === "focus"
                ? "bg-amber-500/80 border border-amber-500/20 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Study Focus
          </button>
          <button
            id="mode-short-btn"
            onClick={() => setMode("shortBreak")}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
              mode === "shortBreak"
                ? "bg-emerald-500/80 border border-emerald-500/20 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Short Break
          </button>
          <button
            id="mode-long-btn"
            onClick={() => setMode("longBreak")}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
              mode === "longBreak"
                ? "bg-blue-500/80 border border-blue-500/20 text-white shadow-sm"
                : "text-slate-400 hover:text-white"
            }`}
          >
            Long Break
          </button>
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-center gap-8 py-2 justify-center">
        {/* Dynamic Timer Display */}
        <div className="relative flex items-center justify-center w-40 h-40">
          <svg className="w-full h-full transform -rotate-90">
            <circle
              cx="80"
              cy="80"
              r="72"
              className="stroke-white/5 fill-none"
              strokeWidth="6"
            />
            <circle
              cx="80"
              cy="80"
              r="72"
              className={`fill-none transition-all duration-300 ${
                mode === "focus"
                  ? "stroke-amber-400"
                  : mode === "shortBreak"
                  ? "stroke-emerald-400"
                  : "stroke-blue-400"
              }`}
              strokeWidth="6"
              strokeDasharray={2 * Math.PI * 72}
              strokeDashoffset={2 * Math.PI * 72 * (1 - progressPercent / 100)}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute flex flex-col items-center">
            <span className="text-3xl font-mono font-bold text-white tracking-tight">
              {formatTime(timeLeft)}
            </span>
            <span className="text-xs font-medium text-slate-400 capitalize">
              {mode === "focus" ? "Studying" : "Resting"}
            </span>
          </div>
        </div>

        {/* Timer Controls */}
        <div className="flex flex-col justify-center gap-4 flex-1 w-full">
          <div className="flex items-center justify-center md:justify-start gap-4">
            <button
              id="timer-play-pause"
              onClick={toggleTimer}
              className={`flex items-center justify-center w-12 h-12 rounded-full transition-all text-white shadow-md active:scale-95 ${
                isRunning
                  ? "bg-slate-700 hover:bg-slate-650"
                  : mode === "focus"
                  ? "bg-amber-500 hover:bg-amber-600"
                  : mode === "shortBreak"
                  ? "bg-emerald-500 hover:bg-emerald-600"
                  : "bg-blue-500 hover:bg-blue-600"
              }`}
            >
              {isRunning ? <Pause className="h-5 w-5 text-white" /> : <Play className="h-5 w-5 fill-white text-white" />}
            </button>
            <button
              id="timer-reset"
              onClick={resetTimer}
              className="flex items-center justify-center w-10 h-10 rounded-full border border-white/10 bg-white/5 hover:bg-white/10 transition-colors text-slate-300 active:scale-95"
              title="Reset Timer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>

          {/* Quick Config */}
          <div className="border-t border-white/5 pt-3">
            <div className="text-xs font-medium text-slate-400 mb-2 uppercase tracking-wider">
              Interval Settings (min)
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div>
                <div className="text-[10px] font-medium text-slate-400 text-center mb-1">Focus</div>
                <div className="flex items-center justify-center bg-white/5 border border-white/10 rounded-lg py-1 px-1">
                  <button
                    onClick={() => adjustDuration("focus", -1)}
                    className="p-1 text-slate-500 hover:text-slate-200"
                    disabled={isRunning}
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="text-xs font-semibold px-1 text-white">{customDurations.focus}</span>
                  <button
                    onClick={() => adjustDuration("focus", 1)}
                    className="p-1 text-slate-500 hover:text-slate-200"
                    disabled={isRunning}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div>
                <div className="text-[10px] font-medium text-slate-400 text-center mb-1">Short</div>
                <div className="flex items-center justify-center bg-white/5 border border-white/10 rounded-lg py-1 px-1">
                  <button
                    onClick={() => adjustDuration("shortBreak", -1)}
                    className="p-1 text-slate-500 hover:text-slate-200"
                    disabled={isRunning}
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="text-xs font-semibold px-1 text-white">{customDurations.shortBreak}</span>
                  <button
                    onClick={() => adjustDuration("shortBreak", 1)}
                    className="p-1 text-slate-500 hover:text-slate-200"
                    disabled={isRunning}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>

              <div>
                <div className="text-[10px] font-medium text-slate-400 text-center mb-1">Long</div>
                <div className="flex items-center justify-center bg-white/5 border border-white/10 rounded-lg py-1 px-1">
                  <button
                    onClick={() => adjustDuration("longBreak", -1)}
                    className="p-1 text-slate-500 hover:text-slate-200"
                    disabled={isRunning}
                  >
                    <Minus className="h-3 w-3" />
                  </button>
                  <span className="text-xs font-semibold px-1 text-white">{customDurations.longBreak}</span>
                  <button
                    onClick={() => adjustDuration("longBreak", 1)}
                    className="p-1 text-slate-500 hover:text-slate-200"
                    disabled={isRunning}
                  >
                    <Plus className="h-3 w-3" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Local Session Stats */}
      <div className="mt-4 grid grid-cols-2 gap-3 pt-3 border-t border-white/5 text-center">
        <div className="bg-white/5 border border-white/10 rounded-2xl p-2.5 flex flex-col justify-center items-center">
          <div className="flex items-center gap-1 text-slate-400 text-xs font-medium mb-1">
            <Award className="h-3.5 w-3.5 text-amber-400 fill-amber-400/10" />
            Sessions
          </div>
          <span className="text-lg font-bold text-white">{sessionsCompleted}</span>
        </div>
        <div className="bg-white/5 border border-white/10 rounded-2xl p-2.5 flex flex-col justify-center items-center">
          <div className="flex items-center gap-1 text-slate-400 text-xs font-medium mb-1">
            <Coffee className="h-3.5 w-3.5 text-emerald-400 fill-emerald-400/10" />
            Time Studied
          </div>
          <span className="text-lg font-bold text-white">{totalMinutesFocused}m</span>
        </div>
      </div>
    </div>
  );
}
