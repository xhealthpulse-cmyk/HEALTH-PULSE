import React from 'react';
import {
  Activity,
  Award,
  Droplets,
  Flame,
  Moon,
  Trophy,
} from 'lucide-react';
import { useHealthBuddy } from '../context/HealthBuddyContext';
import { getPastDateKeys } from '../data/indianStudentWellness';

export const WeeklyReportView: React.FC = () => {
  const { profile, habitLogs, language } = useHealthBuddy();
  const isHi = language === 'hindi';

  const past7Keys = getPastDateKeys(7);
  const logMap = new Map(habitLogs.map((l) => [l.date, l]));

  const days = past7Keys.map((dateKey) => {
    const log = logMap.get(dateKey);
    const label = new Date(`${dateKey}T00:00:00`).toLocaleDateString('en-IN', {
      weekday: 'short',
    });
    return {
      dateKey,
      label,
      water: log?.waterGlasses || 0,
      sleep: log?.sleepHours || 0,
      relax: log?.breakMinutes || 0,
      points: log?.pointsEarned || 0,
      logged: Boolean(log),
    };
  });

  const loggedDays = days.filter((d) => d.logged);
  const weeklyPoints = days.reduce((sum, d) => sum + d.points, 0);
  const avgWater =
    loggedDays.length > 0
      ? (
          loggedDays.reduce((sum, d) => sum + d.water, 0) / loggedDays.length
        ).toFixed(1)
      : '0.0';
  const avgSleep =
    loggedDays.length > 0
      ? (
          loggedDays.reduce((sum, d) => sum + d.sleep, 0) / loggedDays.length
        ).toFixed(1)
      : '0.0';
  const avgRelax =
    loggedDays.length > 0
      ? Math.round(
          loggedDays.reduce((sum, d) => sum + d.relax, 0) / loggedDays.length,
        )
      : 0;

  const weeklyScore = Math.min(
    100,
    Math.round(
      (loggedDays.length / 7) * 40 +
        (Number(avgWater) >= 7 ? 20 : (Number(avgWater) / 8) * 20) +
        (Number(avgSleep) >= 7.5 ? 25 : (Number(avgSleep) / 8) * 25) +
        Math.min(15, (profile?.currentStreak || 0) * 3),
    ),
  );

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-6">
      {/* Summary Banner */}
      <section className="rounded-2xl bg-[#101c24] border border-[#223442] text-slate-100 p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-teal-400">
              {isHi ? 'साप्ताहिक स्वास्थ्य रिपोर्ट' : 'Weekly Health Report'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
              {isHi
                ? `${profile?.name || 'आपकी'} 7-दिन की सेहत रिपोर्ट`
                : `${profile?.name || 'Your'}'s 7-Day Wellness Summary`}
            </h1>
            <p className="text-sm text-slate-300 max-w-xl">
              {loggedDays.length === 0
                ? isHi
                  ? 'इस सप्ताह की रिपोर्ट देखने के लिए आज की आदतें और नींद चेक-इन सेव करें।'
                  : 'Log your water, habits, and sleep today to watch your 7-day wellness summary grow.'
                : isHi
                  ? `शाबाश! आपने इस सप्ताह ${loggedDays.length} दिन लॉग किए और ${weeklyPoints} पॉइंट्स कमाए।`
                  : `Consistent effort — you logged ${loggedDays.length} active days and earned ${weeklyPoints} wellness points this week.`}
            </p>
          </div>

          <div className="rounded-2xl bg-[#16232d] border border-[#243645] px-6 py-4 text-center shrink-0">
            <p className="text-xs font-semibold text-teal-300">
              {isHi ? 'वीकली वेलनेस स्कोर' : 'Weekly Score'}
            </p>
            <p className="font-mono tabular-nums text-4xl font-extrabold text-white mt-0.5">
              {weeklyScore}%
            </p>
          </div>
        </div>
      </section>

      {/* 4 Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl hb-card p-4">
          <div className="flex items-center gap-2 text-sky-400 text-xs font-bold">
            <Droplets className="w-4 h-4" />
            <span>{isHi ? 'औसत पानी / दिन' : 'Avg Water / Day'}</span>
          </div>
          <p className="font-mono tabular-nums text-2xl font-extrabold text-slate-100 mt-1">
            {avgWater}{' '}
            <span className="text-xs font-sans font-semibold text-slate-400">
              glasses
            </span>
          </p>
        </div>

        <div className="rounded-2xl hb-card p-4">
          <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold">
            <Moon className="w-4 h-4" />
            <span>{isHi ? 'औसत नींद / रात' : 'Avg Sleep / Night'}</span>
          </div>
          <p className="font-mono tabular-nums text-2xl font-extrabold text-slate-100 mt-1">
            {avgSleep}{' '}
            <span className="text-xs font-sans font-semibold text-slate-400">
              hrs
            </span>
          </p>
        </div>

        <div className="rounded-2xl hb-card p-4">
          <div className="flex items-center gap-2 text-teal-400 text-xs font-bold">
            <Activity className="w-4 h-4" />
            <span>{isHi ? 'औसत विश्राम / दिन' : 'Avg Relaxation / Day'}</span>
          </div>
          <p className="font-mono tabular-nums text-2xl font-extrabold text-slate-100 mt-1">
            {avgRelax}{' '}
            <span className="text-xs font-sans font-semibold text-slate-400">
              mins
            </span>
          </p>
        </div>

        <div className="rounded-2xl hb-card p-4">
          <div className="flex items-center gap-2 text-amber-400 text-xs font-bold">
            <Trophy className="w-4 h-4" />
            <span>{isHi ? 'साप्ताहिक पॉइंट्स' : 'Points This Week'}</span>
          </div>
          <p className="font-mono tabular-nums text-2xl font-extrabold text-slate-100 mt-1">
            {weeklyPoints}
          </p>
        </div>
      </div>

      {/* 7-Day Visual Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Hydration Bars */}
        <section className="rounded-2xl hb-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-100">
              {isHi ? 'दैनिक पानी (7 दिन)' : '7-Day Hydration Progress'}
            </h2>
            <span className="text-xs font-semibold text-sky-400">
              {isHi ? 'लक्ष्य: 8 गिलास' : 'Goal: 8 glasses'}
            </span>
          </div>

          <div className="grid grid-cols-7 gap-2 items-end h-44 pt-4">
            {days.map((day) => {
              const heightPct = Math.min(100, Math.round((day.water / 10) * 100));
              return (
                <div
                  key={day.dateKey}
                  className="flex flex-col items-center justify-end h-full gap-1.5"
                >
                  <span className="font-mono tabular-nums text-[11px] font-bold text-sky-300">
                    {day.water}
                  </span>
                  <div className="w-full max-w-[34px] flex-1 rounded-xl bg-[#0d151b] border border-[#22303c] flex items-end overflow-hidden p-0.5">
                    <div
                      className="w-full rounded-lg bg-gradient-to-t from-sky-500 to-teal-400 transition-all duration-300"
                      style={{
                        height: `${Math.max(day.water > 0 ? 12 : 4, heightPct)}%`,
                      }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Sleep & Relaxation Balance Bars */}
        <section className="rounded-2xl hb-card p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-100">
              {isHi ? 'नींद और विश्राम संतुलन' : 'Sleep & Relaxation Balance'}
            </h2>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1 text-indigo-300">
                <span className="w-2.5 h-2.5 rounded-xs bg-indigo-400 inline-block" />
                {isHi ? 'नींद (घंटे)' : 'Sleep (hrs)'}
              </span>
              <span className="inline-flex items-center gap-1 text-teal-300">
                <span className="w-2.5 h-2.5 rounded-xs bg-teal-400 inline-block" />
                {isHi ? 'विश्राम (मिनट)' : 'Relax (mins)'}
              </span>
            </div>
          </div>

          <div className="space-y-3">
            {days.map((day) => (
              <div key={day.dateKey} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold text-slate-400">
                  <span>{day.label}</span>
                  <span className="font-mono tabular-nums text-slate-300">
                    {day.sleep}h sleep · {day.relax}m relax
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="h-2.5 rounded-full bg-[#0d151b] border border-[#22303c] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-indigo-400"
                      style={{
                        width: `${Math.min(100, Math.round((day.sleep / 10) * 100))}%`,
                      }}
                    />
                  </div>
                  <div className="h-2.5 rounded-full bg-[#0d151b] border border-[#22303c] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-teal-400"
                      style={{
                        width: `${Math.min(100, Math.round((day.relax / 90) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Encouraging Personal Footer Card */}
      <section className="rounded-2xl hb-card-soft p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-100">
              {isHi ? 'अगले सप्ताह का स्मार्ट सुझाव' : 'Personal Tip for Next Week'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 mt-0.5 leading-relaxed">
              {isHi
                ? `रोज़ ${profile?.favouriteFruit || 'ताज़ा फल'} खाएं, ${profile?.favouriteSport || 'खेल'} के लिए 30 मिनट निकालें और रोज़ 8 घंटे की अच्छी नींद बनाए रखें!`
                : `Keep enjoying fresh ${profile?.favouriteFruit || 'fruit'} every day, make time for ${profile?.favouriteSport || 'outdoor play'}, and protect your 8-hour sleep routine!`}
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl bg-[#101c24] border border-[#243746] px-3.5 py-2 text-xs font-bold text-teal-300 shrink-0 font-mono tabular-nums">
          <Flame className="w-4 h-4 text-orange-400" />
          <span>
            {profile?.currentStreak || 0}{' '}
            {isHi ? 'दिन की स्ट्रीक' : 'Day Streak'}
          </span>
        </div>
      </section>
    </div>
  );
};
