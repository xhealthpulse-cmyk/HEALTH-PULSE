import React, { useState } from 'react';
import {
  Bell,
  Box,
  Cloud,
  LogOut,
  Moon,
  RotateCcw,
  Ruler,
  Save,
  Stethoscope,
  Sun,
  UserCheck,
} from 'lucide-react';
import { useAuroraHealth } from '../../context/AuroraHealthContext';

export const ProfileGoalsScreen: React.FC = () => {
  const {
    state,
    setActiveTab,
    updateProfileSettings,
    resetSampleData,
    user,
    cloudSyncing,
    signInWithGoogleSync,
    signOutCloudSync,
  } = useAuroraHealth();

  const [nameDraft, setNameDraft] = useState(state.userName);
  const [stepsGoal, setStepsGoal] = useState(state.goals.stepsGoal);
  const [waterGoalMl, setWaterGoalMl] = useState(state.goals.waterGoalMl);
  const [sleepGoalHours, setSleepGoalHours] = useState(state.goals.sleepGoalHours);
  const [caloriesGoal, setCaloriesGoal] = useState(state.goals.caloriesGoal);
  const [activeMinutesGoal, setActiveMinutesGoal] = useState(
    state.goals.activeMinutesGoal,
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateProfileSettings({
      userName: nameDraft,
      goals: {
        stepsGoal: Math.max(1000, Math.min(50000, stepsGoal)),
        waterGoalMl: Math.max(500, Math.min(8000, waterGoalMl)),
        sleepGoalHours: Math.max(4, Math.min(14, sleepGoalHours)),
        caloriesGoal: Math.max(800, Math.min(6000, caloriesGoal)),
        activeMinutesGoal: Math.max(10, Math.min(300, activeMinutesGoal)),
      },
    });
  };

  return (
    <div className="max-w-4xl mx-auto px-4 pt-5 pb-32 space-y-6 animate-screen-in">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/assets/aistudio/image_9e0bd4eb.png"
            alt="Health Pulse logo"
            className="h-12 w-auto rounded-2xl border border-emerald-400/25 object-cover shadow-[0_6px_18px_rgba(34,197,94,0.18)] shrink-0"
          />
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Personalization
            </p>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white mt-0.5 truncate">
              Profile &amp; Goals
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('aidoctor')}
            className="min-h-[44px] px-3.5 rounded-2xl glass-card-interactive inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-emerald-300 cursor-pointer"
          >
            <Stethoscope className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>AI Doctor</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('body3d')}
            className="min-h-[44px] px-4 rounded-2xl glass-card-interactive inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-emerald-300 cursor-pointer"
          >
            <Box className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>Open 3D Body</span>
          </button>
        </div>
      </header>

      {/* Preferences Switches (Dark Theme, Units, Notifications) */}
      <section className="glass-card p-5 sm:p-6 space-y-3">
        <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
          App Experience
        </p>

        {/* Dark Theme Toggle */}
        <div className="min-h-[56px] rounded-2xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {state.darkTheme ? (
              <Moon className="w-5 h-5 text-emerald-400" />
            ) : (
              <Sun className="w-5 h-5 text-emerald-600" />
            )}
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Dark Aurora Theme
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {state.darkTheme ? 'Obsidian black & green glass' : 'Mint frosted glass'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={state.darkTheme}
            onClick={() =>
              updateProfileSettings({ darkTheme: !state.darkTheme })
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              state.darkTheme ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                state.darkTheme ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {/* Units Toggle */}
        <div className="min-h-[56px] rounded-2xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Ruler className="w-5 h-5 text-emerald-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Measurement Units
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {state.units === 'metric' ? 'km · ml · kcal' : 'mi · oz · kcal'}
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-slate-900/10 dark:bg-white/10 p-1">
            {(['metric', 'imperial'] as const).map((unit) => (
              <button
                key={unit}
                type="button"
                onClick={() => updateProfileSettings({ units: unit })}
                className={`min-h-[36px] px-3 rounded-lg text-xs font-semibold capitalize transition cursor-pointer ${
                  state.units === unit
                    ? 'bg-emerald-400 text-black'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                {unit}
              </button>
            ))}
          </div>
        </div>

        {/* Notifications Toggle */}
        <div className="min-h-[56px] rounded-2xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Bell className="w-5 h-5 text-green-400" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                Smart Reminders
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Hydration &amp; evening wind-down nudges
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={state.notifications}
            onClick={() =>
              updateProfileSettings({ notifications: !state.notifications })
            }
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
              state.notifications ? 'bg-emerald-500' : 'bg-slate-400'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                state.notifications ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Editable Profile & Daily Goals */}
      <form onSubmit={handleSave} className="glass-card p-5 sm:p-6 space-y-4">
        <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
          Daily Targets
        </p>

        <div>
          <label className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-1.5">
            Display Name
          </label>
          <input
            type="text"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            maxLength={80}
            className="w-full glass-input px-4 py-3 text-sm"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-1.5">
              Daily Steps Goal
            </label>
            <input
              type="number"
              min={1000}
              max={50000}
              step={500}
              value={stepsGoal}
              onChange={(e) => setStepsGoal(Number(e.target.value))}
              className="w-full glass-input px-4 py-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-1.5">
              Daily Water Goal (ml)
            </label>
            <input
              type="number"
              min={500}
              max={8000}
              step={250}
              value={waterGoalMl}
              onChange={(e) => setWaterGoalMl(Number(e.target.value))}
              className="w-full glass-input px-4 py-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-1.5">
              Sleep Goal (hours)
            </label>
            <input
              type="number"
              min={4}
              max={14}
              step={0.5}
              value={sleepGoalHours}
              onChange={(e) => setSleepGoalHours(Number(e.target.value))}
              className="w-full glass-input px-4 py-3 text-sm tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-1.5">
              Calories Goal (kcal)
            </label>
            <input
              type="number"
              min={800}
              max={6000}
              step={50}
              value={caloriesGoal}
              onChange={(e) => setCaloriesGoal(Number(e.target.value))}
              className="w-full glass-input px-4 py-3 text-sm tabular-nums"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 mb-1.5">
              Active Minutes Goal
            </label>
            <input
              type="number"
              min={10}
              max={300}
              step={5}
              value={activeMinutesGoal}
              onChange={(e) => setActiveMinutesGoal(Number(e.target.value))}
              className="w-full glass-input px-4 py-3 text-sm tabular-nums"
            />
          </div>
        </div>

        <button
          type="submit"
          className="w-full min-h-[48px] aurora-cta rounded-2xl text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>Save Goals &amp; Profile</span>
        </button>
      </form>

      {/* Cloud Sync & Sample Reset */}
      <section className="glass-card p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0 text-emerald-600 dark:text-emerald-400">
            {user ? <UserCheck className="w-5 h-5" /> : <Cloud className="w-5 h-5" />}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {user
                ? `Synced: ${user.email || 'Google Account'}`
                : 'Cloud Sync (Optional)'}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {user
                ? cloudSyncing
                  ? 'Saving changes to Firestore...'
                  : 'All goals & logs synced across devices'
                : 'Sign in with Google to back up your health history to Firestore'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => void signOutCloudSync()}
              className="min-h-[44px] px-4 rounded-2xl border border-slate-900/15 dark:border-white/15 bg-slate-900/5 dark:bg-white/8 text-xs font-semibold text-slate-800 dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogleSync()}
              className="min-h-[44px] px-4 rounded-2xl border border-emerald-400/40 bg-emerald-500/15 text-xs font-semibold text-emerald-700 dark:text-emerald-300 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Cloud className="w-4 h-4" />
              <span>Sync with Google</span>
            </button>
          )}

          <button
            type="button"
            onClick={resetSampleData}
            className="min-h-[44px] px-3.5 rounded-2xl border border-slate-900/15 dark:border-white/15 bg-slate-900/5 dark:bg-white/5 text-xs font-medium text-slate-600 dark:text-slate-300 inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset to 0</span>
          </button>
        </div>
      </section>
    </div>
  );
};
