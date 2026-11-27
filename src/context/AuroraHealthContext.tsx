import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import type {
  AiDoctorImagePayload,
  AiDoctorMessage,
  AuroraGoals,
  AuroraHealthState,
  AuroraTab,
  MealEntry,
  MoodCheckinEntry,
  MoodId,
  UnitSystem,
  WorkoutEntry,
} from '../types/auroraHealth';

const STORAGE_KEY = 'hp_glass_aurora_state_zero_v2';
const AI_CHAT_STORAGE_KEY = 'hp_glass_aurora_ai_doctor_v1';

function loadInitialAiMessages(): AiDoctorMessage[] {
  try {
    const raw = localStorage.getItem(AI_CHAT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as AiDoctorMessage[]) : [];
  } catch {
    return [];
  }
}

export const MOOD_META: Record<
  MoodId,
  { emoji: string; label: string; score: number; accent: string }
> = {
  energized: { emoji: '⚡', label: 'Energized', score: 100, accent: '#4ADE80' },
  calm: { emoji: '😌', label: 'Calm', score: 92, accent: '#22C55E' },
  focused: { emoji: '🎯', label: 'Focused', score: 94, accent: '#10B981' },
  tired: { emoji: '😴', label: 'Tired', score: 68, accent: '#86EFAC' },
  stressed: { emoji: '😮‍💨', label: 'Stressed', score: 56, accent: '#16A34A' },
};

export function createSampleAuroraState(): AuroraHealthState {
  return {
    userName: 'Aarav',
    darkTheme: true,
    units: 'metric',
    notifications: true,
    goals: {
      stepsGoal: 10000,
      waterGoalMl: 2500,
      sleepGoalHours: 8,
      caloriesGoal: 2200,
      activeMinutesGoal: 45,
    },
    todaySteps: 0,
    waterMl: 0,
    sleepHours: 0,
    sleepBedtime: '00:00',
    sleepWakeTime: '00:00',
    sleepEfficiency: 0,
    sleepDeepMin: 0,
    sleepLightMin: 0,
    sleepRemMin: 0,
    currentMood: 'calm',
    workouts: [],
    meals: [],
    moodEntries: [],
    weeklyActivity: [
      { day: 'Mon', steps: 0, activeMinutes: 0, calories: 0 },
      { day: 'Tue', steps: 0, activeMinutes: 0, calories: 0 },
      { day: 'Wed', steps: 0, activeMinutes: 0, calories: 0 },
      { day: 'Thu', steps: 0, activeMinutes: 0, calories: 0 },
      { day: 'Fri', steps: 0, activeMinutes: 0, calories: 0 },
      { day: 'Sat', steps: 0, activeMinutes: 0, calories: 0 },
      { day: 'Sun', steps: 0, activeMinutes: 0, calories: 0 },
    ],
    sleepTrend: [
      { day: 'Mon', hours: 0, score: 0, deepMin: 0, lightMin: 0, remMin: 0 },
      { day: 'Tue', hours: 0, score: 0, deepMin: 0, lightMin: 0, remMin: 0 },
      { day: 'Wed', hours: 0, score: 0, deepMin: 0, lightMin: 0, remMin: 0 },
      { day: 'Thu', hours: 0, score: 0, deepMin: 0, lightMin: 0, remMin: 0 },
      { day: 'Fri', hours: 0, score: 0, deepMin: 0, lightMin: 0, remMin: 0 },
      { day: 'Sat', hours: 0, score: 0, deepMin: 0, lightMin: 0, remMin: 0 },
      { day: 'Sun', hours: 0, score: 0, deepMin: 0, lightMin: 0, remMin: 0 },
    ],
    sleepStages: [
      { time: '11 PM', stageLabel: 'Awake', depthLevel: 0 },
      { time: '12 AM', stageLabel: 'Light', depthLevel: 0 },
      { time: '1 AM', stageLabel: 'Deep', depthLevel: 0 },
      { time: '2 AM', stageLabel: 'Deep', depthLevel: 0 },
      { time: '3 AM', stageLabel: 'REM', depthLevel: 0 },
      { time: '4 AM', stageLabel: 'Light', depthLevel: 0 },
      { time: '5 AM', stageLabel: 'Deep', depthLevel: 0 },
      { time: '6 AM', stageLabel: 'REM', depthLevel: 0 },
      { time: '6:50 AM', stageLabel: 'Awake', depthLevel: 0 },
    ],
    heartSeries: [
      { time: '6 AM', bpm: 0, zone: 'Rest' },
      { time: '7 AM', bpm: 0, zone: 'Rest' },
      { time: '8 AM', bpm: 0, zone: 'Rest' },
      { time: '10 AM', bpm: 0, zone: 'Rest' },
      { time: '12 PM', bpm: 0, zone: 'Rest' },
      { time: '2 PM', bpm: 0, zone: 'Rest' },
      { time: '4 PM', bpm: 0, zone: 'Rest' },
      { time: '6 PM', bpm: 0, zone: 'Rest' },
      { time: '8 PM', bpm: 0, zone: 'Rest' },
    ],
  };
}

