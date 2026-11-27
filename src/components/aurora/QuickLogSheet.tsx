import React, { useState } from 'react';
import {
  Droplets,
  Dumbbell,
  Smile,
  Stethoscope,
  Utensils,
  X,
} from 'lucide-react';
import {
  MOOD_META,
  useAuroraHealth,
} from '../../context/AuroraHealthContext';
import type { MoodId, WorkoutEntry } from '../../types/auroraHealth';

type QuickMode = 'water' | 'workout' | 'meal' | 'mood';

export const QuickLogSheet: React.FC = () => {
  const {
    state,
    quickLogOpen,
    setQuickLogOpen,
    setActiveTab,
    addWater,
    addWorkout,
    addMeal,
    logMood,
  } = useAuroraHealth();

  const [mode, setMode] = useState<QuickMode>('water');

  // Workout form
  const [wkTitle, setWkTitle] = useState('');
  const [wkCategory, setWkCategory] = useState<WorkoutEntry['category']>('Walk');
  const [wkMin, setWkMin] = useState(0);
  const [wkCal, setWkCal] = useState(0);

  // Meal form
  const [mealName, setMealName] = useState('');
  const [mealCalories, setMealCalories] = useState(0);
  const [mealType, setMealType] = useState<'Breakfast' | 'Lunch' | 'Dinner' | 'Snack'>('Snack');

  // Mood form
  const [moodPick, setMoodPick] = useState<MoodId>(state.currentMood);
  const [moodNote, setMoodNote] = useState('');

  if (!quickLogOpen) return null;

  const isImperial = state.units === 'imperial';
  const glassLabel = isImperial ? '8 oz' : '250 ml';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm p-0 sm:p-4"
      onClick={() => setQuickLogOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Quick Health Log"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md glass-card rounded-t-[28px] sm:rounded-[28px] p-5 pb-7 sm:p-6 space-y-5 animate-screen-in"
      >
        {/* Drag handle (mobile) + Header */}
        <div className="space-y-3">
          <div className="w-10 h-1 rounded-full bg-white/20 mx-auto sm:hidden" />
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                Quick Log
              </p>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Add to Today&apos;s Pulse
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setQuickLogOpen(false)}
              aria-label="Close quick log"
              className="w-11 h-11 rounded-2xl bg-slate-900/5 dark:bg-white/10 border border-slate-900/10 dark:border-white/15 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-white/15 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mode Selector */}
        <div className="grid grid-cols-4 gap-2">
          {(
            [
              { id: 'water', label: 'Water', icon: Droplets },
              { id: 'workout', label: 'Workout', icon: Dumbbell },
              { id: 'meal', label: 'Meal', icon: Utensils },
              { id: 'mood', label: 'Mood', icon: Smile },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className={`min-h-[48px] rounded-2xl border flex flex-col items-center justify-center gap-1 py-2 text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-700 dark:text-emerald-300 shadow-[0_0_16px_rgba(34,197,94,0.28)]'
                    : 'bg-slate-900/5 dark:bg-white/5 border-slate-900/10 dark:border-white/10 text-slate-600 dark:text-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Mode 1: Water */}
        {mode === 'water' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-2xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 p-4">
              <div>
                <p className="text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  Today&apos;s Hydration
                </p>
                <p className="text-2xl font-light text-slate-900 dark:text-white tabular-nums mt-0.5">
                  {isImperial
                    ? `${Math.round(state.waterMl / 29.5735)} / ${Math.round(state.goals.waterGoalMl / 29.5735)} oz`
                    : `${state.waterMl.toLocaleString()} / ${state.goals.waterGoalMl.toLocaleString()} ml`}
                </p>
              </div>
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {Math.round((state.waterMl / Math.max(500, state.goals.waterGoalMl)) * 100)}%
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  addWater(250);
                  setQuickLogOpen(false);
                }}
                className="aurora-cta min-h-[48px] rounded-2xl px-4 text-sm cursor-pointer"
              >
                +1 Glass ({glassLabel})
              </button>
              <button
                type="button"
                onClick={() => {
                  addWater(500);
                  setQuickLogOpen(false);
                }}
                className="min-h-[48px] rounded-2xl border border-slate-900/15 dark:border-white/15 bg-slate-900/5 dark:bg-white/8 text-sm font-semibold text-slate-800 dark:text-white hover:bg-white/15 cursor-pointer"
              >
                +1 Bottle ({isImperial ? '16 oz' : '500 ml'})
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setQuickLogOpen(false);
                setActiveTab('nutrition');
              }}
              className="w-full min-h-[44px] text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Open Nutrition &amp; Water Screen →
            </button>
          </div>
        )}

        {/* Mode 2: Workout */}
        {mode === 'workout' && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              addWorkout({
                title: wkTitle.trim() || `${wkCategory} Session`,
                category: wkCategory,
                durationMin: Math.max(5, wkMin),
                calories: Math.max(15, wkCal),
                stepsAdded:
                  wkCategory === 'Run'
                    ? wkMin * 130
                    : wkCategory === 'Walk'
                      ? wkMin * 95
                      : wkMin * 25,
              });
              setQuickLogOpen(false);
            }}
          >
            <input
              type="text"
              value={wkTitle}
              onChange={(e) => setWkTitle(e.target.value)}
              placeholder="Workout name"
              className="w-full glass-input px-3.5 py-3 text-sm"
            />
            <div className="grid grid-cols-3 gap-2">
              <select
                value={wkCategory}
                onChange={(e) =>
                  setWkCategory(e.target.value as WorkoutEntry['category'])
                }
                className="glass-input px-3 py-3 text-xs"
              >
                <option value="Walk">Walk</option>
                <option value="Run">Run</option>
                <option value="Cycle">Cycle</option>
                <option value="Strength">Strength</option>
                <option value="Yoga">Yoga</option>
              </select>
              <input
                type="number"
                min={5}
                max={240}
                value={wkMin}
                onChange={(e) => setWkMin(Number(e.target.value))}
                placeholder="Min"
                className="glass-input px-3 py-3 text-xs tabular-nums"
              />
              <input
                type="number"
                min={10}
                max={2000}
                value={wkCal}
                onChange={(e) => setWkCal(Number(e.target.value))}
                placeholder="kcal"
                className="glass-input px-3 py-3 text-xs tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full aurora-cta min-h-[48px] rounded-2xl text-sm cursor-pointer"
            >
              Log Workout
            </button>
          </form>
        )}

        {/* Mode 3: Meal */}
        {mode === 'meal' && (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              addMeal({
                name: mealName.trim() || `${mealType} Plate`,
                mealType,
                calories: Math.max(20, mealCalories),
                proteinG: Math.round((mealCalories * 0.22) / 4),
                carbsG: Math.round((mealCalories * 0.48) / 4),
                fatG: Math.round((mealCalories * 0.3) / 9),
              });
              setMealName('');
              setQuickLogOpen(false);
            }}
          >
            <input
              type="text"
              value={mealName}
              onChange={(e) => setMealName(e.target.value)}
              placeholder="e.g. Avocado Toast & Eggs"
              className="w-full glass-input px-3.5 py-3 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={mealType}
                onChange={(e) =>
                  setMealType(
                    e.target.value as 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack',
                  )
                }
                className="glass-input px-3 py-3 text-xs"
              >
                <option value="Breakfast">Breakfast</option>
                <option value="Lunch">Lunch</option>
                <option value="Dinner">Dinner</option>
                <option value="Snack">Snack</option>
              </select>
              <input
                type="number"
                min={20}
                max={2500}
                value={mealCalories}
                onChange={(e) => setMealCalories(Number(e.target.value))}
                placeholder="Calories (kcal)"
                className="glass-input px-3 py-3 text-xs tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full aurora-cta min-h-[48px] rounded-2xl text-sm cursor-pointer"
            >
              Add Meal
            </button>
            <button
              type="button"
              onClick={() => {
                setQuickLogOpen(false);
                setActiveTab('nutrition');
              }}
              className="w-full min-h-[44px] text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Open Full Nutrition Log →
            </button>
          </form>
        )}

        {/* Mode 4: Mood */}
        {mode === 'mood' && (
          <div className="space-y-3">
            <div className="grid grid-cols-5 gap-1.5">
              {(Object.keys(MOOD_META) as MoodId[]).map((mId) => {
                const info = MOOD_META[mId];
                const selected = moodPick === mId;
                return (
                  <button
                    key={mId}
                    type="button"
                    onClick={() => setMoodPick(mId)}
                    className={`min-h-[56px] rounded-2xl border flex flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer transition ${
                      selected
                        ? 'bg-emerald-500/20 border-emerald-400/70 text-slate-900 dark:text-white shadow-[0_0_14px_rgba(34,197,94,0.35)]'
                        : 'bg-slate-900/5 dark:bg-white/5 border-slate-900/10 dark:border-white/10 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    <span className="text-lg">{info.emoji}</span>
                    <span>{info.label}</span>
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={moodNote}
              onChange={(e) => setMoodNote(e.target.value)}
              placeholder="Quick reflection note (optional)..."
              className="w-full glass-input px-3.5 py-3 text-sm"
            />
            <button
              type="button"
              onClick={() => {
                logMood(moodPick, moodNote);
                setMoodNote('');
                setQuickLogOpen(false);
              }}
              className="w-full aurora-cta min-h-[48px] rounded-2xl text-sm cursor-pointer"
            >
              Save Mood Check-in
            </button>
            <button
              type="button"
              onClick={() => {
                setQuickLogOpen(false);
                setActiveTab('mood');
              }}
              className="w-full min-h-[44px] text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              Open Mood &amp; Check-in Timeline →
            </button>
          </div>
        )}

        <div className="pt-2 border-t border-slate-900/10 dark:border-white/10">
          <button
            type="button"
            onClick={() => {
              setQuickLogOpen(false);
              setActiveTab('aidoctor');
            }}
            className="w-full min-h-[44px] rounded-2xl border border-emerald-400/35 bg-emerald-500/10 hover:bg-emerald-500/18 text-xs font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <Stethoscope className="w-4 h-4" />
            <span>Ask AI Doctor →</span>
          </button>
        </div>
      </div>
    </div>
  );
};
