import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Wind,
} from 'lucide-react';
import { useHealthBuddy } from '../context/HealthBuddyContext';

type TechniqueId = 'box' | 'relax478' | 'coherent';
type PhaseKind = 'inhale' | 'hold' | 'exhale' | 'rest';

interface BreathPhase {
  kind: PhaseKind;
  seconds: number;
  labelEn: string;
  labelHi: string;
  guideEn: string;
  guideHi: string;
}

interface BreathingTechnique {
  id: TechniqueId;
  nameEn: string;
  nameHi: string;
  subtitleEn: string;
  subtitleHi: string;
  patternLabel: string;
  phases: BreathPhase[];
}

const TECHNIQUES: BreathingTechnique[] = [
  {
    id: 'box',
    nameEn: 'Box Breathing',
    nameHi: 'बॉक्स ब्रीदिंग',
    subtitleEn: 'Steadies focus and calms nerves in minutes',
    subtitleHi: 'कुछ ही मिनटों में मन शांत और एकाग्र करती है',
    patternLabel: '4 · 4 · 4 · 4',
    phases: [
      {
        kind: 'inhale',
        seconds: 4,
        labelEn: 'Breathe In',
        labelHi: 'सांस अंदर लें',
        guideEn: 'Inhale slowly through your nose',
        guideHi: 'नाक से धीरे-धीरे गहरी सांस अंदर लें',
      },
      {
        kind: 'hold',
        seconds: 4,
        labelEn: 'Hold Gently',
        labelHi: 'शांत रोकें',
        guideEn: 'Keep shoulders relaxed and still',
        guideHi: 'कंधे ढीले रखकर सांस को आराम से रोकें',
      },
      {
        kind: 'exhale',
        seconds: 4,
        labelEn: 'Breathe Out',
        labelHi: 'सांस बाहर छोड़ें',
        guideEn: 'Exhale smoothly and release tension',
        guideHi: 'धीरे-धीरे सांस बाहर छोड़ें और तनाव हल्का करें',
      },
      {
        kind: 'rest',
        seconds: 4,
        labelEn: 'Pause Calmly',
        labelHi: 'हल्का विराम',
        guideEn: 'Rest softly before the next breath',
        guideHi: 'अगली सांस से पहले हल्का सा विराम लें',
      },
    ],
  },
  {
    id: 'relax478',
    nameEn: '4-7-8 Deep Relax',
    nameHi: '4-7-8 गहरी विश्राम सांस',
    subtitleEn: 'Ideal for unwinding before sleep or easing restlessness',
    subtitleHi: 'सोने से पहले या बेचैनी कम करने के लिए सबसे उपयोगी',
    patternLabel: '4 · 7 · 8',
    phases: [
      {
        kind: 'inhale',
        seconds: 4,
        labelEn: 'Breathe In',
        labelHi: 'सांस अंदर लें',
        guideEn: 'Fill your lungs gently through your nose',
        guideHi: 'नाक से आराम से फेफड़ों में सांस भरें',
      },
      {
        kind: 'hold',
        seconds: 7,
        labelEn: 'Hold Softly',
        labelHi: 'रोककर रखें',
        guideEn: 'Let your heartbeat settle peacefully',
        guideHi: 'शरीर को ढीला छोड़कर मन को शांत होने दें',
      },
      {
        kind: 'exhale',
        seconds: 8,
        labelEn: 'Long Exhale',
        labelHi: 'लंबी सांस छोड़ें',
        guideEn: 'Breathe out slowly like a gentle sigh',
        guideHi: 'होंठ हल्के खोलकर धीरे-धीरे पूरी सांस छोड़ें',
      },
    ],
  },
  {
    id: 'coherent',
    nameEn: 'Balanced Calm',
    nameHi: 'संतुलित शांत सांस',
    subtitleEn: 'Smooth equal rhythm for everyday heart & lung ease',
    subtitleHi: 'दैनिक तनाव कम करने और सहज श्वसन के लिए सरल लय',
    patternLabel: '5 · 5',
    phases: [
      {
        kind: 'inhale',
        seconds: 5,
        labelEn: 'Slow Inhale',
        labelHi: 'धीमी सांस अंदर',
        guideEn: 'Expand your belly and ribs effortlessly',
        guideHi: 'पेट और छाती को सहजता से फैलने दें',
      },
      {
        kind: 'exhale',
        seconds: 5,
        labelEn: 'Slow Exhale',
        labelHi: 'धीमी सांस बाहर',
        guideEn: 'Let the breath flow out evenly',
        guideHi: 'बिना ज़ोर लगाए एक समान गति से सांस छोड़ें',
      },
    ],
  },
];

