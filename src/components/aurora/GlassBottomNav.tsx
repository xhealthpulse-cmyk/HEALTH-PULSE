import React from 'react';
import {
  Activity,
  HeartPulse,
  Home,
  Moon,
  Plus,
  Stethoscope,
  User,
} from 'lucide-react';
import { useAuroraHealth } from '../../context/AuroraHealthContext';
import type { AuroraTab } from '../../types/auroraHealth';

interface NavTabItem {
  id: AuroraTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}

const LEFT_TABS: NavTabItem[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'activity', label: 'Activity', icon: Activity },
  { id: 'sleep', label: 'Sleep', icon: Moon },
];

const RIGHT_TABS: NavTabItem[] = [
  { id: 'heart', label: 'Heart', icon: HeartPulse },
  { id: 'aidoctor', label: 'AI Doctor', icon: Stethoscope },
  { id: 'profile', label: 'Profile', icon: User },
];

export const GlassBottomNav: React.FC = () => {
  const { activeTab, setActiveTab, setQuickLogOpen } = useAuroraHealth();

  const renderTab = (item: NavTabItem) => {
    const Icon = item.icon;
    const isActive =
      activeTab === item.id ||
      (item.id === 'home' &&
        (activeTab === 'nutrition' || activeTab === 'mood'));

    return (
      <button
        key={item.id}
        type="button"
        onClick={() => setActiveTab(item.id)}
        aria-current={isActive ? 'page' : undefined}
        className={`relative flex flex-col items-center justify-center min-w-[44px] min-h-[48px] px-1 rounded-2xl transition-all duration-150 cursor-pointer select-none ${
          isActive
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-slate-600 dark:text-slate-300/70 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        {isActive && (
          <span
            aria-hidden="true"
            className="absolute inset-x-1 top-1 bottom-1 rounded-xl bg-emerald-500/15 dark:bg-emerald-500/15 border border-emerald-400/35 shadow-[0_0_16px_rgba(34,197,94,0.34)]"
          />
        )}
        <Icon className="relative z-10 w-[18px] h-[18px]" />
        <span className="relative z-10 text-[9.5px] sm:text-[10px] font-medium tracking-tight mt-0.5 whitespace-nowrap">
          {item.label}
        </span>
      </button>
    );
  };

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-3 left-0 right-0 z-40 px-2.5 pointer-events-none"
    >
      <div className="pointer-events-auto mx-auto max-w-[440px] md:max-w-xl glass-nav rounded-[24px] px-1.5 py-1.5 grid grid-cols-7 items-center gap-0.5">
        {LEFT_TABS.map(renderTab)}

        {/* Central "+" Quick Log Action */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={() => setQuickLogOpen(true)}
            aria-label="Quick Log"
            className="aurora-cta w-12 h-12 rounded-2xl flex items-center justify-center cursor-pointer shadow-[0_0_24px_rgba(34,197,94,0.5)]"
          >
            <Plus className="w-6 h-6 text-black stroke-[2.5]" />
          </button>
        </div>

        {RIGHT_TABS.map(renderTab)}
      </div>
    </nav>
  );
};