function loadInitialState(): AuroraHealthState {
  const fallback = createSampleAuroraState();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AuroraHealthState>;
    return {
      ...fallback,
      ...parsed,
      goals: {
        ...fallback.goals,
        ...(parsed.goals || {}),
      },
      workouts: Array.isArray(parsed.workouts) ? parsed.workouts : fallback.workouts,
      meals: Array.isArray(parsed.meals) ? parsed.meals : fallback.meals,
      moodEntries: Array.isArray(parsed.moodEntries)
        ? parsed.moodEntries
        : fallback.moodEntries,
      weeklyActivity: Array.isArray(parsed.weeklyActivity)
        ? parsed.weeklyActivity
        : fallback.weeklyActivity,
      sleepTrend: Array.isArray(parsed.sleepTrend)
        ? parsed.sleepTrend
        : fallback.sleepTrend,
      sleepStages: Array.isArray(parsed.sleepStages)
        ? parsed.sleepStages
        : fallback.sleepStages,
      heartSeries: Array.isArray(parsed.heartSeries)
        ? parsed.heartSeries
        : fallback.heartSeries,
    };
  } catch {
    return fallback;
  }
}

export function computeSleepScore(state: AuroraHealthState): number {
  if (state.sleepHours <= 0) return 0;
  const durationRatio = Math.min(1, state.sleepHours / Math.max(4, state.goals.sleepGoalHours));
  const deepRatio = Math.min(1, state.sleepDeepMin / 110);
  const remRatio = Math.min(1, state.sleepRemMin / 110);
  const score =
    durationRatio * 55 +
    deepRatio * 20 +
    remRatio * 15 +
    (state.sleepEfficiency / 100) * 10;
  return Math.round(Math.max(0, Math.min(100, score)));
}

export function computeHealthScore(state: AuroraHealthState): number {
  const totalActiveMin = state.workouts.reduce((sum, w) => sum + w.durationMin, 0);
  const totalCalories = state.meals.reduce((sum, m) => sum + m.calories, 0);

  if (
    state.todaySteps === 0 &&
    state.waterMl === 0 &&
    state.sleepHours === 0 &&
    totalActiveMin === 0 &&
    totalCalories === 0 &&
    state.moodEntries.length === 0
  ) {
    return 0;
  }

  const stepsRatio = Math.min(1, state.todaySteps / Math.max(1000, state.goals.stepsGoal));
  const waterRatio = Math.min(1, state.waterMl / Math.max(500, state.goals.waterGoalMl));
  const sleepRatio = Math.min(1, state.sleepHours / Math.max(4, state.goals.sleepGoalHours));

  const activeRatio = Math.min(
    1,
    totalActiveMin / Math.max(10, state.goals.activeMinutesGoal),
  );

  const calDiffRatio =
    Math.abs(totalCalories - state.goals.caloriesGoal) /
    Math.max(800, state.goals.caloriesGoal);
  const nutritionRatio =
    totalCalories <= 0 ? 0 : Math.max(0.35, 1 - calDiffRatio * 0.75);

  const moodScore =
    state.moodEntries.length === 0
      ? 0
      : (MOOD_META[state.currentMood]?.score || 80) / 100;

  const weighted =
    stepsRatio * 26 +
    sleepRatio * 24 +
    waterRatio * 20 +
    activeRatio * 12 +
    nutritionRatio * 8 +
    moodScore * 10;

  return Math.round(Math.max(0, Math.min(100, weighted)));
}

