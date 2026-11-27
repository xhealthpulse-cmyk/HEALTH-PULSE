import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  CheckCircle2,
  Droplets,
  Flame,
  MessageCircleHeart,
  Moon,
  Plus,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { useHealthBuddy } from '../context/HealthBuddyContext';
import { getTodaysChallenge } from '../data/indianStudentWellness';
import type { MoodType } from '../types/healthBuddy';

export const DashboardView: React.FC = () => {
  const {
    profile,
    todayLog,
    language,
    setActiveTab,
    updateTodayHabits,
    updateStudyBalance,
    completeDailyChallenge,
  } = useHealthBuddy();

  const isHi = language === 'hindi';
  const challenge = getTodaysChallenge();

  const [sleepHours, setSleepHours] = useState<number>(todayLog.sleepHours);
  const [relaxMinutes, setRelaxMinutes] = useState<number>(
    todayLog.breakMinutes,
  );
  const [mood, setMood] = useState<MoodType>(todayLog.mood);
  const [savingCheckIn, setSavingCheckIn] = useState(false);

  useEffect(() => {
    setSleepHours(todayLog.sleepHours);
    setRelaxMinutes(todayLog.breakMinutes);
    setMood(todayLog.mood);
  }, [todayLog.sleepHours, todayLog.breakMinutes, todayLog.mood]);

  const completedHabitsCount = [
    todayLog.waterGlasses >= 8,
    todayLog.earlySleep,
    todayLog.exerciseDone,
    todayLog.stressFreeBreak,
    todayLog.healthyTiffin,
  ].filter(Boolean).length;

  const sleepScore =
    sleepHours >= 7.5 && sleepHours <= 10
      ? 55
      : sleepHours >= 6.5
        ? 35
        : 15;
  const relaxScore =
    relaxMinutes >= 30 ? 45 : Math.round((relaxMinutes / 30) * 45);
  const wellnessScore = Math.min(100, sleepScore + relaxScore);

  const wellnessStatus =
    wellnessScore >= 80
      ? {
          labelEn: 'Well Rested & Balanced',
          labelHi: 'बढ़िया आराम और संतुलन',
          color: 'text-emerald-300',
        }
      : wellnessScore >= 55
        ? {
            labelEn: 'Good — Add Stretch or Rest',
            labelHi: 'अच्छा है — थोड़ा आराम बढ़ाएं',
            color: 'text-sky-300',
          }
        : {
            labelEn: 'Needs More Sleep & Rest',
            labelHi: 'अच्छी नींद और आराम की ज़रूरत',
            color: 'text-amber-300',
          };

  const handleSaveCheckIn = async () => {
    setSavingCheckIn(true);
    try {
      await updateStudyBalance({
        studyHours: 0,
        sleepHours,
        breakMinutes: relaxMinutes,
        mood,
      });
    } finally {
      setSavingCheckIn(false);
    }
  };

  const moods: Array<{
    id: MoodType;
    labelEn: string;
    labelHi: string;
  }> = [
    { id: 'energized', labelEn: 'Energized', labelHi: 'ऊर्जावान' },
    { id: 'calm', labelEn: 'Calm', labelHi: 'शांत' },
    { id: 'tired', labelEn: 'Tired', labelHi: 'थका हुआ' },
    { id: 'stressed', labelEn: 'Stressed', labelHi: 'तनाव में' },
  ];

  const ringRadius = 19;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - wellnessScore / 100);

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-6">
      {/* Calm Clinical Overview Header (unboxed hairline-divided metrics) */}
      <section className="relative overflow-hidden rounded-2xl hb-card p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-teal-500/10 blur-3xl"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold tracking-wide uppercase text-teal-400">
              {isHi ? 'दैनिक सेहत अवलोकन' : 'Daily Wellness Overview'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
              {isHi
                ? `नमस्ते ${profile?.name || 'दोस्त'}`
                : `Namaste, ${profile?.name || 'Friend'}`}
            </h1>
            <p className="text-sm text-slate-300 max-w-xl leading-relaxed">
              {isHi
                ? `आज पानी पीने, ${profile?.favouriteSport || 'खेल'} खेलने और ${profile?.favouriteFruit || 'ताज़ा फल'} खाने का बेहतरीन दिन है।`
                : `Stay hydrated, enjoy ${profile?.favouriteFruit || 'fresh fruit'}, and keep active with ${profile?.favouriteSport || 'movement'} today.`}
            </p>
          </div>

          <div className="grid grid-cols-3 divide-x divide-[#1b2b39] rounded-xl bg-[#070d13]/85 border border-[#1a2937] shrink-0">
            <div className="px-5 py-3.5 text-center">
              <div className="flex items-center justify-center gap-1.5 text-amber-400 text-xs font-medium">
                <Flame className="w-3.5 h-3.5" />
                <span>{isHi ? 'स्ट्रीक' : 'Streak'}</span>
              </div>
              <p className="font-mono tabular-nums text-xl font-bold text-white mt-1">
                {profile?.currentStreak || 0}d
              </p>
            </div>
            <div className="px-5 py-3.5 text-center">
              <div className="flex items-center justify-center gap-1.5 text-teal-400 text-xs font-medium">
                <Trophy className="w-3.5 h-3.5" />
                <span>{isHi ? 'पॉइंट्स' : 'Points'}</span>
              </div>
              <p className="font-mono tabular-nums text-xl font-bold text-white mt-1">
                {profile?.totalPoints || 0}
              </p>
            </div>
            <div className="px-5 py-3.5 text-center">
              <div className="flex items-center justify-center gap-1.5 text-sky-400 text-xs font-medium">
                <Award className="w-3.5 h-3.5" />
                <span>{isHi ? 'बैज' : 'Badges'}</span>
              </div>
              <p className="font-mono tabular-nums text-xl font-bold text-white mt-1">
                {profile?.badges?.length || 0}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Daily Sleep & Relaxation Check-in */}
        <section className="lg:col-span-7 rounded-2xl hb-card p-6 flex flex-col justify-between gap-5">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#192836]">
              <div>
                <h2 className="text-lg font-bold text-slate-100">
                  {isHi
                    ? 'नींद और विश्राम चेक-इन'
                    : 'Daily Sleep & Wellness Check-in'}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {isHi
                    ? 'अपनी नींद, हल्की कसरत/आराम और मूड को ट्रैक करें'
                    : 'Track your restful sleep, movement/relaxation time, and daily mood'}
                </p>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className={`text-xs font-semibold ${wellnessStatus.color}`}>
                    {isHi ? wellnessStatus.labelHi : wellnessStatus.labelEn}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {isHi ? 'संतुलन स्कोर' : 'Balance Score'}
                  </p>
                </div>
                <div className="relative w-12 h-12 shrink-0 flex items-center justify-center">
                  <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                    <circle
                      cx="24"
                      cy="24"
                      r={ringRadius}
                      fill="none"
                      stroke="#172430"
                      strokeWidth="4"
                    />
                    <circle
                      cx="24"
                      cy="24"
                      r={ringRadius}
                      fill="none"
                      stroke="#14b8a6"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className="transition-all duration-500"
                    />
                  </svg>
                  <span className="absolute font-mono tabular-nums text-[11px] font-bold text-slate-100">
                    {wellnessScore}%
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-5">
              {/* Sleep Hours */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-2">
                  <span className="inline-flex items-center gap-1.5">
                    <Moon className="w-3.5 h-3.5 text-indigo-400" />
                    {isHi ? 'नींद के घंटे' : 'Sleep Hours'}
                  </span>
                  <span className="font-mono tabular-nums text-teal-400">
                    {sleepHours} hrs
                  </span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={12}
                  step={0.5}
                  value={sleepHours}
                  onChange={(e) => setSleepHours(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>

              {/* Relaxation & Movement Minutes */}
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-2">
                  <span>
                    {isHi
                      ? 'विश्राम, टहलना या स्ट्रेच (मिनट)'
                      : 'Relaxation, Walk & Stretch (mins)'}
                  </span>
                  <span className="font-mono tabular-nums text-sky-400">
                    {relaxMinutes} min
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={180}
                  step={10}
                  value={relaxMinutes}
                  onChange={(e) => setRelaxMinutes(Number(e.target.value))}
                  className="w-full cursor-pointer"
                />
              </div>

              {/* Mood Selector */}
              <div>
                <span className="block text-xs font-semibold text-slate-300 mb-2">
                  {isHi ? 'आज आप कैसा महसूस कर रहे हैं?' : 'How do you feel today?'}
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {moods.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setMood(m.id)}
                      className={`rounded-xl py-2 px-3 text-xs font-semibold border transition cursor-pointer ${
                        mood === m.id
                          ? 'bg-teal-600 text-white border-teal-500'
                          : 'bg-[#0b1218] text-slate-300 border-[#20303d] hover:border-teal-500/60'
                      }`}
                    >
                      {isHi ? m.labelHi : m.labelEn}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-[#1b2935]">
            <button
              type="button"
              onClick={() => setActiveTab('chat')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300 cursor-pointer"
            >
              <MessageCircleHeart className="w-4 h-4" />
              <span>{isHi ? 'AI डॉक्टर से पूछें →' : 'Ask AI Doctor →'}</span>
            </button>

            <button
              type="button"
              disabled={savingCheckIn}
              onClick={() => void handleSaveCheckIn()}
              className="rounded-xl hb-btn-primary px-4 py-2 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              {savingCheckIn
                ? isHi
                  ? 'सेव हो रहा है...'
                  : 'Saving...'
                : isHi
                  ? 'चेक-इन सेव करें'
                  : 'Save Check-in'}
            </button>
          </div>
        </section>

        {/* Right Column: Daily Challenge + Quick Hydration & Shortcuts */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Daily Challenge Card */}
          <section className="rounded-2xl hb-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="inline-flex items-center gap-2 text-teal-400 font-bold text-sm">
                <Sparkles className="w-4 h-4" />
                <span>{isHi ? 'आज का चैलेंज' : "Today's Challenge"}</span>
              </div>
              <span className="font-mono tabular-nums text-xs font-bold text-amber-300">
                +{challenge.points} {isHi ? 'पॉइंट्स' : 'pts'}
              </span>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-100">
                {isHi ? challenge.titleHi : challenge.titleEn}
              </h3>
              <p className="text-sm text-slate-400 mt-1 leading-relaxed">
                {isHi ? challenge.descHi : challenge.descEn}
              </p>
            </div>

            {todayLog.dailyChallengeDone ? (
              <div className="inline-flex items-center gap-2 rounded-xl bg-emerald-500/12 border border-emerald-500/35 px-3.5 py-2 text-xs font-semibold text-emerald-300 w-full justify-center">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>
                  {isHi
                    ? 'आज का चैलेंज पूरा हो गया!'
                    : 'Challenge Completed Today!'}
                </span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => void completeDailyChallenge()}
                className="w-full rounded-xl hb-btn-primary py-2.5 px-4 text-xs sm:text-sm cursor-pointer"
              >
                {isHi
                  ? `चैलेंज पूरा करें (+${challenge.points} पॉइंट्स)`
                  : `Mark Challenge Complete (+${challenge.points} pts)`}
              </button>
            )}
          </section>

          {/* Quick Hydration & Daily Habits Summary */}
          <section className="rounded-2xl hb-card p-6 space-y-4 flex-1 flex flex-col justify-between">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-sky-500/12 border border-sky-500/25 text-sky-400 flex items-center justify-center">
                    <Droplets className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-100">
                      {isHi ? 'आज का पानी' : 'Water Tracker'}
                    </h3>
                    <p className="text-xs text-slate-400">
                      <span className="font-mono tabular-nums font-semibold text-sky-300">
                        {todayLog.waterGlasses}
                      </span>{' '}
                      / 8 {isHi ? 'गिलास' : 'glasses'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    void updateTodayHabits({
                      waterGlasses: Math.min(20, todayLog.waterGlasses + 1),
                    })
                  }
                  className="inline-flex items-center gap-1 rounded-xl hb-btn-blue px-3 py-2 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{isHi ? '+1 गिलास' : '+1 Glass'}</span>
                </button>
              </div>

              <div className="w-full h-2.5 rounded-full bg-[#0b1218] overflow-hidden border border-[#1e2d3a]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-sky-500 to-teal-400 transition-all duration-300"
                  style={{
                    width: `${Math.min(100, Math.round((todayLog.waterGlasses / 8) * 100))}%`,
                  }}
                />
              </div>
            </div>

            <div className="pt-3 border-t border-[#1b2935] grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('habits')}
                className="rounded-xl hb-btn-secondary py-2.5 px-3 text-xs font-semibold text-left cursor-pointer"
              >
                <span className="block text-teal-300 font-mono tabular-nums">
                  {completedHabitsCount}/5 {isHi ? 'आदतें पूरी' : 'Habits Done'}
                </span>
                <span className="text-[11px] text-slate-400">
                  {isHi ? 'आदतें देखें →' : 'Habit Tracker →'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('report')}
                className="rounded-xl hb-btn-secondary py-2.5 px-3 text-xs font-semibold text-left cursor-pointer"
              >
                <span className="inline-flex items-center gap-1 text-sky-300">
                  <BarChart3 className="w-3.5 h-3.5" />
                  {isHi ? 'साप्ताहिक रिपोर्ट' : 'Weekly Summary'}
                </span>
                <span className="block text-[11px] text-slate-400">
                  {isHi ? 'रिपोर्ट देखें →' : 'View Report →'}
                </span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
