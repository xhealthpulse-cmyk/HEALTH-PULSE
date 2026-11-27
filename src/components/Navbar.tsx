import React from 'react';
import {
  Activity,
  Award,
  BarChart3,
  HeartPulse,
  Home,
  MessageCircleHeart,
  UserCircle2,
  Wind,
} from 'lucide-react';
import { useHealthBuddy } from '../context/HealthBuddyContext';
import { PWAInstallButton } from './PWAInstallButton';
import type { ActiveTab } from '../types/healthBuddy';

export const Navbar: React.FC = () => {
  const { activeTab, setActiveTab, language, toggleLanguage, profile } =
    useHealthBuddy();
  const isHi = language === 'hindi';

  const navItems: Array<{
    id: ActiveTab;
    labelEn: string;
    labelHi: string;
    shortEn: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'dashboard', labelEn: 'Home', labelHi: 'होम', shortEn: 'Home', icon: Home },
    {
      id: 'body3d',
      labelEn: '3D AI Body',
      labelHi: '3D शरीर',
      shortEn: '3D Body',
      icon: Activity,
    },
    {
      id: 'breathing',
      labelEn: 'Breathing',
      labelHi: 'सांस',
      shortEn: 'Breathe',
      icon: Wind,
    },
    {
      id: 'chat',
      labelEn: 'AI Doctor',
      labelHi: 'AI डॉक्टर',
      shortEn: 'Doctor',
      icon: MessageCircleHeart,
    },
    {
      id: 'habits',
      labelEn: 'Habits',
      labelHi: 'आदतें',
      shortEn: 'Habits',
      icon: Award,
    },
    {
      id: 'report',
      labelEn: 'Weekly Report',
      labelHi: 'साप्ताहिक',
      shortEn: 'Weekly',
      icon: BarChart3,
    },
  ];

  const activeNavLabel = (() => {
    if (activeTab === 'profile') return isHi ? 'मेरी प्रोफ़ाइल' : 'Profile';
    const match = navItems.find((item) => item.id === activeTab);
    if (!match) return isHi ? 'होम' : 'Home';
    return isHi ? match.labelHi : match.labelEn;
  })();

  const userInitial = (profile?.name || 'H').trim().charAt(0).toUpperCase();

  return (
    <>
      {/* Desktop Left-Wall Sidebar Rail */}
      <aside
        aria-label="Primary sidebar navigation"
        className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:z-40 lg:w-64 lg:flex-col lg:justify-between border-r border-[#172532] bg-[#091017]/95 backdrop-blur-xl"
      >
        <div className="p-4 space-y-6">
          {/* Brand Lockup */}
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="w-full flex items-center gap-3 px-2 py-1.5 text-left cursor-pointer rounded-xl hover:bg-[#101c26] transition"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-emerald-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-teal-950/60">
              <HeartPulse className="w-4.5 h-4.5" />
            </div>
            <span className="font-display font-bold text-base tracking-tight text-slate-100 whitespace-nowrap">
              Health Pulse
            </span>
          </button>

          {/* Left Wall Navigation Options */}
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-gradient-to-r from-teal-500/18 via-teal-500/8 to-transparent text-teal-200 border border-[#254d58]'
                      : 'text-slate-400 hover:bg-[#101a24] hover:text-slate-100 border border-transparent'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-teal-400' : 'text-slate-400'
                    }`}
                  />
                  <span className="truncate">
                    {isHi ? item.labelHi : item.labelEn}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Left-Wall Utilities: Language, Install, Profile */}
        <div className="p-4 border-t border-[#1b2935] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div
              className="inline-flex rounded-lg bg-[#121c24] p-0.5 border border-[#223240]"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => void toggleLanguage('english')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  language === 'english'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => void toggleLanguage('hindi')}
                className={`rounded-md px-2.5 py-1 text-[11px] font-bold transition cursor-pointer ${
                  language === 'hindi'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                हिन्दी
              </button>
            </div>

            <PWAInstallButton compact />
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className={`w-full flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-left border transition cursor-pointer ${
              activeTab === 'profile'
                ? 'bg-[#13252d] border-[#244954] text-teal-200'
                : 'bg-[#101921] border-[#1e2d3a] text-slate-200 hover:border-[#2e4659]'
            }`}
          >
            <div className="w-8 h-8 rounded-lg bg-[#182834] border border-[#283d4e] text-teal-300 font-display font-bold text-xs flex items-center justify-center shrink-0">
              {userInitial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-100 truncate">
                {profile?.name || (isHi ? 'प्रोफ़ाइल' : 'Profile')}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                {isHi ? 'अकाउंट सेटिंग्स' : 'Account & preferences'}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Desktop Slim Contextual Top Header */}
      <div className="hidden lg:flex lg:pl-64 sticky top-0 z-30 border-b border-[#172532] bg-[#060b10]/85 backdrop-blur-xl">
        <div className="w-full max-w-7xl mx-auto px-8 h-14 flex items-center justify-between gap-6">
          <div className="flex items-center gap-2 text-xs text-slate-400 whitespace-nowrap">
            <span>Health Pulse</span>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-slate-200">{activeNavLabel}</span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeTab !== 'chat' && (
              <button
                type="button"
                onClick={() => setActiveTab('chat')}
                className="inline-flex items-center gap-1.5 rounded-lg hb-btn-primary px-3.5 py-1.5 text-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <MessageCircleHeart className="w-3.5 h-3.5" />
                <span>{isHi ? 'AI डॉक्टर से पूछें' : 'Ask AI Doctor'}</span>
              </button>
            )}
            {activeTab === 'chat' && (
              <button
                type="button"
                onClick={() => setActiveTab('body3d')}
                className="inline-flex items-center gap-1.5 rounded-lg hb-btn-secondary px-3.5 py-1.5 text-xs cursor-pointer whitespace-nowrap shrink-0"
              >
                <Activity className="w-3.5 h-3.5 text-teal-400" />
                <span>{isHi ? '3D शरीर खोलें' : 'Open 3D Body'}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Mobile / Tablet Compact Top Bar */}
      <header className="lg:hidden sticky top-0 z-40 border-b border-[#1b2935] bg-[#0c141b]/95 backdrop-blur-md">
        <div className="px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className="flex items-center gap-2.5 text-left cursor-pointer shrink-0 whitespace-nowrap"
          >
            <div className="w-8 h-8 rounded-lg bg-teal-600 text-white flex items-center justify-center">
              <HeartPulse className="w-4 h-4" />
            </div>
            <span className="font-display font-bold text-base text-slate-100 leading-none">
              Health Pulse
            </span>
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="inline-flex rounded-lg bg-[#141f27] p-0.5 border border-[#253644]"
              role="group"
              aria-label="Language switch"
            >
              <button
                type="button"
                onClick={() => void toggleLanguage('english')}
                className={`rounded-md px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                  language === 'english'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => void toggleLanguage('hindi')}
                className={`rounded-md px-2 py-1 text-[11px] font-bold transition cursor-pointer ${
                  language === 'hindi'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                हिन्दी
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('profile')}
              aria-label={isHi ? 'प्रोफ़ाइल' : 'Profile'}
              className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold border transition cursor-pointer whitespace-nowrap shrink-0 ${
                activeTab === 'profile'
                  ? 'bg-teal-500/15 border-teal-500/40 text-teal-300'
                  : 'bg-[#17232c] border-[#2a3b49] text-slate-200 hover:border-teal-500'
              }`}
            >
              <UserCircle2 className="w-4 h-4" />
            </button>

            <PWAInstallButton compact />
          </div>
        </div>
      </header>

      {/* Mobile / Tablet Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#1b2935] bg-[#0c141b]/95 backdrop-blur-md px-1 py-1.5"
      >
        <div className="grid grid-cols-6 gap-0.5 max-w-2xl mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex flex-col items-center justify-center rounded-lg py-1.5 px-0.5 text-[10px] font-semibold transition cursor-pointer ${
                  isActive
                    ? 'text-teal-300 bg-teal-500/15'
                    : 'text-slate-400 hover:text-slate-100'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span className="truncate max-w-full">
                  {isHi ? item.labelHi : item.shortEn}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};
