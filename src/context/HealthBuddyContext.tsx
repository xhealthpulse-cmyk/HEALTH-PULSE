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
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import {
  getTodayDateKey,
  getTodaysChallenge,
} from '../data/indianStudentWellness';
import type {
  ActiveTab,
  AppLanguage,
  BuddyMode,
  ChatMessage,
  HabitLog,
  MedicalImagePayload,
  MoodType,
  StudentClass,
  StudentProfile,
} from '../types/healthBuddy';

interface PendingProfileSetup {
  name: string;
  studentClass: StudentClass;
  favouriteFruit: string;
  favouriteSport: string;
}

interface RegisterInput {
  name: string;
  email: string;
  password: string;
  studentClass: StudentClass;
  favouriteFruit: string;
  favouriteSport: string;
}

interface HealthBuddyContextValue {
  user: User | null;
  authReady: boolean;
  emailVerified: boolean;
  needsVerification: boolean;
  profile: StudentProfile | null;
  profileLoading: boolean;
  chatMessages: ChatMessage[];
  habitLogs: HabitLog[];
  todayLog: HabitLog;
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  mode: BuddyMode;
  language: AppLanguage;
  chatLoading: boolean;
  streamingReply: string | null;
  imageAnalyzing: boolean;
  localImageMap: Record<string, string>;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  registerWithEmail: (input: RegisterInput) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resendVerificationEmail: () => Promise<void>;
  refreshVerificationStatus: () => Promise<boolean>;
  logout: () => Promise<void>;
  toggleMode: (nextMode: BuddyMode) => Promise<void>;
  toggleLanguage: (nextLang: AppLanguage) => Promise<void>;
  updateStudentProfile: (updates: {
    name: string;
    studentClass: StudentClass;
    favouriteFruit: string;
    favouriteSport: string;
    mode: BuddyMode;
    language: AppLanguage;
  }) => Promise<void>;
  updateTodayHabits: (
    updates: Partial<
      Pick<
        HabitLog,
        | 'waterGlasses'
        | 'earlySleep'
        | 'exerciseDone'
        | 'stressFreeBreak'
        | 'healthyTiffin'
      >
    >,
  ) => Promise<void>;
  updateStudyBalance: (updates: {
    studyHours: number;
    sleepHours: number;
    breakMinutes: number;
    mood: MoodType;
  }) => Promise<void>;
  completeDailyChallenge: () => Promise<void>;
  sendChatMessage: (
    text: string,
    image?: MedicalImagePayload,
  ) => Promise<void>;
  askAiDoctorTopic: (prompt: string) => void;
  clearChatHistory: () => Promise<void>;
}

const HealthBuddyContext = createContext<HealthBuddyContextValue | undefined>(
  undefined,
);

const PENDING_PROFILE_STORAGE_KEY = 'hb_pending_profile_v1';

function createEmptyHabitLog(ownerId: string, dateKey: string): HabitLog {
  const challenge = getTodaysChallenge();
  return {
    ownerId,
    date: dateKey,
    waterGlasses: 0,
    earlySleep: false,
    sleepHours: 8,
    exerciseDone: false,
    stressFreeBreak: false,
    healthyTiffin: false,
    studyHours: 0,
    breakMinutes: 30,
    dailyChallengeDone: false,
    dailyChallengeId: challenge.id,
    pointsEarned: 0,
    mood: 'calm',
  };
}

function calculateDailyPoints(log: HabitLog): number {
  const challenge = getTodaysChallenge();
  let pts = 0;
  if (log.waterGlasses >= 8) pts += 15;
  else if (log.waterGlasses >= 4) pts += 5;
  if (log.earlySleep) pts += 15;
  if (log.exerciseDone) pts += 15;
  if (log.stressFreeBreak) pts += 15;
  if (log.healthyTiffin) pts += 15;
  if (log.dailyChallengeDone) pts += challenge.points;
  return Math.min(500, pts);
}

