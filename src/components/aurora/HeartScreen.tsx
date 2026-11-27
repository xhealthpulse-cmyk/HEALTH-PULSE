import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Activity, Heart } from 'lucide-react';
import { useAuroraHealth } from '../../context/AuroraHealthContext';
import { AnimatedNumber } from './AnimatedNumber';

export const HeartScreen: React.FC = () => {
  const { state, liveBpm } = useAuroraHealth();

  const liveSeries = state.heartSeries.map((pt, idx) =>
    idx === state.heartSeries.length - 1 ? { ...pt, bpm: liveBpm } : pt,
  );

  const bpms = liveSeries.map((p) => p.bpm);
  const resting = Math.min(...bpms);
  const max = Math.max(...bpms);
  const average = Math.round(bpms.reduce((s, v) => s + v, 0) / bpms.length);

  const hasHeartData = max > 0;
  const zones = [
    { label: 'Restorative', range: '< 95 bpm', pct: hasHeartData ? 64 : 0, color: '#4ADE80' },
    { label: 'Fat Burn', range: '95–125 bpm', pct: hasHeartData ? 22 : 0, color: '#22C55E' },
    { label: 'Cardio & Peak', range: '126+ bpm', pct: hasHeartData ? 14 : 0, color: '#15803D' },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 pt-5 pb-32 space-y-6 animate-screen-in">
      <header className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            Cardiovascular Pulse
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white mt-0.5">
            Heart Rate
          </h1>
        </div>

        <div className="glass-card px-4 py-2.5 flex items-center gap-2.5">
          <Heart className="w-5 h-5 text-emerald-400 fill-emerald-400 animate-heartbeat" />
          <span className="text-xl font-light text-slate-900 dark:text-white tabular-nums">
            <AnimatedNumber value={liveBpm} suffix=" bpm" />
          </span>
        </div>
      </header>

      {/* Resting / Average / Max Cards */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="glass-card p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            Resting
          </p>
          <p className="text-2xl sm:text-3xl font-light text-emerald-600 dark:text-emerald-400 tabular-nums mt-1">
            {resting} <span className="text-xs font-normal">bpm</span>
          </p>
        </div>

        <div className="glass-card p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            Average
          </p>
          <p className="text-2xl sm:text-3xl font-light text-green-600 dark:text-green-400 tabular-nums mt-1">
            {average} <span className="text-xs font-normal">bpm</span>
          </p>
        </div>

        <div className="glass-card p-4 sm:p-5">
          <p className="text-[10px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400">
            Daily Max
          </p>
          <p className="text-2xl sm:text-3xl font-light text-emerald-700 dark:text-emerald-300 tabular-nums mt-1">
            {max} <span className="text-xs font-normal">bpm</span>
          </p>
        </div>
      </div>

      {/* Live-Style Heart Rate Line Chart */}
      <section className="glass-card p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
              24-Hour Rhythm
            </p>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
              Continuous Pulse Curve
            </h2>
          </div>
          <span className="text-xs text-emerald-600 dark:text-emerald-400 inline-flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" />
            Tap points to inspect
          </span>
        </div>

        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={liveSeries}
              margin={{ top: 10, right: 8, left: -20, bottom: 0 }}
            >
              <defs>
                <linearGradient id="heartFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4ADE80" stopOpacity={0.45} />
                  <stop offset="100%" stopColor="#16A34A" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="heartStroke" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#16A34A" />
                  <stop offset="50%" stopColor="#22C55E" />
                  <stop offset="100%" stopColor="#86EFAC" />
                </linearGradient>
              </defs>
              <CartesianGrid
                stroke="rgba(148,163,184,0.12)"
                vertical={false}
              />
              <XAxis
                dataKey="time"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#94a3b8', fontSize: 11 }}
              />
              <YAxis
                domain={[0, 165]}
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
                dataKey="bpm"
                name="Heart Rate (bpm)"
                stroke="url(#heartStroke)"
                strokeWidth={3}
                fill="url(#heartFill)"
                activeDot={{
                  r: 6,
                  fill: '#4ADE80',
                  stroke: '#030704',
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Zones Breakdown */}
      <section className="glass-card p-6 space-y-4">
        <div>
          <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            Time in Zones
          </p>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            Intensity Distribution
          </h2>
        </div>

        <div className="space-y-3">
          {zones.map((z) => (
            <div key={z.label} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {z.label}{' '}
                  <span className="text-slate-500 dark:text-slate-400">
                    ({z.range})
                  </span>
                </span>
                <span className="tabular-nums font-semibold text-slate-900 dark:text-white">
                  {z.pct}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${z.pct}%`, backgroundColor: z.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
