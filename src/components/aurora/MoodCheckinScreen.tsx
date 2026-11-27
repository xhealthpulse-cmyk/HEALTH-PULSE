import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Sparkles } from 'lucide-react';
import {
  MOOD_META,
  useAuroraHealth,
} from '../../context/AuroraHealthContext';
import type { MoodId } from '../../types/auroraHealth';

const MOOD_LIST: MoodId[] = ['energized', 'calm', 'focused', 'tired', 'stressed'];

export const MoodCheckinScreen: React.FC = () => {
  const { state, setActiveTab, logMood } = useAuroraHealth();
  const [selectedMood, setSelectedMood] = useState<MoodId>(state.currentMood);
  const [note, setNote] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    logMood(selectedMood, note);
    setNote('');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-5 pb-32 space-y-6 animate-screen-in">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => setActiveTab('home')}
          aria-label="Back to Home"
          className="w-11 h-11 rounded-2xl glass-card-interactive flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            Mind &amp; Reflection
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white">
            Mood &amp; Check-in
          </h1>
        </div>
      </header>

      {/* Emoji Mood Selector + Quick Notes */}
      <form onSubmit={handleSubmit} className="glass-card p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              How are you feeling?
            </p>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white mt-0.5">
              Daily Mood Selector
            </h2>
          </div>
          <Sparkles className="w-5 h-5 text-emerald-400" />
        </div>

        <div className="grid grid-cols-5 gap-2">
          {MOOD_LIST.map((mId) => {
            const info = MOOD_META[mId];
            const active = selectedMood === mId;
            return (
              <button
                key={mId}
                type="button"
                onClick={() => setSelectedMood(mId)}
                className={`min-h-[76px] rounded-2xl border flex flex-col items-center justify-center gap-1.5 px-1 py-2 transition cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 border-emerald-400/70 shadow-[0_0_20px_rgba(34,197,94,0.34)] scale-[1.03]'
                    : 'bg-slate-900/5 dark:bg-white/5 border-slate-900/10 dark:border-white/10 hover:bg-white/10'
                }`}
              >
                <span className="text-2xl">{info.emoji}</span>
                <span className="text-[11px] font-medium text-slate-800 dark:text-slate-100">
                  {info.label}
                </span>
              </button>
            );
          })}
        </div>

        <div>
          <label
            htmlFor="mood-note"
            className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-2"
          >
            Quick Note
          </label>
          <textarea
            id="mood-note"
            rows={3}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Write a sentence about your energy, stress, or gratitude today..."
            className="w-full glass-input px-4 py-3 text-sm resize-none"
          />
        </div>

        <button
          type="submit"
          className="w-full min-h-[48px] aurora-cta rounded-2xl text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Save Mood Check-in</span>
        </button>
      </form>

      {/* Mood History Timeline */}
      <section className="glass-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Recent Reflections
            </p>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Mood History Timeline
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {state.moodEntries.length} entries
          </span>
        </div>

        <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-px before:bg-slate-900/15 dark:before:bg-white/15">
          {state.moodEntries.map((entry) => {
            const info = MOOD_META[entry.mood];
            return (
              <div key={entry.id} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[22px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white/80"
                  style={{
                    backgroundColor: info.accent,
                    boxShadow: `0 0 10px ${info.accent}`,
                  }}
                />
                <div className="rounded-2xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 p-4 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white inline-flex items-center gap-2">
                      <span>{info.emoji}</span>
                      <span>{info.label}</span>
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {entry.dateLabel} · {entry.timeLabel}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {entry.note}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