function isQualifyingStreakDay(log: HabitLog): boolean {
  let count = 0;
  if (log.waterGlasses >= 6) count += 1;
  if (log.earlySleep) count += 1;
  if (log.exerciseDone) count += 1;
  if (log.stressFreeBreak) count += 1;
  if (log.healthyTiffin) count += 1;
  if (log.dailyChallengeDone) count += 1;
  return count >= 2;
}

function formatDateOffset(baseDate: Date, offsetDays: number): string {
  const dt = new Date(baseDate);
  dt.setDate(dt.getDate() + offsetDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function computeStreakStats(logs: HabitLog[]): {
  currentStreak: number;
  bestStreak: number;
} {
  const byDate = new Map<string, HabitLog>();
  for (const log of logs) {
    byDate.set(log.date, log);
  }

  const today = new Date();
  let currentStreak = 0;
  const todayKey = formatDateOffset(today, 0);
  const todayLog = byDate.get(todayKey);

  // Start from today if already qualifying, otherwise check yesterday so an ongoing streak isn't broken mid-day
  let cursorOffset = todayLog && isQualifyingStreakDay(todayLog) ? 0 : -1;
  while (cursorOffset > -365) {
    const key = formatDateOffset(today, cursorOffset);
    const entry = byDate.get(key);
    if (entry && isQualifyingStreakDay(entry)) {
      currentStreak += 1;
      cursorOffset -= 1;
    } else {
      break;
    }
  }

  // Compute best streak across loaded logs
  const sortedDates = Array.from(byDate.keys()).sort();
  let bestStreak = currentStreak;
  let running = 0;
  let prevDateMs: number | null = null;

  for (const dateKey of sortedDates) {
    const entry = byDate.get(dateKey);
    if (!entry || !isQualifyingStreakDay(entry)) {
      running = 0;
      prevDateMs = null;
      continue;
    }
    const ms = new Date(`${dateKey}T00:00:00`).getTime();
    if (prevDateMs !== null && Math.round((ms - prevDateMs) / 86400000) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) {
      bestStreak = running;
    }
    prevDateMs = ms;
  }

  return { currentStreak, bestStreak };
}

function computeEarnedBadges(
  logs: HabitLog[],
  bestStreak: number,
  existingBadges: string[],
): string[] {
  const unlocked = new Set<string>(existingBadges);

  const exerciseDays = logs.filter((l) => l.exerciseDone).length;
  const tiffinDays = logs.filter((l) => l.healthyTiffin).length;

  for (const log of logs) {
    if (log.waterGlasses >= 8) unlocked.add('water_warrior');
    if (log.earlySleep || log.sleepHours >= 8) unlocked.add('early_sleeper');
    if (log.stressFreeBreak) unlocked.add('stress_free_hero');
  }
  if (exerciseDays >= 3) unlocked.add('exercise_star');
  if (tiffinDays >= 3) unlocked.add('tiffin_champ');
  if (bestStreak >= 5) unlocked.add('streak_master');

  return Array.from(unlocked).slice(0, 20);
}

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}

export const HealthBuddyProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [pendingMessages, setPendingMessages] = useState<ChatMessage[]>([]);
  const [habitLogs, setHabitLogs] = useState<HabitLog[]>([]);
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [chatLoading, setChatLoading] = useState(false);
  const [streamingReply, setStreamingReply] = useState<string | null>(null);
  const [imageAnalyzing, setImageAnalyzing] = useState(false);
  const [localImageMap, setLocalImageMap] = useState<Record<string, string>>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 3400);
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setProfile(null);
        setChatMessages([]);
        setPendingMessages([]);
        setHabitLogs([]);
        setLocalImageMap({});
      }
    });
    return () => unsubscribe();
  }, []);

  const emailVerified = Boolean(user?.emailVerified);
  const needsVerification = Boolean(user && !user.emailVerified);

  const ensureStudentProfile = useCallback(async (firebaseUser: User) => {
    const profilePath = `users/${firebaseUser.uid}`;
    const profileRef = doc(db, 'users', firebaseUser.uid);

    try {
      const snap = await getDoc(profileRef);
      let legacyDisplayName = '';
      if (snap.exists()) {
        const existingData = snap.data() as Record<string, unknown>;
        const isCurrentSchema =
          typeof existingData.studentClass === 'string' &&
          Array.isArray(existingData.badges) &&
          typeof existingData.totalPoints === 'number' &&
          typeof existingData.mode === 'string';
        if (isCurrentSchema) {
          return;
        }
        if (typeof existingData.displayName === 'string') {
          legacyDisplayName = existingData.displayName.trim();
        }
        await deleteDoc(profileRef);
      }

      let pending: PendingProfileSetup | null = null;
      try {
        const raw = localStorage.getItem(
          `${PENDING_PROFILE_STORAGE_KEY}_${firebaseUser.uid}`,
        );
        if (raw) {
          pending = JSON.parse(raw) as PendingProfileSetup;
          localStorage.removeItem(
            `${PENDING_PROFILE_STORAGE_KEY}_${firebaseUser.uid}`,
          );
        }
      } catch {
        pending = null;
      }

      const fallbackName =
        pending?.name?.trim() ||
        legacyDisplayName ||
        firebaseUser.displayName?.trim() ||
        firebaseUser.email?.split('@')[0] ||
        'Member';

      const initialProfile: StudentProfile = {
        ownerId: firebaseUser.uid,
        name: fallbackName.slice(0, 80),
        email: (firebaseUser.email || 'member@healthpulse.app').slice(0, 160),
        studentClass: pending?.studentClass || 'Class 8',
        favouriteFruit: (pending?.favouriteFruit || 'Mango').slice(0, 60),
        favouriteSport: (pending?.favouriteSport || 'Cricket').slice(0, 60),
        mode: 'student',
        language: 'english',
        totalPoints: 0,
        currentStreak: 0,
        bestStreak: 0,
        badges: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };

      await setDoc(profileRef, initialProfile);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, profilePath);
    }
  }, []);

  // Attach Firestore listeners only when authenticated & email-verified
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      return;
    }

    let cancelled = false;
    setProfileLoading(true);

    void ensureStudentProfile(user).finally(() => {
      if (!cancelled) {
        setProfileLoading(false);
      }
    });

    const userPath = `users/${user.uid}`;
    const unsubProfile = onSnapshot(
      doc(db, 'users', user.uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as Record<string, unknown>;
          if (typeof data.studentClass === 'string') {
            setProfile(data as unknown as StudentProfile);
          }
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, userPath);
      },
    );

    const chatPath = `users/${user.uid}/chatMessages`;
    const chatQuery = query(
      collection(db, 'users', user.uid, 'chatMessages'),
      where('ownerId', '==', user.uid),
    );
    const unsubChat = onSnapshot(
      chatQuery,
      (snapshot) => {
        const items: ChatMessage[] = snapshot.docs
          .map((d) => {
            const data = d.data() as Omit<ChatMessage, 'id'> & {
              createdAt?: Timestamp;
            };
              return {
                id: d.id,
                ownerId: data.ownerId,
                role: data.role,
                text: data.text,
                mode: data.mode,
                language: data.language,
                hasImage: Boolean(data.hasImage),
                createdAt: data.createdAt,
                createdAtMs: data.createdAt?.toMillis
                  ? data.createdAt.toMillis()
                  : Date.now(),
              };
          })
          .sort((a, b) => (a.createdAtMs || 0) - (b.createdAtMs || 0))
          .slice(-100);
        setChatMessages(items);
        if (items.length > 0) {
          const persistedIds = new Set(items.map((m) => m.id));
          setPendingMessages((prev) =>
            prev.filter((p) => !persistedIds.has(p.id)),
          );
        }
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, chatPath);
      },
    );

    const logsPath = `users/${user.uid}/habitLogs`;
    const logsQuery = query(
      collection(db, 'users', user.uid, 'habitLogs'),
      where('ownerId', '==', user.uid),
    );
    const unsubLogs = onSnapshot(
      logsQuery,
      (snapshot) => {
        const logs = snapshot.docs
          .map((d) => d.data() as HabitLog)
          .sort((a, b) => b.date.localeCompare(a.date))
          .slice(0, 30);
        setHabitLogs(logs);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, logsPath);
      },
    );

    return () => {
      cancelled = true;
      unsubProfile();
      unsubChat();
      unsubLogs();
    };
  }, [authReady, user, ensureStudentProfile]);

  // Synchronize streaks, total points, and unlocked badges when logs change
  useEffect(() => {
    if (!user || !user.emailVerified || !profile || habitLogs.length === 0) {
      return;
    }

    const { currentStreak, bestStreak } = computeStreakStats(habitLogs);
    const totalPoints = habitLogs.reduce(
      (sum, item) => sum + (item.pointsEarned || 0),
      0,
    );
    const mergedBest = Math.max(profile.bestStreak || 0, bestStreak);
    const nextBadges = computeEarnedBadges(
      habitLogs,
      mergedBest,
      profile.badges || [],
    );

    const badgesChanged =
      nextBadges.length !== (profile.badges || []).length ||
      nextBadges.some((b) => !(profile.badges || []).includes(b));

    if (
      totalPoints !== profile.totalPoints ||
      currentStreak !== profile.currentStreak ||
      mergedBest !== profile.bestStreak ||
      badgesChanged
    ) {
      const profileRef = doc(db, 'users', user.uid);
      updateDoc(profileRef, {
        totalPoints: Math.min(1000000, totalPoints),
        currentStreak: Math.min(3650, currentStreak),
        bestStreak: Math.min(3650, mergedBest),
        badges: nextBadges,
        updatedAt: serverTimestamp(),
      }).catch((error) => {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      });
    }
  }, [habitLogs, profile, user]);

  const todayKey = getTodayDateKey();
  const todayLog = useMemo(() => {
    const existing = habitLogs.find((item) => item.date === todayKey);
    if (existing) return existing;
    return createEmptyHabitLog(user?.uid || '', todayKey);
  }, [habitLogs, todayKey, user?.uid]);

  const mode: BuddyMode = profile?.mode || 'student';
  const language: AppLanguage = profile?.language || 'english';

  const registerWithEmail = useCallback(async (input: RegisterInput) => {
    const cleanName = input.name.trim().slice(0, 80);
    const cleanEmail = input.email.trim().toLowerCase();
    const cred = await createUserWithEmailAndPassword(
      auth,
      cleanEmail,
      input.password,
    );

    await updateProfile(cred.user, { displayName: cleanName });

    try {
      const pending: PendingProfileSetup = {
        name: cleanName,
        studentClass: input.studentClass,
        favouriteFruit: input.favouriteFruit.trim().slice(0, 60) || 'Mango',
        favouriteSport: input.favouriteSport.trim().slice(0, 60) || 'Cricket',
      };
      localStorage.setItem(
        `${PENDING_PROFILE_STORAGE_KEY}_${cred.user.uid}`,
        JSON.stringify(pending),
      );
    } catch {
      // ignore storage errors
    }

    await sendEmailVerification(cred.user);
  }, []);

  const loginWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim().toLowerCase(), password);
  }, []);

  const loginWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const resendVerificationEmail = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
    showToast('Verification email sent! Please check your inbox or spam folder.');
  }, [showToast]);

  const refreshVerificationStatus = useCallback(async () => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    if (auth.currentUser.emailVerified) {
      await auth.currentUser.getIdToken(true);
      setUser({ ...auth.currentUser } as User);
      await ensureStudentProfile(auth.currentUser);
      showToast('Email verified! Welcome to Health Pulse.');
      return true;
    }
    showToast('Email not verified yet. Please click the link in your inbox first.');
    return false;
  }, [ensureStudentProfile, showToast]);

  const logout = useCallback(async () => {
    await signOut(auth);
    setLocalImageMap({});
    setActiveTab('dashboard');
  }, []);

  const toggleMode = useCallback(
    async (nextMode: BuddyMode) => {
      if (!user || !user.emailVerified) return;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          mode: nextMode,
          updatedAt: serverTimestamp(),
        });
        showToast(
          language === 'hindi'
            ? 'मोड अपडेट किया गया!'
            : 'Wellness mode updated!',
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [language, showToast, user],
  );

  const toggleLanguage = useCallback(
    async (nextLang: AppLanguage) => {
      if (!user || !user.emailVerified) return;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          language: nextLang,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [user],
  );

  const updateStudentProfile = useCallback(
    async (updates: {
      name: string;
      studentClass: StudentClass;
      favouriteFruit: string;
      favouriteSport: string;
      mode: BuddyMode;
      language: AppLanguage;
    }) => {
      if (!user || !user.emailVerified) return;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          name: updates.name.trim().slice(0, 80) || 'Member',
          studentClass: updates.studentClass,
          favouriteFruit: updates.favouriteFruit.trim().slice(0, 60),
          favouriteSport: updates.favouriteSport.trim().slice(0, 60),
          mode: updates.mode,
          language: updates.language,
          updatedAt: serverTimestamp(),
        });
        showToast(
          updates.language === 'hindi'
            ? 'प्रोफ़ाइल सहेजी गई!'
            : 'Profile updated!',
        );
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    },
    [showToast, user],
  );

  const upsertTodayHabitLog = useCallback(
    async (nextData: HabitLog, branchFields: Record<string, unknown>) => {
      if (!user || !user.emailVerified) return;
      const logPath = `users/${user.uid}/habitLogs/${todayKey}`;
      const logRef = doc(db, 'users', user.uid, 'habitLogs', todayKey);
      const existsInState = habitLogs.some((item) => item.date === todayKey);

      try {
        if (!existsInState) {
          const snap = await getDoc(logRef);
          if (!snap.exists()) {
            await setDoc(logRef, {
              ...nextData,
              ownerId: user.uid,
              date: todayKey,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            return;
          }
        }
        await updateDoc(logRef, {
          ...branchFields,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, logPath);
      }
    },
    [habitLogs, todayKey, user],
  );

  const updateTodayHabits = useCallback(
    async (
      updates: Partial<
        Pick<
          HabitLog,
          | 'waterGlasses'
          | 'earlySleep'
          | 'exerciseDone'
          | 'stressFreeBreak'
          | 'healthyTiffin'
        >
      >,
    ) => {
      if (!user) return;
      const merged: HabitLog = {
        ...todayLog,
        ...updates,
        waterGlasses: Math.max(
          0,
          Math.min(20, updates.waterGlasses ?? todayLog.waterGlasses),
        ),
      };
      const pointsEarned = calculateDailyPoints(merged);
      merged.pointsEarned = pointsEarned;

      await upsertTodayHabitLog(merged, {
        ...updates,
        waterGlasses: merged.waterGlasses,
        pointsEarned,
      });
    },
    [todayLog, upsertTodayHabitLog, user],
  );

  const updateStudyBalance = useCallback(
    async (updates: {
      studyHours: number;
      sleepHours: number;
      breakMinutes: number;
      mood: MoodType;
    }) => {
      if (!user) return;
      const clampedStudy = Math.max(0, Math.min(18, updates.studyHours));
      const clampedSleep = Math.max(0, Math.min(16, updates.sleepHours));
      const clampedBreak = Math.max(0, Math.min(480, updates.breakMinutes));
      const earlySleep = clampedSleep >= 8 ? true : todayLog.earlySleep;

      const merged: HabitLog = {
        ...todayLog,
        studyHours: clampedStudy,
        sleepHours: clampedSleep,
        breakMinutes: clampedBreak,
        mood: updates.mood,
        earlySleep,
      };
      const pointsEarned = calculateDailyPoints(merged);
      merged.pointsEarned = pointsEarned;

      await upsertTodayHabitLog(merged, {
        studyHours: clampedStudy,
        sleepHours: clampedSleep,
        breakMinutes: clampedBreak,
        mood: updates.mood,
        earlySleep,
        pointsEarned,
      });
      showToast(
        language === 'hindi'
          ? 'आज का स्वास्थ्य चेक-इन सेव हो गया!'
          : 'Daily Sleep & Wellness Check-in saved!',
      );
    },
    [language, showToast, todayLog, upsertTodayHabitLog, user],
  );

  const completeDailyChallenge = useCallback(async () => {
    if (!user || todayLog.dailyChallengeDone) return;
    const challenge = getTodaysChallenge();
    const merged: HabitLog = {
      ...todayLog,
      dailyChallengeDone: true,
      dailyChallengeId: challenge.id,
    };
    const pointsEarned = calculateDailyPoints(merged);
    merged.pointsEarned = pointsEarned;

    await upsertTodayHabitLog(merged, {
      dailyChallengeDone: true,
      dailyChallengeId: challenge.id,
      pointsEarned,
    });
    showToast(
      language === 'hindi'
        ? `शाबाश! आज का चैलेंज पूरा (+${challenge.points} पॉइंट्स)`
        : `Awesome! Daily challenge completed (+${challenge.points} pts)!`,
    );
  }, [language, showToast, todayLog, upsertTodayHabitLog, user]);

  const sendChatMessage = useCallback(
    async (text: string, image?: MedicalImagePayload) => {
      if (!user || !user.emailVerified || !profile) return;
      const defaultPhotoText =
        language === 'hindi'
          ? 'कृपया इस मेडिकल फ़ोटो की जांच करें और आसान भाषा में समझाएं।'
          : 'Please review and explain this uploaded medical photo.';
      const cleanText = (text.trim() || (image ? defaultPhotoText : '')).slice(
        0,
        3800,
      );
      if (!cleanText || chatLoading) return;

      setChatLoading(true);
      setStreamingReply('');
      setImageAnalyzing(Boolean(image));
      const userMsgId = makeSafeId('msg');
      const nowMs = Date.now();

      if (image) {
        setLocalImageMap((prev) => ({
          ...prev,
          [userMsgId]: image.previewUrl,
        }));
      }

      // Immediately show the user's message in UI without waiting on Firestore round-trip
      const optimisticUserMsg: ChatMessage = {
        id: userMsgId,
        ownerId: user.uid,
        role: 'user',
        text: cleanText,
        mode,
        language,
        hasImage: Boolean(image),
        createdAtMs: nowMs,
      };
      setPendingMessages((prev) => [...prev, optimisticUserMsg]);

      const recentTurns = [
        ...chatMessages.slice(-4).map((m) => ({ role: m.role, text: m.text })),
        { role: 'user' as const, text: cleanText },
      ];

      // Persist user message in background concurrently with AI stream
      const userWritePromise = setDoc(
        doc(db, 'users', user.uid, 'chatMessages', userMsgId),
        {
          ownerId: user.uid,
          role: 'user',
          text: cleanText,
          mode,
          language,
          hasImage: Boolean(image),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      );

      try {
        const response = await fetch('/api/health-buddy/chat', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          },
          body: JSON.stringify({
            stream: true,
            messages: recentTurns,
            image: image
              ? {
                  base64: image.base64,
                  mimeType: image.mimeType,
                }
              : undefined,
            profile: {
              name: profile.name,
              favouriteFruit: profile.favouriteFruit,
              favouriteSport: profile.favouriteSport,
              language,
            },
          }),
        });

        const contentType = response.headers.get('content-type') || '';
        let finalReply = '';

        if (contentType.includes('text/event-stream') && response.body) {
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';
          let accumulated = '';

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            buffer += decoder.decode(value, { stream: true });

            const events = buffer.split('\n\n');
            buffer = events.pop() || '';

            for (const evt of events) {
              const line = evt
                .split('\n')
                .find((l) => l.startsWith('data:'));
              if (!line) continue;
              const rawJson = line.slice(5).trim();
              if (!rawJson) continue;
              const parsed = JSON.parse(rawJson) as {
                chunk?: string;
                done?: boolean;
                reply?: string;
                error?: string;
              };
              if (parsed.error) {
                throw new Error(parsed.error);
              }
              if (parsed.chunk) {
                accumulated += parsed.chunk;
                setStreamingReply(accumulated);
              }
              if (parsed.done && parsed.reply) {
                finalReply = parsed.reply;
              }
            }
          }

          if (!finalReply) {
            finalReply = accumulated.trim();
          }
        } else {
          const payload = (await response.json()) as {
            reply?: string;
            error?: string;
          };
          if (!response.ok || !payload.reply) {
            throw new Error(
              payload.error || 'Could not reach Health Pulse right now.',
            );
          }
          finalReply = payload.reply;
        }

        if (!finalReply) {
          throw new Error('Could not reach Health Pulse right now.');
        }

        const aiMsgId = makeSafeId('msg');
        const optimisticAiMsg: ChatMessage = {
          id: aiMsgId,
          ownerId: user.uid,
          role: 'assistant',
          text: finalReply.slice(0, 3950),
          mode,
          language,
          createdAtMs: Date.now(),
        };
        setPendingMessages((prev) => [...prev, optimisticAiMsg]);
        setStreamingReply(null);
        setChatLoading(false);
        setImageAnalyzing(false);

        // Persist to Firestore without blocking the user from continuing the chat
        void userWritePromise
          .then(() =>
            setDoc(doc(db, 'users', user.uid, 'chatMessages', aiMsgId), {
              ownerId: user.uid,
              role: 'assistant',
              text: finalReply.slice(0, 3950),
              mode,
              language,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            }),
          )
          .catch((error) => {
            handleFirestoreError(
              error,
              OperationType.WRITE,
              `users/${user.uid}/chatMessages/${aiMsgId}`,
            );
          });
      } catch (err) {
        if (err instanceof Error && err.message.includes('"operationType"')) {
          throw err;
        }
        const msg =
          err instanceof Error ? err.message : 'Unable to send message.';
        showToast(msg);
      } finally {
        setStreamingReply(null);
        setChatLoading(false);
        setImageAnalyzing(false);
      }
    },
    [chatLoading, chatMessages, language, mode, profile, showToast, user],
  );

  const askAiDoctorTopic = useCallback(
    (prompt: string) => {
      setActiveTab('chat');
      if (prompt.trim()) {
        void sendChatMessage(prompt);
      }
    },
    [sendChatMessage],
  );

  const clearChatHistory = useCallback(async () => {
    if (!user || !user.emailVerified || chatMessages.length === 0) return;
    try {
      const batch = writeBatch(db);
      for (const msg of chatMessages) {
        batch.delete(doc(db, 'users', user.uid, 'chatMessages', msg.id));
      }
      await batch.commit();
      setPendingMessages([]);
      setLocalImageMap({});
      showToast(
        language === 'hindi'
          ? 'चैट इतिहास साफ़ हो गया।'
          : 'Chat history cleared.',
      );
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `users/${user.uid}/chatMessages`,
      );
    }
  }, [chatMessages, language, showToast, user]);

  const mergedChatMessages = useMemo(() => {
    if (pendingMessages.length === 0) return chatMessages;
    const seen = new Set(chatMessages.map((m) => m.id));
    const extras = pendingMessages.filter((m) => !seen.has(m.id));
    return [...chatMessages, ...extras];
  }, [chatMessages, pendingMessages]);

  const value: HealthBuddyContextValue = {
    user,
    authReady,
    emailVerified,
    needsVerification,
    profile,
    profileLoading,
    chatMessages: mergedChatMessages,
    habitLogs,
    todayLog,
    activeTab,
    setActiveTab,
    mode,
    language,
    chatLoading,
    streamingReply,
    imageAnalyzing,
    localImageMap,
    toastMessage,
    showToast,
    registerWithEmail,
    loginWithEmail,
    loginWithGoogle,
    resendVerificationEmail,
    refreshVerificationStatus,
    logout,
    toggleMode,
    toggleLanguage,
    updateStudentProfile,
    updateTodayHabits,
    updateStudyBalance,
    completeDailyChallenge,
    sendChatMessage,
    askAiDoctorTopic,
    clearChatHistory,
  };

  return (
    <HealthBuddyContext.Provider value={value}>
      {children}
    </HealthBuddyContext.Provider>
  );
};

export function useHealthBuddy(): HealthBuddyContextValue {
  const ctx = useContext(HealthBuddyContext);
  if (!ctx) {
    throw new Error('useHealthBuddy must be used inside HealthBuddyProvider');
  }
  return ctx;
}