function nowTimeLabel(): string {
  return new Date().toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

interface AuroraHealthContextValue {
  state: AuroraHealthState;
  activeTab: AuroraTab;
  setActiveTab: (tab: AuroraTab) => void;
  quickLogOpen: boolean;
  setQuickLogOpen: (open: boolean) => void;
  healthScore: number;
  sleepScore: number;
  totalCaloriesConsumed: number;
  totalActiveMinutes: number;
  totalWorkoutCalories: number;
  liveBpm: number;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  addWater: (deltaMl: number) => void;
  addWorkout: (input: Omit<WorkoutEntry, 'id' | 'timeLabel'>) => void;
  deleteWorkout: (id: string) => void;
  addMeal: (input: Omit<MealEntry, 'id' | 'timeLabel'>) => void;
  deleteMeal: (id: string) => void;
  logMood: (mood: MoodId, note: string) => void;
  updateSleep: (hours: number, deepMin: number, lightMin: number, remMin: number) => void;
  updateProfileSettings: (updates: {
    userName?: string;
    darkTheme?: boolean;
    units?: UnitSystem;
    notifications?: boolean;
    goals?: Partial<AuroraGoals>;
  }) => void;
  resetSampleData: () => void;
  // AI Doctor — low-credit single-call streaming, never auto-triggered
  aiMessages: AiDoctorMessage[];
  aiLoading: boolean;
  aiStreamingReply: string;
  aiImageAnalyzing: boolean;
  aiLocalImageMap: Record<string, string>;
  sendAiDoctorMessage: (text: string, image?: AiDoctorImagePayload) => Promise<void>;
  askAiDoctorTopic: (topicPrompt: string) => void;
  clearAiDoctorChat: () => void;
  // Optional Firebase cloud sync
  user: User | null;
  cloudSyncing: boolean;
  signInWithGoogleSync: () => Promise<void>;
  signOutCloudSync: () => Promise<void>;
}

const AuroraHealthContext = createContext<AuroraHealthContextValue | undefined>(
  undefined,
);

export const AuroraHealthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<AuroraHealthState>(() => loadInitialState());
  const [activeTab, setActiveTab] = useState<AuroraTab>('home');
  const [quickLogOpen, setQuickLogOpen] = useState(false);
  const [liveBpm] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [cloudSyncing, setCloudSyncing] = useState(false);

  // AI Doctor state
  const [aiMessages, setAiMessages] = useState<AiDoctorMessage[]>(() =>
    loadInitialAiMessages(),
  );
  const [aiLoading, setAiLoading] = useState(false);
  const [aiStreamingReply, setAiStreamingReply] = useState('');
  const [aiImageAnalyzing, setAiImageAnalyzing] = useState(false);
  const [aiLocalImageMap, setAiLocalImageMap] = useState<Record<string, string>>({});

  const toastTimerRef = useRef<number | null>(null);
  const syncTimerRef = useRef<number | null>(null);
  const skipNextCloudPushRef = useRef(false);
  const aiMessagesRef = useRef<AiDoctorMessage[]>(aiMessages);
  aiMessagesRef.current = aiMessages;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  // Sync dark/light class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.darkTheme) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkTheme]);

  // Persist immediately to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  // Persist AI Doctor chat locally (unlimited history)
  useEffect(() => {
    try {
      localStorage.setItem(AI_CHAT_STORAGE_KEY, JSON.stringify(aiMessages));
    } catch {
      // If browser localStorage 5MB quota is reached after very long chats, keep oldest slice that fits
      try {
        localStorage.setItem(
          AI_CHAT_STORAGE_KEY,
          JSON.stringify(aiMessages.slice(-200)),
        );
      } catch {
        // ignore storage quota errors; full history remains in memory
      }
    }
  }, [aiMessages]);

  // Optional Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
    });
    return () => unsub();
  }, []);

  const ensureParentUserDoc = useCallback(async (firebaseUser: User) => {
    const userRef = doc(db, 'users', firebaseUser.uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      await setDoc(userRef, {
        ownerId: firebaseUser.uid,
        name: (firebaseUser.displayName || 'Member').slice(0, 80),
        email: (firebaseUser.email || 'member@healthpulse.app').slice(0, 160),
        studentClass: 'Class 8',
        favouriteFruit: 'Mango',
        favouriteSport: 'Running',
        mode: 'student',
        language: 'english',
        totalPoints: 0,
        currentStreak: 0,
        bestStreak: 0,
        badges: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  }, []);

  const pushStateToFirestore = useCallback(
    async (firebaseUser: User, snapshotState: AuroraHealthState) => {
      if (!firebaseUser.emailVerified) return;
      const statePath = `users/${firebaseUser.uid}/auroraState/current`;
      const stateRef = doc(db, 'users', firebaseUser.uid, 'auroraState', 'current');
      setCloudSyncing(true);
      try {
        await ensureParentUserDoc(firebaseUser);
        const existingSnap = await getDoc(stateRef);
        const payloadFields = {
          userName: snapshotState.userName.trim().slice(0, 80) || 'Member',
          darkTheme: snapshotState.darkTheme,
          units: snapshotState.units,
          notifications: snapshotState.notifications,
          goals: snapshotState.goals,
          todaySteps: Math.max(0, Math.min(200000, snapshotState.todaySteps)),
          waterMl: Math.max(0, Math.min(15000, snapshotState.waterMl)),
          sleepHours: Math.max(0, Math.min(24, snapshotState.sleepHours)),
          sleepDeepMin: Math.max(0, Math.min(720, snapshotState.sleepDeepMin)),
          sleepLightMin: Math.max(0, Math.min(720, snapshotState.sleepLightMin)),
          sleepRemMin: Math.max(0, Math.min(720, snapshotState.sleepRemMin)),
          currentMood: snapshotState.currentMood,
          workouts: snapshotState.workouts.slice(0, 60),
          meals: snapshotState.meals.slice(0, 60),
          moodEntries: snapshotState.moodEntries.slice(0, 60),
          updatedAt: serverTimestamp(),
        };

        if (!existingSnap.exists()) {
          await setDoc(stateRef, {
            ownerId: firebaseUser.uid,
            ...payloadFields,
            createdAt: serverTimestamp(),
          });
        } else {
          await updateDoc(stateRef, payloadFields);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, statePath);
      } finally {
        setCloudSyncing(false);
      }
    },
    [ensureParentUserDoc],
  );

  // Listen to cloud updates if user is signed in & verified
  useEffect(() => {
    if (!user || !user.emailVerified) return;
    const statePath = `users/${user.uid}/auroraState/current`;
    const stateRef = doc(db, 'users', user.uid, 'auroraState', 'current');
    const unsub = onSnapshot(
      stateRef,
      (snap) => {
        if (!snap.exists()) {
          void pushStateToFirestore(user, state);
          return;
        }
        const remote = snap.data() as Partial<AuroraHealthState>;
        skipNextCloudPushRef.current = true;
        setState((prev) => ({
          ...prev,
          userName: typeof remote.userName === 'string' ? remote.userName : prev.userName,
          darkTheme: typeof remote.darkTheme === 'boolean' ? remote.darkTheme : prev.darkTheme,
          units: remote.units === 'imperial' ? 'imperial' : 'metric',
          notifications:
            typeof remote.notifications === 'boolean'
              ? remote.notifications
              : prev.notifications,
          goals: remote.goals ? { ...prev.goals, ...remote.goals } : prev.goals,
          todaySteps: typeof remote.todaySteps === 'number' ? remote.todaySteps : prev.todaySteps,
          waterMl: typeof remote.waterMl === 'number' ? remote.waterMl : prev.waterMl,
          sleepHours: typeof remote.sleepHours === 'number' ? remote.sleepHours : prev.sleepHours,
          sleepDeepMin:
            typeof remote.sleepDeepMin === 'number' ? remote.sleepDeepMin : prev.sleepDeepMin,
          sleepLightMin:
            typeof remote.sleepLightMin === 'number' ? remote.sleepLightMin : prev.sleepLightMin,
          sleepRemMin:
            typeof remote.sleepRemMin === 'number' ? remote.sleepRemMin : prev.sleepRemMin,
          currentMood: remote.currentMood || prev.currentMood,
          workouts: Array.isArray(remote.workouts) ? remote.workouts : prev.workouts,
          meals: Array.isArray(remote.meals) ? remote.meals : prev.meals,
          moodEntries: Array.isArray(remote.moodEntries)
            ? remote.moodEntries
            : prev.moodEntries,
        }));
      },
      (err) => {
        handleFirestoreError(err, OperationType.GET, statePath);
      },
    );
    return () => unsub();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  // Debounced cloud sync when local state changes while signed in
  useEffect(() => {
    if (!user || !user.emailVerified) return;
    if (skipNextCloudPushRef.current) {
      skipNextCloudPushRef.current = false;
      return;
    }
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
    }
    syncTimerRef.current = window.setTimeout(() => {
      void pushStateToFirestore(user, state);
    }, 900);
    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
      }
    };
  }, [pushStateToFirestore, state, user]);

  const signInWithGoogleSync = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Cloud sync connected with Google.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in right now.';
      showToast(msg);
    }
  }, [showToast]);

  const signOutCloudSync = useCallback(async () => {
    await signOut(auth);
    showToast('Signed out of cloud sync. Local data stays saved.');
  }, [showToast]);

  const addWater = useCallback(
    (deltaMl: number) => {
      setState((prev) => {
        const nextWater = Math.max(0, Math.min(8000, prev.waterMl + deltaMl));
        return { ...prev, waterMl: nextWater };
      });
      showToast(deltaMl > 0 ? 'Water logged.' : 'Water updated.');
    },
    [showToast],
  );

  const addWorkout = useCallback(
    (input: Omit<WorkoutEntry, 'id' | 'timeLabel'>) => {
      const newWorkout: WorkoutEntry = {
        ...input,
        id: `wk_${Date.now()}`,
        timeLabel: nowTimeLabel(),
      };
      setState((prev) => {
        const nextSteps = prev.todaySteps + Math.max(0, input.stepsAdded);
        const nextWeekly = prev.weeklyActivity.map((item, idx) =>
          idx === prev.weeklyActivity.length - 1
            ? {
                ...item,
                steps: nextSteps,
                activeMinutes: item.activeMinutes + input.durationMin,
                calories: item.calories + input.calories,
              }
            : item,
        );
        return {
          ...prev,
          todaySteps: nextSteps,
          workouts: [newWorkout, ...prev.workouts].slice(0, 60),
          weeklyActivity: nextWeekly,
        };
      });
      showToast(`${input.title} logged!`);
    },
    [showToast],
  );

  const deleteWorkout = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.workouts.find((w) => w.id === id);
      const nextSteps = target
        ? Math.max(0, prev.todaySteps - target.stepsAdded)
        : prev.todaySteps;
      return {
        ...prev,
        todaySteps: nextSteps,
        workouts: prev.workouts.filter((w) => w.id !== id),
      };
    });
  }, []);

  const addMeal = useCallback(
    (input: Omit<MealEntry, 'id' | 'timeLabel'>) => {
      const newMeal: MealEntry = {
        ...input,
        id: `ml_${Date.now()}`,
        timeLabel: nowTimeLabel(),
      };
      setState((prev) => ({
        ...prev,
        meals: [newMeal, ...prev.meals].slice(0, 60),
      }));
      showToast(`${input.name} added to nutrition log.`);
    },
    [showToast],
  );

  const deleteMeal = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      meals: prev.meals.filter((m) => m.id !== id),
    }));
  }, []);

  const logMood = useCallback(
    (mood: MoodId, note: string) => {
      const entry: MoodCheckinEntry = {
        id: `md_${Date.now()}`,
        mood,
        note: note.trim() || `Feeling ${MOOD_META[mood].label.toLowerCase()}.`,
        timeLabel: nowTimeLabel(),
        dateLabel: 'Today',
      };
      setState((prev) => ({
        ...prev,
        currentMood: mood,
        moodEntries: [entry, ...prev.moodEntries].slice(0, 60),
      }));
      showToast(`Mood logged: ${MOOD_META[mood].label}`);
    },
    [showToast],
  );

  const updateSleep = useCallback(
    (hours: number, deepMin: number, lightMin: number, remMin: number) => {
      const clampedHours = Math.max(0, Math.min(14, Number(hours.toFixed(1))));
      setState((prev) => {
        const nextEfficiency =
          clampedHours <= 0
            ? 0
            : Math.min(
                100,
                Math.round(
                  (clampedHours / Math.max(4, prev.goals.sleepGoalHours)) * 88 + 8,
                ),
              );
        const nextTrend = prev.sleepTrend.map((pt, idx) =>
          idx === prev.sleepTrend.length - 1
            ? {
                ...pt,
                hours: clampedHours,
                deepMin,
                lightMin,
                remMin,
                score:
                  clampedHours <= 0
                    ? 0
                    : Math.min(
                        100,
                        Math.round(
                          (clampedHours / Math.max(4, prev.goals.sleepGoalHours)) * 86 + 10,
                        ),
                      ),
              }
            : pt,
        );
        return {
          ...prev,
          sleepHours: clampedHours,
          sleepEfficiency: nextEfficiency,
          sleepDeepMin: deepMin,
          sleepLightMin: lightMin,
          sleepRemMin: remMin,
          sleepTrend: nextTrend,
        };
      });
      showToast('Sleep summary updated.');
    },
    [showToast],
  );

  const updateProfileSettings = useCallback(
    (updates: {
      userName?: string;
      darkTheme?: boolean;
      units?: UnitSystem;
      notifications?: boolean;
      goals?: Partial<AuroraGoals>;
    }) => {
      setState((prev) => ({
        ...prev,
        userName:
          updates.userName !== undefined
            ? updates.userName.trim().slice(0, 80) || prev.userName
            : prev.userName,
        darkTheme:
          updates.darkTheme !== undefined ? updates.darkTheme : prev.darkTheme,
        units: updates.units !== undefined ? updates.units : prev.units,
        notifications:
          updates.notifications !== undefined
            ? updates.notifications
            : prev.notifications,
        goals: updates.goals ? { ...prev.goals, ...updates.goals } : prev.goals,
      }));
      showToast('Preferences saved.');
    },
    [showToast],
  );

  const resetSampleData = useCallback(() => {
    const fresh = createSampleAuroraState();
    setState(fresh);
    showToast('All metrics reset to 0.');
  }, [showToast]);

  const sendAiDoctorMessage = useCallback(
    async (text: string, image?: AiDoctorImagePayload) => {
      const trimmed = text.trim();
      if (!trimmed && !image) return;
      if (aiLoading) return;

      const userText =
        trimmed || 'Please examine this medical photo or report and explain it simply.';
      const userMsgId = `usr_${Date.now()}`;
      const userMsg: AiDoctorMessage = {
        id: userMsgId,
        role: 'user',
        text: userText,
        hasImage: Boolean(image),
        createdAt: nowTimeLabel(),
      };

      const historySlice = [...aiMessagesRef.current, userMsg].map((m) => ({
        role: m.role,
        text: m.text,
      }));

      setAiMessages((prev) => [...prev, userMsg]);
      if (image?.previewUrl) {
        setAiLocalImageMap((prev) => ({
          ...prev,
          [userMsgId]: image.previewUrl,
        }));
      }

      setAiLoading(true);
      setAiStreamingReply('');
      setAiImageAnalyzing(Boolean(image));

      try {
        const res = await fetch('/api/health-buddy/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            stream: true,
            messages: historySlice,
            profile: {
              name: state.userName,
              language: 'english',
            },
            image: image
              ? { base64: image.base64, mimeType: image.mimeType }
              : undefined,
          }),
        });

        const contentType = res.headers.get('content-type') || '';

        if (!res.ok) {
          let errText = 'AI Doctor could not reply right now.';
          try {
            const errJson = (await res.json()) as { error?: string };
            if (errJson.error) errText = errJson.error;
          } catch {
            // fallback message
          }
          throw new Error(errText);
        }

        let finalReplyText = '';

        if (contentType.includes('text/event-stream') && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let streamedAccumulator = '';

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const events = buffer.split('\n\n');
            buffer = events.pop() || '';

            for (const rawEvent of events) {
              const lines = rawEvent.split('\n');
              for (const line of lines) {
                if (!line.startsWith('data:')) continue;
                const payloadStr = line.slice(5).trim();
                if (!payloadStr) continue;
                try {
                  const parsed = JSON.parse(payloadStr) as {
                    chunk?: string;
                    done?: boolean;
                    reply?: string;
                    error?: string;
                  };
                  if (parsed.error) {
                    throw new Error(parsed.error);
                  }
                  if (parsed.chunk) {
                    streamedAccumulator += parsed.chunk;
                    setAiStreamingReply(streamedAccumulator);
                  }
                  if (parsed.done && parsed.reply) {
                    finalReplyText = parsed.reply;
                  }
                } catch (parseErr) {
                  if (
                    parseErr instanceof Error &&
                    parseErr.message &&
                    !parseErr.message.includes('JSON')
                  ) {
                    throw parseErr;
                  }
                }
              }
            }
          }

          if (!finalReplyText) {
            finalReplyText = streamedAccumulator.trim();
          }
        } else {
          const json = (await res.json()) as { reply?: string; error?: string };
          if (json.error) throw new Error(json.error);
          finalReplyText = json.reply || '';
        }

        if (!finalReplyText) {
          throw new Error('No response was received from AI Doctor.');
        }

        const assistantMsg: AiDoctorMessage = {
          id: `doc_${Date.now()}`,
          role: 'assistant',
          text: finalReplyText,
          createdAt: nowTimeLabel(),
        };
        setAiMessages((prev) => [...prev, assistantMsg]);
      } catch (err) {
        const msg =
          err instanceof Error
            ? err.message
            : 'Unable to reach AI Doctor right now. Please try again.';
        showToast(msg);
      } finally {
        setAiLoading(false);
        setAiStreamingReply('');
        setAiImageAnalyzing(false);
      }
    },
    [aiLoading, showToast, state.userName],
  );

  const askAiDoctorTopic = useCallback(
    (topicPrompt: string) => {
      setActiveTab('aidoctor');
      void sendAiDoctorMessage(topicPrompt);
    },
    [sendAiDoctorMessage],
  );

  const clearAiDoctorChat = useCallback(() => {
    setAiMessages([]);
    setAiLocalImageMap({});
    setAiStreamingReply('');
    try {
      localStorage.removeItem(AI_CHAT_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    showToast('AI Doctor chat cleared.');
  }, [showToast]);

  const healthScore = useMemo(() => computeHealthScore(state), [state]);
  const sleepScore = useMemo(() => computeSleepScore(state), [state]);
  const totalCaloriesConsumed = useMemo(
    () => state.meals.reduce((sum, m) => sum + m.calories, 0),
    [state.meals],
  );
  const totalActiveMinutes = useMemo(
    () => state.workouts.reduce((sum, w) => sum + w.durationMin, 0),
    [state.workouts],
  );
  const totalWorkoutCalories = useMemo(
    () => state.workouts.reduce((sum, w) => sum + w.calories, 0),
    [state.workouts],
  );

  const value: AuroraHealthContextValue = {
    state,
    activeTab,
    setActiveTab,
    quickLogOpen,
    setQuickLogOpen,
    healthScore,
    sleepScore,
    totalCaloriesConsumed,
    totalActiveMinutes,
    totalWorkoutCalories,
    liveBpm,
    toastMessage,
    showToast,
    addWater,
    addWorkout,
    deleteWorkout,
    addMeal,
    deleteMeal,
    logMood,
    updateSleep,
    updateProfileSettings,
    resetSampleData,
    aiMessages,
    aiLoading,
    aiStreamingReply,
    aiImageAnalyzing,
    aiLocalImageMap,
    sendAiDoctorMessage,
    askAiDoctorTopic,
    clearAiDoctorChat,
    user,
    cloudSyncing,
    signInWithGoogleSync,
    signOutCloudSync,
  };

  return (
    <AuroraHealthContext.Provider value={value}>
      {children}
    </AuroraHealthContext.Provider>
  );
};

export function useAuroraHealth(): AuroraHealthContextValue {
  const ctx = useContext(AuroraHealthContext);
  if (!ctx) {
    throw new Error('useAuroraHealth must be used inside AuroraHealthProvider');
  }
  return ctx;
}
