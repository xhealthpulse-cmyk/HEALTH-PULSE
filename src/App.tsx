import React from 'react';
import {
  AuroraHealthProvider,
  useAuroraHealth,
} from './context/AuroraHealthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuroraBackground } from './components/aurora/AuroraBackground';
import { HomeDashboard } from './components/aurora/HomeDashboard';
import { ActivityScreen } from './components/aurora/ActivityScreen';
import { SleepScreen } from './components/aurora/SleepScreen';
import { HeartScreen } from './components/aurora/HeartScreen';
import { NutritionWaterScreen } from './components/aurora/NutritionWaterScreen';
import { MoodCheckinScreen } from './components/aurora/MoodCheckinScreen';
import { ProfileGoalsScreen } from './components/aurora/ProfileGoalsScreen';
import { GlassBottomNav } from './components/aurora/GlassBottomNav';
import { QuickLogSheet } from './components/aurora/QuickLogSheet';
import { AiDoctorScreen } from './components/aurora/AiDoctorScreen';
import { Body3DView } from './components/Body3DView';
import { OfflineIndicator } from './components/PWAInstallButton';

const AuroraAppShell: React.FC = () => {
  const { activeTab, toastMessage } = useAuroraHealth();

  return (
    <div className="relative min-h-screen overflow-x-hidden">
      <AuroraBackground />

      <main className="relative z-10 min-h-screen">
        {activeTab === 'home' && <HomeDashboard />}
        {activeTab === 'activity' && <ActivityScreen />}
        {activeTab === 'sleep' && <SleepScreen />}
        {activeTab === 'heart' && <HeartScreen />}
        {activeTab === 'nutrition' && <NutritionWaterScreen />}
        {activeTab === 'mood' && <MoodCheckinScreen />}
        {activeTab === 'profile' && <ProfileGoalsScreen />}
        {activeTab === 'body3d' && <Body3DView />}
        {activeTab === 'aidoctor' && <AiDoctorScreen />}
      </main>

      {activeTab !== 'body3d' && activeTab !== 'aidoctor' && <GlassBottomNav />}
      <QuickLogSheet />
      <OfflineIndicator />

      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 glass-card px-4 py-2.5 text-xs font-semibold text-slate-900 dark:text-emerald-300 border border-emerald-400/40 shadow-[0_8px_28px_rgba(34,197,94,0.28)]"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuroraHealthProvider>
        <AuroraAppShell />
      </AuroraHealthProvider>
    </ErrorBoundary>
  );
}
