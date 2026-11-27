import React from 'react';
import {
  Award,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Flame,
  Minus,
  Moon,
  Plus,
  Sparkles,
  Trophy,
  Utensils,
  Wind,
} from 'lucide-react';
import { useHealthBuddy } from '../context/HealthBuddyContext';
import {
  BADGE_CATALOG,
  getPastDateKeys,
  getTodaysChallenge,
} from '../data/indianStudentWellness';
import type { BadgeDefinition } from '../types/healthBuddy';

function BadgeIcon({ iconKey }: { iconKey: BadgeDefinition['iconKey'] }) {
  switch (iconKey) {
    case 'droplets':
      return <Droplets className="w-5 h-5" />;
    case 'moon':
      return <Moon className="w-5 h-5" />;
    case 'dumbbell':
      return <Dumbbell className="w-5 h-5" />;
    case 'sparkles':
      return <Sparkles className="w-5 h-5" />;
    case 'utensils':
      return <Utensils className="w-5 h-5" />;
    case 'flame':
      return <Flame className="w-5 h-5" />;
  }
}

export const HabitsView: React.FC = () => {
  const {
    profile,
    habitLogs,
    todayLog,
    language,
    setActiveTab,
    updateTodayHabits,
    completeDailyChallenge,
  } = useHealthBuddy();

  const isHi = language === 'hindi';
  const challenge = getTodaysChallenge();
  const past7Keys = getPastDateKeys(7);
  const logsMap = new Map(habitLogs.map((l) => [l.date, l]));

  const unlockedSet = new Set(profile?.badges || []);

  const habitItems: Array<{
    key: 'earlySleep' | 'exerciseDone' | 'stressFreeBreak' | 'healthyTiffin';
    titleEn: string;
    titleHi: string;
    subEn: string;
    subHi: string;
    checked: boolean;
    icon: React.ReactNode;
  }> = [
    {
      key: 'earlySleep',
      titleEn: 'Early Sleeper (8+ Hours)',
      titleHi: 'जल्दी सोना (8+ घंटे नींद)',
      subEn: 'Went to bed on time without late-night screen scrolling',
      subHi: 'समय पर सोए और देर रात स्क्रीन से दूर रहे',
      checked: todayLog.earlySleep,
      icon: <Moon className="w-5 h-5 text-indigo-400" />,
    },
    {
      key: 'exerciseDone',
      titleEn: `Active Play / ${profile?.favouriteSport || 'Exercise'}`,
      titleHi: `खेलकूद / ${profile?.favouriteSport || 'व्यायाम'}`,
      subEn: '30+ minutes of outdoor sport, yoga, cycling, or brisk walk',
      subHi: '30+ मिनट खेल, योग, साइकिलिंग या पैदल चलना',
      checked: todayLog.exerciseDone,
      icon: <Dumbbell className="w-5 h-5 text-emerald-400" />,
    },
    {
      key: 'stressFreeBreak',
      titleEn: 'Stress-Free Mind Break',
      titleHi: 'तनाव-मुक्त मन ब्रेक',
      subEn: 'Took calm breathing breaks, music, or screen-free relaxation',
      subHi: 'गहरी सांस, शांत आराम या स्क्रीन-फ्री समय लिया',
      checked: todayLog.stressFreeBreak,
      icon: <Sparkles className="w-5 h-5 text-teal-400" />,
    },
    {
      key: 'healthyTiffin',
      titleEn: 'Healthy Homemade Meals',
      titleHi: 'घर का हेल्दी भोजन',
      subEn: `Ate home-cooked food & fresh fruit (like ${profile?.favouriteFruit || 'fruit'})`,
      subHi: 'घर का बना पौष्टिक खाना और ताज़ा फल खाया',
      checked: todayLog.healthyTiffin,
      icon: <Utensils className="w-5 h-5 text-amber-400" />,
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-6">
      {/* Streak & Points Banner */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl hb-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-500/30 text-orange-400 flex items-center justify-center shrink-0">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400">
              {isHi ? 'वर्तमान स्ट्रीक' : 'Current Streak'}
            </p>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-100">
              {profile?.currentStreak || 0} {isHi ? 'दिन' : 'Days'}
            </p>
            <p className="text-[11px] text-slate-400">
              {isHi ? 'सर्वश्रेष्ठ:' : 'Best:'} {profile?.bestStreak || 0}{' '}
              {isHi ? 'दिन' : 'days'}
            </p>
          </div>
        </div>

        <div className="rounded-2xl hb-card p-5 flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-400">
              {isHi ? 'कुल वेलनेस पॉइंट्स' : 'Total Wellness Points'}
            </p>
            <p className="font-mono tabular-nums text-2xl font-bold text-slate-100">
              {profile?.totalPoints || 0}
            </p>
            <p className="text-[11px] text-slate-400">
              {isHi ? 'आज:' : 'Today:'} +{todayLog.pointsEarned}{' '}
              {isHi ? 'पॉइंट्स' : 'pts'}
            </p>
          </div>
        </div>

        {/* 7-Day Consistency */}
        <div className="rounded-2xl hb-card p-5 flex flex-col justify-between">
          <p className="text-xs font-semibold text-slate-400 mb-2">
            {isHi ? 'पिछले 7 दिन की सक्रियता' : 'Last 7 Days Streak Strip'}
          </p>
          <div className="grid grid-cols-7 gap-1.5">
            {past7Keys.map((dateKey) => {
              const entry = logsMap.get(dateKey);
              const active =
                entry &&
                [
                  entry.waterGlasses >= 6,
                  entry.earlySleep,
                  entry.exerciseDone,
                  entry.stressFreeBreak,
                  entry.healthyTiffin,
                  entry.dailyChallengeDone,
                ].filter(Boolean).length >= 2;

              const dayShort = new Date(`${dateKey}T00:00:00`).toLocaleDateString(
                'en-IN',
                { weekday: 'narrow' },
              );

              return (
                <div key={dateKey} className="flex flex-col items-center gap-1">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-bold border ${
                      active
                        ? 'bg-teal-600 text-white border-teal-500'
                        : 'bg-[#0e151b] text-slate-500 border-[#22303c]'
                    }`}
                  >
                    {active ? '✓' : '·'}
                  </div>
                  <span className="text-[10px] font-semibold text-slate-400">
                    {dayShort}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Habit Checklist + Hydration + Daily Challenge */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-2xl hb-card p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-slate-100">
              {isHi ? 'आज की अच्छी आदतें' : "Today's Habit Tracker"}
            </h2>
            <button
              type="button"
              onClick={() => setActiveTab('breathing')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
            >
              <Wind className="w-3.5 h-3.5" />
              <span>
                {isHi ? 'गाइडेड श्वास अभ्यास खोलें →' : 'Open Breathing Studio →'}
              </span>
            </button>
          </div>

          {/* Water Stepper Card */}
          <div className="rounded-xl hb-card-blue p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/30 text-sky-400 flex items-center justify-center">
                <Droplets className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-100">
                  {isHi
                    ? 'पानी का लक्ष्य (8 गिलास)'
                    : 'Daily Hydration (Goal: 8 Glasses)'}
                </h3>
                <p className="text-xs text-slate-400">
                  {isHi
                    ? 'अच्छी ऊर्जा और ताज़गी के लिए दिन भर पानी पिएं'
                    : 'Sip steadily throughout the day for energy and clarity'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  void updateTodayHabits({
                    waterGlasses: Math.max(0, todayLog.waterGlasses - 1),
                  })
                }
                className="w-9 h-9 rounded-xl hb-btn-secondary flex items-center justify-center cursor-pointer"
                aria-label="Decrease water glasses"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="font-mono tabular-nums text-base font-bold text-sky-300 w-14 text-center">
                {todayLog.waterGlasses}/8
              </span>
              <button
                type="button"
                onClick={() =>
                  void updateTodayHabits({
                    waterGlasses: Math.min(20, todayLog.waterGlasses + 1),
                  })
                }
                className="w-9 h-9 rounded-xl hb-btn-blue flex items-center justify-center cursor-pointer"
                aria-label="Increase water glasses"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Toggle Habits */}
          <div className="space-y-3">
            {habitItems.map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() =>
                  void updateTodayHabits({ [item.key]: !item.checked })
                }
                className={`w-full rounded-xl p-4 border text-left flex items-center justify-between gap-3 transition cursor-pointer ${
                  item.checked
                    ? 'bg-emerald-500/12 border-emerald-500/40'
                    : 'bg-[#0f171e] border-[#22303c] hover:border-teal-500/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#16222b] border border-[#253644] flex items-center justify-center shrink-0">
                    {item.icon}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-100">
                      {isHi ? item.titleHi : item.titleEn}
                    </p>
                    <p className="text-xs text-slate-400">
                      {isHi ? item.subHi : item.subEn}
                    </p>
                  </div>
                </div>
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${
                    item.checked
                      ? 'bg-teal-600 border-teal-500 text-white'
                      : 'bg-[#121b22] border-[#2d404f] text-transparent'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Right Column: Daily Challenge + Badges */}
        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl hb-card p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-100">
                {isHi ? 'डेली चैलेंज' : 'Daily Challenge'}
              </h2>
              <span className="font-mono tabular-nums text-xs font-bold text-amber-300">
                +{challenge.points} {isHi ? 'पॉइंट्स' : 'pts'}
              </span>
            </div>
            <p className="text-sm font-semibold text-teal-300">
              {isHi ? challenge.titleHi : challenge.titleEn}
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              {isHi ? challenge.descHi : challenge.descEn}
            </p>
            {todayLog.dailyChallengeDone ? (
              <div className="rounded-xl bg-emerald-500/12 border border-emerald-500/35 py-2.5 px-3 text-xs font-semibold text-emerald-300 text-center">
                ✓ {isHi ? 'आज का चैलेंज पूरा हुआ!' : 'Completed Today!'}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void completeDailyChallenge()}
                className="w-full rounded-xl hb-btn-primary py-2.5 text-xs font-semibold cursor-pointer"
              >
                {isHi ? 'चैलेंज पूरा चिह्नित करें' : 'Complete Daily Challenge'}
              </button>
            )}
          </section>

          <section className="rounded-2xl hb-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-100 flex items-center gap-2">
                <Award className="w-4 h-4 text-teal-400" />
                <span>{isHi ? 'आपके बैज' : 'Wellness Badges'}</span>
              </h2>
              <span className="font-mono tabular-nums text-xs font-semibold text-slate-400">
                {unlockedSet.size}/{BADGE_CATALOG.length}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {BADGE_CATALOG.map((badge) => {
                const isUnlocked = unlockedSet.has(badge.id);
                return (
                  <div
                    key={badge.id}
                    className={`rounded-xl border p-3.5 transition ${
                      isUnlocked
                        ? badge.colorClass
                        : 'bg-[#0f171e] border-[#22303c] text-slate-500 opacity-75'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <BadgeIcon iconKey={badge.iconKey} />
                      <span className="text-xs font-bold">
                        {isHi ? badge.titleHi : badge.titleEn}
                      </span>
                    </div>
                    <p className="text-[11px] leading-snug opacity-90">
                      {isHi ? badge.descHi : badge.descEn}
                    </p>
                    <span className="inline-block mt-2 text-[10px] font-bold tracking-wide">
                      {isUnlocked
                        ? isHi
                          ? 'अनलॉक किया गया'
                          : 'Unlocked'
                        : isHi
                          ? 'लॉक है'
                          : 'Locked'}
                    </span>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
