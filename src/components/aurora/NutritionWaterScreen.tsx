import React, { useState } from 'react';
import {
  ArrowLeft,
  Droplets,
  Minus,
  Plus,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { useAuroraHealth } from '../../context/AuroraHealthContext';
import type { MealEntry } from '../../types/auroraHealth';
import { AnimatedNumber } from './AnimatedNumber';
import { AuroraRing } from './AuroraRing';

export const NutritionWaterScreen: React.FC = () => {
  const {
    state,
    setActiveTab,
    totalCaloriesConsumed,
    addWater,
    addMeal,
    deleteMeal,
  } = useAuroraHealth();

  const [showMealForm, setShowMealForm] = useState(false);
  const [mealName, setMealName] = useState('');
  const [mealType, setMealType] = useState<MealEntry['mealType']>('Dinner');
  const [calories, setCalories] = useState(0);
  const [proteinG, setProteinG] = useState(0);

  const isImperial = state.units === 'imperial';
  const waterPct = Math.min(
    100,
    Math.round((state.waterMl / Math.max(500, state.goals.waterGoalMl)) * 100),
  );
  const glassesCount = Math.round(state.waterMl / 250);
  const glassTarget = Math.max(1, Math.round(state.goals.waterGoalMl / 250));

  const totalProtein = state.meals.reduce((s, m) => s + m.proteinG, 0);
  const totalCarbs = state.meals.reduce((s, m) => s + m.carbsG, 0);
  const totalFat = state.meals.reduce((s, m) => s + m.fatG, 0);
  const remainingKcal = Math.max(0, state.goals.caloriesGoal - totalCaloriesConsumed);

  return (
    <div className="max-w-6xl mx-auto px-4 pt-5 pb-32 space-y-6 animate-screen-in">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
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
              Hydration &amp; Fuel
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white">
              Nutrition &amp; Water
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowMealForm((prev) => !prev)}
          className="min-h-[44px] px-4 rounded-2xl aurora-cta text-xs sm:text-sm inline-flex items-center gap-1.5 cursor-pointer"
        >
          {showMealForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showMealForm ? 'Cancel' : 'Add Meal'}</span>
        </button>
      </header>

      {showMealForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addMeal({
              name: mealName.trim() || `${mealType} Meal`,
              mealType,
              calories: Math.max(20, calories),
              proteinG: Math.max(0, proteinG),
              carbsG: Math.round((calories * 0.45) / 4),
              fatG: Math.round((calories * 0.3) / 9),
            });
            setMealName('');
            setShowMealForm(false);
          }}
          className="glass-card p-5 space-y-4 animate-screen-in"
        >
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Log a Meal
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={mealName}
              onChange={(e) => setMealName(e.target.value)}
              placeholder="e.g. Grilled Salmon & Greens"
              required
              className="w-full glass-input px-3.5 py-3 text-sm"
            />
            <select
              value={mealType}
              onChange={(e) =>
                setMealType(e.target.value as MealEntry['mealType'])
              }
              className="w-full glass-input px-3.5 py-3 text-sm"
            >
              <option value="Breakfast">Breakfast</option>
              <option value="Lunch">Lunch</option>
              <option value="Dinner">Dinner</option>
              <option value="Snack">Snack</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-1">
                Calories (kcal)
              </label>
              <input
                type="number"
                min={20}
                max={3000}
                value={calories}
                onChange={(e) => setCalories(Number(e.target.value))}
                className="w-full glass-input px-3.5 py-3 text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-1">
                Protein (g)
              </label>
              <input
                type="number"
                min={0}
                max={200}
                value={proteinG}
                onChange={(e) => setProteinG(Number(e.target.value))}
                className="w-full glass-input px-3.5 py-3 text-sm tabular-nums"
              />
            </div>
          </div>
          <button
            type="submit"
            className="w-full min-h-[48px] aurora-cta rounded-2xl text-sm cursor-pointer"
          >
            Save Meal
          </button>
        </form>
      )}

      {/* Water Filling Tank + Calorie Ring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Tap-to-Add Water Glasses with Rising Wave Fill */}
        <section className="lg:col-span-6 glass-card p-6 flex flex-col justify-between gap-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                Daily Hydration
              </p>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Tap to Add Water
              </h2>
            </div>
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {glassesCount} / {glassTarget} glasses
            </span>
          </div>

          <div className="flex items-center gap-5">
            {/* Animated Liquid Vessel */}
            <button
              type="button"
              onClick={() => addWater(250)}
              aria-label="Tap to add one glass of water"
              className="relative w-28 h-40 rounded-[24px] border border-emerald-400/35 bg-slate-900/10 dark:bg-black/40 overflow-hidden shrink-0 cursor-pointer group shadow-[inset_0_0_24px_rgba(34,197,94,0.18)]"
            >
              <div
                className="absolute inset-x-0 bottom-0 transition-all duration-700 ease-out"
                style={{
                  height: `${waterPct}%`,
                  background:
                    'linear-gradient(180deg, rgba(74, 222, 128, 0.88) 0%, rgba(22, 163, 74, 0.78) 100%)',
                }}
              >
                <div
                  className="animate-water-wave absolute -top-2 left-0 w-[200%] h-4 opacity-70"
                  style={{
                    background:
                      'radial-gradient(circle at 25% 50%, rgba(255,255,255,0.55) 18%, transparent 52%) repeat-x',
                    backgroundSize: '28px 14px',
                  }}
                />
              </div>

              <div className="relative z-10 h-full flex flex-col items-center justify-center text-white drop-shadow">
                <Droplets className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" />
                <span className="text-lg font-semibold tabular-nums">
                  {waterPct}%
                </span>
                <span className="text-[10px] uppercase tracking-wider opacity-90">
                  Tap +1
                </span>
              </div>
            </button>

            <div className="flex-1 space-y-3">
              <div>
                <p className="text-3xl font-light text-slate-900 dark:text-white tabular-nums">
                  <AnimatedNumber
                    value={
                      isImperial
                        ? Math.round(state.waterMl / 29.5735)
                        : state.waterMl
                    }
                    suffix={isImperial ? ' oz' : ' ml'}
                  />
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                  Goal{' '}
                  {isImperial
                    ? `${Math.round(state.goals.waterGoalMl / 29.5735)} oz`
                    : `${state.goals.waterGoalMl.toLocaleString()} ml`}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => addWater(-250)}
                  aria-label="Remove one glass"
                  className="w-11 h-11 rounded-2xl bg-slate-900/5 dark:bg-white/10 border border-slate-900/10 dark:border-white/15 flex items-center justify-center text-slate-700 dark:text-slate-200 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => addWater(250)}
                  className="flex-1 min-h-[44px] rounded-2xl aurora-cta text-xs sm:text-sm cursor-pointer px-3"
                >
                  +1 Glass ({isImperial ? '8 oz' : '250 ml'})
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Calorie Ring & Macros */}
        <section className="lg:col-span-6 glass-card p-6 flex flex-col items-center justify-between gap-4">
          <div className="w-full flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Daily Calories
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold tabular-nums">
              {remainingKcal.toLocaleString()} kcal left
            </span>
          </div>

          <AuroraRing
            value={totalCaloriesConsumed}
            max={state.goals.caloriesGoal}
            size={180}
            strokeWidth={13}
            colors={['#4ADE80', '#22C55E', '#15803D']}
          >
            <span className="text-4xl font-light text-slate-900 dark:text-white">
              <AnimatedNumber value={totalCaloriesConsumed} />
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
              of {state.goals.caloriesGoal.toLocaleString()} kcal
            </span>
          </AuroraRing>

          <div className="grid grid-cols-3 gap-2 w-full pt-2 border-t border-slate-900/10 dark:border-white/10 text-center">
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                Protein
              </p>
              <p className="text-base font-medium text-emerald-600 dark:text-emerald-400 tabular-nums mt-0.5">
                {totalProtein}g
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                Carbs
              </p>
              <p className="text-base font-medium text-green-600 dark:text-green-400 tabular-nums mt-0.5">
                {totalCarbs}g
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                Fat
              </p>
              <p className="text-base font-medium text-emerald-700 dark:text-emerald-300 tabular-nums mt-0.5">
                {totalFat}g
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Meal Log */}
      <section className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Today&apos;s Intake
            </p>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Meal Log
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {state.meals.length} entries
          </span>
        </div>

        {state.meals.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
            No meals logged yet today. Tap Add Meal above to log nutrition.
          </p>
        ) : (
          <div className="divide-y divide-slate-900/10 dark:divide-white/10">
            {state.meals.map((meal) => (
              <div
                key={meal.id}
                className="py-3.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400">
                    <Utensils className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                      {meal.name}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      {meal.mealType} · {meal.calories} kcal · {meal.proteinG}g protein ·{' '}
                      {meal.timeLabel}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => deleteMeal(meal.id)}
                  aria-label={`Delete ${meal.name}`}
                  className="w-11 h-11 rounded-2xl flex items-center justify-center text-slate-400 hover:text-emerald-300 hover:bg-emerald-500/15 transition cursor-pointer shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
