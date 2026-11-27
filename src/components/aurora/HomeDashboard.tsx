import React from 'react';
import {
  Activity,
  Box,
  ChevronRight,
  Droplets,
  Flame,
  HeartPulse,
  Moon,
  Smile,
  Sparkles,
  Stethoscope,
} from 'lucide-react';
import {
  MOOD_META,
  useAuroraHealth,
} from '../../context/AuroraHealthContext';
import { AnimatedNumber } from './AnimatedNumber';
import { AuroraRing } from './AuroraRing';
import { MiniSparkline } from './MiniSparkline';

export const HomeDashboard: React.FC = () => {
  const {
    state,
    setActiveTab,
    healthScore,
    totalCaloriesConsumed,
    totalActiveMinutes,
    liveBpm,
    addWater,
  } = useAuroraHealth();

  const hour = new Date().getHours();
  const greeting =
    hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const dateLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  const isImperial = state.units === 'imperial';
  const waterDisplay = isImperial
    ? Math.round(state.waterMl / 29.5735)
    : state.waterMl;
  const waterGoalDisplay = isImperial
    ? Math.round(state.goals.waterGoalMl / 29.5735)
    : state.goals.waterGoalMl;
  const waterUnit = isImperial ? 'oz' : 'ml';

  const scoreStatus =
    healthScore === 0
      ? 'Ready to Log'
      : healthScore >= 85
        ? 'Optimal Balance'
        : healthScore >= 70
          ? 'Strong Momentum'
          : healthScore >= 55
            ? 'Steady Progress'
            : 'Recovery Focus';

  const getInsight = () => {
    const waterPct = state.waterMl / Math.max(500, state.goals.waterGoalMl);
    if (waterPct < 0.7) {
      return {
        title: 'Hydration Boost Opportunity',
        body: `You are at ${Math.round(waterPct * 100)}% of your daily water target. Adding one glass now lifts energy and pushes your Health Score higher.`,
        cta: `Add +1 Glass (${isImperial ? '8 oz' : '250 ml'})`,
        onAction: () => addWater(250),
      };
    }
    if (state.sleepHours < state.goals.sleepGoalHours - 0.5) {
      return {
        title: 'Prioritize Deep Recovery Tonight',
        body: `Last night was ${state.sleepHours.toFixed(1)}h against your ${state.goals.sleepGoalHours}h target. Dim screens 30 minutes before bed to boost deep sleep.`,
        cta: 'Review Sleep Stages',
        onAction: () => setActiveTab('sleep'),
      };
    }
    if (totalActiveMinutes < state.goals.activeMinutesGoal) {
      return {
        title: 'Afternoon Movement Window',
        body: `Only ${state.goals.activeMinutesGoal - totalActiveMinutes} active minutes remain to hit today's goal. A brisk 15-minute walk clears mental fatigue.`,
        cta: 'Log Activity',
        onAction: () => setActiveTab('activity'),
      };
    }
    return {
      title: 'All Systems Aligned Today',
      body: `Your hydration, movement, and sleep rhythm are strongly balanced. Take 60 seconds for a mood check-in to capture today's momentum.`,
      cta: 'Log Mood Check-in',
      onAction: () => setActiveTab('mood'),
    };
  };

  const insight = getInsight();
  const moodInfo = MOOD_META[state.currentMood];

  const nonZeroHeart = state.heartSeries.map((h) => h.bpm).filter((b) => b > 0);
  const restingHeart = nonZeroHeart.length > 0 ? Math.min(...nonZeroHeart) : 0;

  const metricCards = [
    {
      id: 'steps',
      label: 'STEPS',
      value: state.todaySteps,
      decimals: 0,
      suffix: '',
      goalText: `Goal ${state.goals.stepsGoal.toLocaleString()}`,
      pct: Math.min(100, (state.todaySteps / Math.max(1000, state.goals.stepsGoal)) * 100),
      icon: Activity,
      from: '#4ADE80',
      to: '#16A34A',
      spark: state.weeklyActivity.map((d) => d.steps),
      onClick: () => setActiveTab('activity'),
    },
    {
      id: 'heart',
      label: 'HEART RATE',
      value: liveBpm,
      decimals: 0,
      suffix: ' bpm',
      goalText: `Resting ${restingHeart} bpm`,
      pct: Math.min(100, (liveBpm / 110) * 100),
      icon: HeartPulse,
      from: '#22C55E',
      to: '#15803D',
      spark: state.heartSeries.map((h) => h.bpm),
      onClick: () => setActiveTab('heart'),
    },
    {
      id: 'sleep',
      label: 'SLEEP',
      value: state.sleepHours,
      decimals: 1,
      suffix: ' hrs',
      goalText: `Goal ${state.goals.sleepGoalHours} hrs`,
      pct: Math.min(100, (state.sleepHours / Math.max(4, state.goals.sleepGoalHours)) * 100),
      icon: Moon,
      from: '#10B981',
      to: '#4ADE80',
      spark: state.sleepTrend.map((s) => s.hours),
      onClick: () => setActiveTab('sleep'),
    },
    {
      id: 'water',
      label: 'WATER',
      value: waterDisplay,
      decimals: 0,
      suffix: ` ${waterUnit}`,
      goalText: `Goal ${waterGoalDisplay.toLocaleString()} ${waterUnit}`,
      pct: Math.min(100, (state.waterMl / Math.max(500, state.goals.waterGoalMl)) * 100),
      icon: Droplets,
      from: '#86EFAC',
      to: '#22C55E',
      spark: [0, 0, 0, 0, state.waterMl],
      onClick: () => setActiveTab('nutrition'),
    },
    {
      id: 'calories',
      label: 'CALORIES',
      value: totalCaloriesConsumed,
      decimals: 0,
      suffix: ' kcal',
      goalText: `Goal ${state.goals.caloriesGoal.toLocaleString()} kcal`,
      pct: Math.min(
        100,
        (totalCaloriesConsumed / Math.max(800, state.goals.caloriesGoal)) * 100,
      ),
      icon: Flame,
      from: '#34D399',
      to: '#059669',
      spark: [0, 0, 0, totalCaloriesConsumed],
      onClick: () => setActiveTab('nutrition'),
    },
    {
      id: 'mood',
      label: 'MOOD',
      textValue:
        state.moodEntries.length === 0
          ? '0'
          : `${moodInfo.emoji} ${moodInfo.label}`,
      goalText: `${state.moodEntries.length} check-ins logged`,
      pct: state.moodEntries.length === 0 ? 0 : moodInfo.score,
      icon: Smile,
      from: '#4ADE80',
      to: '#10B981',
      spark:
        state.moodEntries.length === 0
          ? [0, 0, 0, 0, 0]
          : [0, 0, 0, 0, moodInfo.score],
      onClick: () => setActiveTab('mood'),
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 pt-5 pb-32 space-y-6 animate-screen-in">
      {/* Brand + Quick Launch Header */}
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/assets/aistudio/image_9e0bd4eb.png"
              alt="Health Pulse — Your Daily Rhythm"
              className="h-12 sm:h-14 w-auto rounded-2xl border border-emerald-400/25 object-cover shadow-[0_8px_24px_rgba(34,197,94,0.2)] shrink-0"
            />
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('aidoctor')}
              className="min-h-[44px] px-3.5 rounded-2xl glass-card-interactive inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-emerald-300 shrink-0 cursor-pointer"
            >
              <Stethoscope className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>AI Doctor</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('body3d')}
              className="min-h-[44px] px-3.5 rounded-2xl glass-card-interactive inline-flex items-center gap-2 text-xs font-semibold text-slate-800 dark:text-emerald-300 shrink-0 cursor-pointer"
            >
              <Box className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>3D Body</span>
            </button>
          </div>
        </div>

        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            {dateLabel}
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-white truncate mt-0.5">
            {greeting}, {state.userName}
          </h1>
        </div>
      </header>

      {/* Hero Split: Central Health Score Ring + Today's Insight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <section className="lg:col-span-7 glass-card p-6 flex flex-col items-center justify-center text-center space-y-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
            Daily Health Score
          </p>

          <AuroraRing
            value={healthScore}
            max={100}
            size={212}
            strokeWidth={14}
            glowPulse
            colors={['#4ADE80', '#22C55E', '#10B981']}
          >
            <span className="text-6xl font-light text-slate-900 dark:text-white tracking-tight">
              <AnimatedNumber value={healthScore} />
            </span>
            <span className="text-[11px] uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400 mt-1">
              {scoreStatus}
            </span>
          </AuroraRing>

          <div className="flex flex-wrap items-center justify-center gap-4 text-xs text-slate-600 dark:text-slate-300/85 pt-1">
            <span>
              Steps{' '}
              <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {Math.round(
                  Math.min(100, (state.todaySteps / state.goals.stepsGoal) * 100),
                )}
                %
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Sleep{' '}
              <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {state.sleepHours.toFixed(1)}h
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Water{' '}
              <strong className="font-semibold text-slate-900 dark:text-white tabular-nums">
                {Math.round(
                  Math.min(100, (state.waterMl / state.goals.waterGoalMl) * 100),
                )}
                %
              </strong>
            </span>
          </div>
        </section>

        {/* Today's Insight Card */}
        <section className="lg:col-span-5 glass-card p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] uppercase tracking-[0.16em] text-emerald-600 dark:text-emerald-400 font-semibold inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Today&apos;s Insight
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                Live Sync
              </span>
            </div>

            <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
              {insight.title}
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300/85 leading-relaxed">
              {insight.body}
            </p>
          </div>

          <button
            type="button"
            onClick={insight.onAction}
            className="w-full min-h-[46px] aurora-cta rounded-2xl px-4 text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>{insight.cta}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </section>
      </div>

      {/* 6 Glass Metric Cards */}
      <section aria-label="Today's metrics">
        <div className="flex items-center justify-between mb-3 px-1">
          <p className="text-[11px] uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
            Vital Metrics
          </p>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Tap any card to open details
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {metricCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={card.onClick}
                className="glass-card-interactive p-4 sm:p-5 text-left flex flex-col justify-between gap-3 cursor-pointer min-h-[156px]"
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="text-[11px] uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400 font-medium">
                    {card.label}
                  </span>
                  <span
                    className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      background: `linear-gradient(135deg, ${card.from}28, ${card.to}28)`,
                      border: `1px solid ${card.from}45`,
                    }}
                  >
                    <Icon
                      className="w-4 h-4"
                      style={{ color: card.from }}
                    />
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-2xl sm:text-3xl font-light text-slate-900 dark:text-white tracking-tight">
                    {'textValue' in card && card.textValue ? (
                      <span>{card.textValue}</span>
                    ) : (
                      <AnimatedNumber
                        value={card.value ?? 0}
                        decimals={card.decimals}
                        suffix={card.suffix}
                      />
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                    {card.goalText}
                  </p>
                </div>

                <div className="space-y-2 w-full">
                  <MiniSparkline
                    data={card.spark}
                    fromColor={card.from}
                    toColor={card.to}
                  />
                  <div className="h-1.5 w-full rounded-full bg-slate-900/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.round(card.pct)}%`,
                        background: `linear-gradient(90deg, ${card.from}, ${card.to})`,
                      }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
