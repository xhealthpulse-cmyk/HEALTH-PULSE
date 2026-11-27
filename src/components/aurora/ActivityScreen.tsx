import React, { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Dumbbell,
  Flame,
  Footprints,
  Plus,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import { useAuroraHealth } from '../../context/AuroraHealthContext';
import type { WorkoutEntry } from '../../types/auroraHealth';
import { AnimatedNumber } from './AnimatedNumber';
import { AuroraRing } from './AuroraRing';

export const ActivityScreen: React.FC = () => {
  const {
    state,
    totalActiveMinutes,
    totalWorkoutCalories,
    addWorkout,
    deleteWorkout,
  } = useAuroraHealth();

  const [showAdd, setShowAdd] = useState(false);
  const [title, setTitle] = useState('Evening Jog');
  const [category, setCategory] = useState<WorkoutEntry['category']>('Run');
  const [durationMin, setDurationMin] = useState(0);
  const [calories, setCalories] = useState(0);
  const [stepsAdded, setStepsAdded] = useState(0);

  const isImperial = state.units === 'imperial';
  const distanceKm = state.todaySteps * 0.00076;
  const distanceDisplay = isImperial
    ? (distanceKm * 0.621371).toFixed(1)
    : distanceKm.toFixed(1);
  const distanceUnit = isImperial ? 'mi' : 'km';

  return (
    <div className="max-w-6xl mx-auto px-4 pt-5 pb-32 space-y-6 animate-screen-in">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            Movement &amp; Workouts
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white mt-0.5">
            Activity
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd((prev) => !prev)}
          className="min-h-[44px] px-4 rounded-2xl aurora-cta text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
        >
          {showAdd ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showAdd ? 'Cancel' : 'Add Workout'}</span>
        </button>
      </header>

      {/* Add Workout Drawer Card */}
      {showAdd && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addWorkout({
              title: title.trim() || `${category} Workout`,
              category,
              durationMin: Math.max(5, durationMin),
              calories: Math.max(10, calories),
              stepsAdded: Math.max(0, stepsAdded),
            });
            setShowAdd(false);
          }}
          className="glass-card p-5 space-y-4 animate-screen-in"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Log New Workout
            </h2>
            <span className="text-xs text-emerald-600 dark:text-emerald-400">
              Updates Steps &amp; Health Score
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-1">
                Workout Name
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full glass-input px-3.5 py-3 text-sm"
              />
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-1">
                Type
              </label>
              <select
                value={category}
                onChange={(e) => {
                  const cat = e.target.value as WorkoutEntry['category'];
                  setCategory(cat);
                  if (cat === 'Run') setStepsAdded(durationMin * 130);
                  else if (cat === 'Walk') setStepsAdded(durationMin * 95);
                  else setStepsAdded(durationMin * 25);
                }}
                className="w-full glass-input px-3.5 py-3 text-sm"
              >
                <option value="Run">Run</option>
                <option value="Walk">Walk</option>
                <option value="Cycle">Cycle</option>
                <option value="Strength">Strength</option>
                <option value="Yoga">Yoga</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-1">
                Minutes
              </label>
              <input
                type="number"
                min={5}
                max={300}
                value={durationMin}
                onChange={(e) => setDurationMin(Number(e.target.value))}
                className="w-full glass-input px-3 py-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-1">
                Burned (kcal)
              </label>
              <input
                type="number"
                min={10}
                max={2500}
                value={calories}
                onChange={(e) => setCalories(Number(e.target.value))}
                className="w-full glass-input px-3 py-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-1">
                Steps Added
              </label>
              <input
                type="number"
                min={0}
                max={40000}
                value={stepsAdded}
                onChange={(e) => setStepsAdded(Number(e.target.value))}
                className="w-full glass-input px-3 py-3 text-sm tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full min-h-[48px] aurora-cta rounded-2xl text-sm cursor-pointer"
          >
            Save Workout
          </button>
        </form>
      )}

      {/* Goal Ring + Weekly Gradient Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-5 glass-card p-6 flex flex-col items-center justify-between gap-4">
          <div className="w-full flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Daily Steps Goal
            </span>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {Math.round(
                Math.min(100, (state.todaySteps / state.goals.stepsGoal) * 100),
              )}
              %
            </span>
          </div>

          <AuroraRing
            value={state.todaySteps}
            max={state.goals.stepsGoal}
            size={186}
            strokeWidth={13}
            colors={['#4ADE80', '#16A34A']}
          >
            <span className="text-4xl font-light text-slate-900 dark:text-white">
              <AnimatedNumber value={state.todaySteps} />
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              of {state.goals.stepsGoal.toLocaleString()} steps
            </span>
          </AuroraRing>

          <div className="grid grid-cols-3 gap-2 w-full pt-2 border-t border-slate-900/10 dark:border-white/10 text-center">
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                Distance
              </p>
              <p className="text-base font-medium text-slate-900 dark:text-white tabular-nums mt-0.5">
                {distanceDisplay} {distanceUnit}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                Active Min
              </p>
              <p className="text-base font-medium text-slate-900 dark:text-white tabular-nums mt-0.5">
                {totalActiveMinutes}m
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                Burned
              </p>
              <p className="text-base font-medium text-slate-900 dark:text-white tabular-nums mt-0.5">
                {totalWorkoutCalories} kcal
              </p>
            </div>
          </div>
        </section>

        {/* Weekly Interactive Bar Chart */}
        <section className="lg:col-span-7 glass-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                7-Day Trend
              </p>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Weekly Steps
              </h2>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Tap or hover bars
            </span>
          </div>

          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={state.weeklyActivity}
                margin={{ top: 8, right: 8, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="auroraBarGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4ADE80" stopOpacity={0.96} />
                    <stop offset="100%" stopColor="#15803D" stopOpacity={0.88} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  stroke="rgba(148,163,184,0.12)"
                  vertical={false}
                />
                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(74,222,128,0.06)' }}
                  contentStyle={{
                    backgroundColor: 'rgba(5, 10, 7, 0.94)',
                    border: '1px solid rgba(74,222,128,0.24)',
                    borderRadius: '16px',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="steps"
                  name="Steps"
                  fill="url(#auroraBarGrad)"
                  radius={[10, 10, 4, 4]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Workout Log */}
      <section className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Today&apos;s Sessions
            </p>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Workout Log
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {state.workouts.length} logged
          </span>
        </div>

        {state.workouts.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
            No workouts logged yet today. Tap Add Workout above to log one.
          </p>
        ) : (
          <div className="divide-y divide-slate-900/10 dark:divide-white/10">
            {state.workouts.map((wk) => (
              <div
                key={wk.id}
                className="py-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400">
                    <Dumbbell className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {wk.title}
                    </p>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      <span>{wk.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Timer className="w-3 h-3" /> {wk.durationMin}m
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Flame className="w-3 h-3" /> {wk.calories} kcal
                      </span>
                      {wk.stepsAdded > 0 && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <Footprints className="w-3 h-3" /> +{wk.stepsAdded.toLocaleString()}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs text-slate-500 dark:text-slate-400 hidden sm:inline">
                    {wk.timeLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => deleteWorkout(wk.id)}
                    aria-label={`Remove ${wk.title}`}
                    className="w-11 h-11 rounded-2xl flex items-center justify-center text-slate-400 hover:text-emerald-300 hover:bg-emerald-500/15 transition cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
