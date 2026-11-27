import React, { useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BedDouble, Moon, SlidersHorizontal, Stethoscope, Sun } from 'lucide-react';
import { useAuroraHealth } from '../../context/AuroraHealthContext';
import { AnimatedNumber } from './AnimatedNumber';
import { AuroraRing } from './AuroraRing';

function formatHoursMinutes(hours: number): string {
  const wholeH = Math.floor(hours);
  const mins = Math.round((hours - wholeH) * 60);
  return `${wholeH}h ${String(mins).padStart(2, '0')}m`;
}

export const SleepScreen: React.FC = () => {
  const { state, sleepScore, updateSleep, setActiveTab } = useAuroraHealth();
  const [editing, setEditing] = useState(false);
  const [draftHours, setDraftHours] = useState(state.sleepHours);

  const stageSummaryData = [
    { stage: 'Deep', minutes: state.sleepDeepMin, fill: '#16A34A' },
    { stage: 'Light', minutes: state.sleepLightMin, fill: '#22C55E' },
    { stage: 'REM', minutes: state.sleepRemMin, fill: '#4ADE80' },
  ];

  const handleSaveSleep = (e: React.FormEvent) => {
    e.preventDefault();
    const totalMin = Math.round(draftHours * 60);
    const deep = Math.round(totalMin * 0.23);
    const rem = Math.round(totalMin * 0.24);
    const light = Math.max(30, totalMin - deep - rem);
    updateSleep(draftHours, deep, light, rem);
    setEditing(false);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 pt-5 pb-32 space-y-6 animate-screen-in">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            Rest &amp; Recovery
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white mt-0.5">
            Sleep
          </h1>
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
            onClick={() => {
              setDraftHours(state.sleepHours);
              setEditing((prev) => !prev);
            }}
            className="min-h-[44px] px-4 rounded-2xl glass-card-interactive inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-emerald-300 cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{editing ? 'Close' : 'Log Sleep'}</span>
          </button>
        </div>
      </header>

      {editing && (
        <form
          onSubmit={handleSaveSleep}
          className="glass-card p-5 space-y-4 animate-screen-in"
        >
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-slate-900 dark:text-white">
              Adjust Last Night&apos;s Duration
            </span>
            <span className="text-lg font-light text-emerald-600 dark:text-emerald-400 tabular-nums">
              {formatHoursMinutes(draftHours)}
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={11}
            step={0.1}
            value={draftHours}
            onChange={(e) => setDraftHours(Number(e.target.value))}
            className="w-full"
          />
          <button
            type="submit"
            className="w-full min-h-[46px] aurora-cta rounded-2xl text-sm cursor-pointer"
          >
            Update Sleep Summary
          </button>
        </form>
      )}

      {/* Last-Night Summary + Sleep Score Ring */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-5 glass-card p-6 flex flex-col items-center justify-between gap-4">
          <div className="w-full flex items-center justify-between">
            <span className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Sleep Score
            </span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
              {state.sleepEfficiency}% Efficiency
            </span>
          </div>

          <AuroraRing
            value={sleepScore}
            max={100}
            size={186}
            strokeWidth={13}
            colors={['#4ADE80', '#16A34A']}
          >
            <span className="text-5xl font-light text-slate-900 dark:text-white">
              <AnimatedNumber value={sleepScore} />
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {formatHoursMinutes(state.sleepHours)} total
            </span>
          </AuroraRing>

          <div className="grid grid-cols-2 gap-3 w-full pt-2 border-t border-slate-900/10 dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <Moon className="w-4 h-4 text-emerald-400 shrink-0" />
              <div>
                <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  Bedtime
                </p>
                <p className="text-sm font-medium text-slate-900 dark:text-white tabular-nums">
                  {state.sleepBedtime}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <Sun className="w-4 h-4 text-green-400 shrink-0" />
              <div>
                <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  Wake Up
                </p>
                <p className="text-sm font-medium text-slate-900 dark:text-white tabular-nums">
                  {state.sleepWakeTime}
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Sleep Stages Breakdown */}
        <section className="lg:col-span-7 glass-card p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                Architecture
              </p>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                Sleep Stages
              </h2>
            </div>
            <BedDouble className="w-5 h-5 text-emerald-400" />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            {stageSummaryData.map((st) => (
              <div
                key={st.stage}
                className="rounded-2xl bg-slate-900/5 dark:bg-white/5 border border-slate-900/10 dark:border-white/10 p-3"
              >
                <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
                  {st.stage}
                </p>
                <p
                  className="text-lg font-light tabular-nums mt-0.5"
                  style={{ color: st.fill }}
                >
                  {Math.floor(st.minutes / 60)}h {st.minutes % 60}m
                </p>
              </div>
            ))}
          </div>

          <div className="h-[170px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={stageSummaryData}
                layout="vertical"
                margin={{ top: 4, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  stroke="rgba(148,163,184,0.12)"
                  horizontal={false}
                />
                <XAxis
                  type="number"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
                />
                <YAxis
                  type="category"
                  dataKey="stage"
                  axisLine={false}
                  tickLine={false}
                  width={54}
                  tick={{ fill: '#94a3b8', fontSize: 12 }}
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
                  dataKey="minutes"
                  name="Minutes"
                  radius={[4, 10, 10, 4]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* 7-Day Sleep Trend */}
      <section className="glass-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              Weekly Consistency
            </p>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              7-Day Sleep Trend
            </h2>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Goal {state.goals.sleepGoalHours}h
          </span>
        </div>

        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={state.sleepTrend}
              margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="sleepAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#22C55E" stopOpacity={0.46} />
                  <stop offset="100%" stopColor="#16A34A" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="sleepStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#16A34A" />
                  <stop offset="100%" stopColor="#4ADE80" />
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
                domain={[0, 10]}
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(5, 10, 7, 0.94)',
                  border: '1px solid rgba(74,222,128,0.24)',
                  borderRadius: '16px',
                  color: '#f8fafc',
                  fontSize: '12px',
                }}
              />
              <Area
                type="monotone"
                dataKey="hours"
                name="Sleep (hrs)"
                stroke="url(#sleepStroke)"
                strokeWidth={3}
                fill="url(#sleepAreaFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};