const DURATIONS_MIN = [1, 3, 5] as const;

function playSoftChime(audioCtx: AudioContext, phase: PhaseKind) {
  try {
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    const freq =
      phase === 'inhale'
        ? 440
        : phase === 'hold'
          ? 528
          : phase === 'exhale'
            ? 392
            : 349.23;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.055, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  } catch {
    // Ignore audio errors if blocked by browser autoplay policy
  }
}

export const BreathingView: React.FC = () => {
  const { language, todayLog, updateTodayHabits, showToast } = useHealthBuddy();
  const isHi = language === 'hindi';

  const [techniqueId, setTechniqueId] = useState<TechniqueId>('box');
  const [durationMin, setDurationMin] = useState<number>(3);
  const [isRunning, setIsRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [sessionCompleted, setSessionCompleted] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastPhaseIndexRef = useRef<number>(-1);
  const rafRef = useRef<number | null>(null);
  const startTimestampRef = useRef<number>(0);
  const accumulatedSecRef = useRef<number>(0);

  const technique =
    TECHNIQUES.find((t) => t.id === techniqueId) || TECHNIQUES[0];
  const cycleSeconds = technique.phases.reduce((sum, p) => sum + p.seconds, 0);
  const totalTargetSec = durationMin * 60;

  const stopTimerLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const resetSession = useCallback(
    (clearCompleted = true) => {
      stopTimerLoop();
      setIsRunning(false);
      accumulatedSecRef.current = 0;
      lastPhaseIndexRef.current = -1;
      setElapsedSec(0);
      if (clearCompleted) {
        setSessionCompleted(false);
      }
    },
    [stopTimerLoop],
  );

  useEffect(() => {
    return () => {
      stopTimerLoop();
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopTimerLoop]);

  useEffect(() => {
    if (!isRunning) {
      stopTimerLoop();
      return;
    }

    startTimestampRef.current = performance.now();

    const step = (now: number) => {
      const deltaSec = (now - startTimestampRef.current) / 1000;
      const nextElapsed = accumulatedSecRef.current + deltaSec;

      if (nextElapsed >= totalTargetSec) {
        accumulatedSecRef.current = totalTargetSec;
        setElapsedSec(totalTargetSec);
        setIsRunning(false);
        setSessionCompleted(true);
        return;
      }

      setElapsedSec(nextElapsed);
      rafRef.current = requestAnimationFrame(step);
    };

    rafRef.current = requestAnimationFrame(step);
    return () => stopTimerLoop();
  }, [isRunning, stopTimerLoop, totalTargetSec]);

  // Determine current phase & progress inside cycle
  const cycleOffset = elapsedSec % cycleSeconds;
  let cursor = 0;
  let phaseIndex = 0;
  let phaseElapsed = 0;
  for (let i = 0; i < technique.phases.length; i += 1) {
    const p = technique.phases[i];
    if (cycleOffset < cursor + p.seconds || i === technique.phases.length - 1) {
      phaseIndex = i;
      phaseElapsed = Math.max(0, cycleOffset - cursor);
      break;
    }
    cursor += p.seconds;
  }

  const currentPhase = technique.phases[phaseIndex];
  const phaseRemaining = Math.max(
    1,
    Math.ceil(currentPhase.seconds - phaseElapsed),
  );
  const phaseProgress = Math.min(1, phaseElapsed / currentPhase.seconds);

  // Trigger optional chime when phase changes during active session
  useEffect(() => {
    if (!isRunning) return;
    if (lastPhaseIndexRef.current !== phaseIndex) {
      lastPhaseIndexRef.current = phaseIndex;
      if (soundEnabled && audioCtxRef.current) {
        playSoftChime(audioCtxRef.current, currentPhase.kind);
      }
    }
  }, [currentPhase.kind, isRunning, phaseIndex, soundEnabled]);

  const handleToggleRun = () => {
    if (sessionCompleted) {
      accumulatedSecRef.current = 0;
      setElapsedSec(0);
      setSessionCompleted(false);
    }

    if (soundEnabled && !audioCtxRef.current) {
      const AudioCtx = window.AudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }

    if (isRunning) {
      accumulatedSecRef.current = elapsedSec;
      setIsRunning(false);
    } else {
      lastPhaseIndexRef.current = -1;
      setIsRunning(true);
    }
  };

  const handleToggleSound = () => {
    const next = !soundEnabled;
    if (next && !audioCtxRef.current && window.AudioContext) {
      audioCtxRef.current = new window.AudioContext();
    }
    setSoundEnabled(next);
  };

  const handleLogMindBreak = async () => {
    await updateTodayHabits({ stressFreeBreak: true });
    showToast(
      isHi
        ? 'शाबाश! आज का तनाव-मुक्त ब्रेक दर्ज हो गया।'
        : 'Great job! Stress-Free Mind Break logged for today.',
    );
  };

  // Smooth eased scale for breathing orb (0.72 -> 1.18)
  const ease = (t: number) => 0.5 - 0.5 * Math.cos(Math.PI * t);
  let orbScale = 0.78;
  if (!isRunning && elapsedSec === 0) {
    orbScale = 0.82;
  } else if (currentPhase.kind === 'inhale') {
    orbScale = 0.74 + ease(phaseProgress) * 0.42;
  } else if (currentPhase.kind === 'hold') {
    orbScale = 1.16;
  } else if (currentPhase.kind === 'exhale') {
    orbScale = 1.16 - ease(phaseProgress) * 0.42;
  } else {
    orbScale = 0.74;
  }

  const remainingTotal = Math.max(0, Math.ceil(totalTargetSec - elapsedSec));
  const remMin = String(Math.floor(remainingTotal / 60)).padStart(2, '0');
  const remSec = String(remainingTotal % 60).padStart(2, '0');
  const completedCycles = Math.floor(elapsedSec / cycleSeconds);

  const phaseAccent =
    currentPhase.kind === 'inhale'
      ? 'from-teal-400/35 to-sky-500/35 border-teal-400/60'
      : currentPhase.kind === 'hold'
        ? 'from-indigo-400/35 to-teal-400/35 border-indigo-400/60'
        : currentPhase.kind === 'exhale'
          ? 'from-sky-500/30 to-emerald-500/30 border-sky-400/50'
          : 'from-slate-600/25 to-teal-600/20 border-slate-500/50';

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-100">
            {isHi ? 'शांत श्वास अभ्यास' : 'Guided Breathing Studio'}
          </h1>
          <p className="text-sm text-slate-400">
            {isHi
              ? 'तनाव कम करने, दिल की धड़कन संतुलित रखने और बेहतर नींद के लिए धीमी सांस का अभ्यास करें'
              : 'Slow, paced breathing exercises to calm your nervous system, ease stress, and prepare for restful sleep'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleSound}
          className="inline-flex items-center gap-1.5 rounded-xl hb-btn-secondary px-3.5 py-2 text-xs self-start cursor-pointer"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-teal-400" />
          ) : (
            <VolumeX className="w-4 h-4 text-slate-400" />
          )}
          <span>
            {soundEnabled
              ? isHi
                ? 'सॉफ्ट चाइम चालू'
                : 'Soft Chime On'
              : isHi
                ? 'चाइम बंद'
                : 'Chime Off'}
          </span>
        </button>
      </div>

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Interactive Breathing Orb */}
        <section className="lg:col-span-7 rounded-2xl hb-card p-6 sm:p-8 flex flex-col items-center justify-between gap-6">
          {/* Duration & Cycle Readout */}
          <div className="w-full flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-xl bg-[#0d151b] p-1 border border-[#22303c]">
              {DURATIONS_MIN.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setDurationMin(m);
                    resetSession(true);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    durationMin === m
                      ? 'bg-teal-600 text-white'
                      : 'text-slate-400 hover:text-slate-100'
                  }`}
                >
                  {m} {isHi ? 'मिनट' : 'min'}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-400 font-mono tabular-nums">
              <span>
                {remMin}:{remSec}
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {completedCycles} {isHi ? 'चक्र' : 'cycles'}
              </span>
            </div>
          </div>

          {/* Animated Orb Viewport */}
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center my-2">
            {/* Static Outer Guide Ring */}
            <div className="absolute inset-3 rounded-full border border-[#253644]" />
            <div className="absolute inset-8 rounded-full border border-dashed border-[#253644]/80" />

            {/* Scaling Breathing Sphere (compositor transform + opacity only) */}
            <div
              className={`w-44 h-44 rounded-full bg-gradient-to-br border flex flex-col items-center justify-center text-center transition-colors duration-500 will-change-transform ${phaseAccent}`}
              style={{
                transform: `scale(${orbScale.toFixed(4)})`,
              }}
            >
              <Wind className="w-5 h-5 text-teal-300 mb-1" />
              <span className="font-mono tabular-nums text-3xl font-extrabold text-white">
                {isRunning || elapsedSec > 0 ? phaseRemaining : currentPhase.seconds}
              </span>
              <span className="text-xs font-bold text-teal-200 mt-0.5 px-2">
                {sessionCompleted
                  ? isHi
                    ? 'पूरा हुआ!'
                    : 'Session Complete'
                  : isRunning || elapsedSec > 0
                    ? isHi
                      ? currentPhase.labelHi
                      : currentPhase.labelEn
                    : isHi
                      ? 'तैयार हैं'
                      : 'Ready'}
              </span>
            </div>
          </div>

          {/* Instruction Line */}
          <div className="text-center space-y-1 max-w-md">
            <p className="text-sm font-semibold text-slate-100">
              {sessionCompleted
                ? isHi
                  ? 'बहुत बढ़िया! आपका शांत श्वास सत्र पूरा हो गया।'
                  : 'Well done! You completed your guided breathing session.'
                : isRunning || elapsedSec > 0
                  ? isHi
                    ? currentPhase.guideHi
                    : currentPhase.guideEn
                  : isHi
                    ? `${technique.nameHi} (${technique.patternLabel}) शुरू करने के लिए प्ले दबाएं।`
                    : `Press Start to begin ${technique.nameEn} (${technique.patternLabel}).`}
            </p>
            <p className="text-xs text-slate-400">
              {isHi ? technique.subtitleHi : technique.subtitleEn}
            </p>
          </div>

          {/* Playback & Habit Log Controls */}
          <div className="w-full flex flex-wrap items-center justify-center gap-3 pt-2 border-t border-[#22303c]">
            <button
              type="button"
              onClick={handleToggleRun}
              className="inline-flex items-center justify-center gap-2 rounded-xl hb-btn-primary px-6 py-2.5 text-sm cursor-pointer"
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4" />
                  <span>{isHi ? 'रोकें' : 'Pause'}</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>
                    {sessionCompleted
                      ? isHi
                        ? 'फिर से शुरू करें'
                        : 'Restart'
                      : elapsedSec > 0
                        ? isHi
                          ? 'जारी रखें'
                          : 'Resume'
                        : isHi
                          ? 'शुरू करें'
                          : 'Start Session'}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => resetSession(true)}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl hb-btn-secondary px-4 py-2.5 text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{isHi ? 'रीसेट' : 'Reset'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleLogMindBreak()}
              disabled={todayLog.stressFreeBreak}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold border transition cursor-pointer ${
                todayLog.stressFreeBreak
                  ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-300 cursor-default'
                  : 'bg-[#17232c] border-[#2a3b49] text-slate-200 hover:border-emerald-400'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {todayLog.stressFreeBreak
                  ? isHi
                    ? 'आज का मन ब्रेक पूरा'
                    : 'Mind Break Logged'
                  : isHi
                    ? 'मन ब्रेक दर्ज करें (+15 pts)'
                    : 'Log Mind Break (+15 pts)'}
              </span>
            </button>
          </div>
        </section>

        {/* Right: Technique Picker & Phase Breakdown */}
        <aside className="lg:col-span-5 space-y-5">
          <div className="rounded-2xl hb-card p-5 sm:p-6 space-y-4">
            <h2 className="text-base font-bold text-slate-100">
              {isHi ? 'तकनीक चुनें' : 'Choose Breathing Technique'}
            </h2>
            <div className="space-y-3">
              {TECHNIQUES.map((item) => {
                const selected = item.id === techniqueId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setTechniqueId(item.id);
                      resetSession(true);
                    }}
                    className={`w-full rounded-xl border p-4 text-left transition cursor-pointer ${
                      selected
                        ? 'bg-[#162730] border-teal-500/60'
                        : 'bg-[#0f171e] border-[#22303c] hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-slate-100">
                        {isHi ? item.nameHi : item.nameEn}
                      </span>
                      <span className="font-mono tabular-nums text-xs font-semibold text-teal-400">
                        {item.patternLabel}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">
                      {isHi ? item.subtitleHi : item.subtitleEn}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl hb-card p-5 sm:p-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-100">
              {isHi ? 'चक्र के चरण' : 'Current Rhythm Breakdown'}
            </h3>
            <div className="grid grid-cols-2 gap-2.5">
              {technique.phases.map((p, idx) => {
                const active =
                  (isRunning || elapsedSec > 0) &&
                  !sessionCompleted &&
                  idx === phaseIndex;
                return (
                  <div
                    key={`${p.kind}-${idx}`}
                    className={`rounded-xl border px-3 py-2.5 transition ${
                      active
                        ? 'bg-teal-500/15 border-teal-400/60'
                        : 'bg-[#0f171e] border-[#22303c]'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span
                        className={
                          active ? 'text-teal-200' : 'text-slate-300'
                        }
                      >
                        {isHi ? p.labelHi : p.labelEn}
                      </span>
                      <span className="font-mono tabular-nums text-teal-400">
                        {p.seconds}s
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
};
