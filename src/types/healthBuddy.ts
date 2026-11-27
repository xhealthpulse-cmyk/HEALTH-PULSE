export type StudentClass =
  | 'Class 6'
  | 'Class 7'
  | 'Class 8'
  | 'Class 9'
  | 'Class 10'
  | 'Class 11'
  | 'Class 12';

export const STUDENT_CLASSES: StudentClass[] = [
  'Class 6',
  'Class 7',
  'Class 8',
  'Class 9',
  'Class 10',
  'Class 11',
  'Class 12',
];

export type BuddyMode = 'student' | 'exam';
export type AppLanguage = 'english' | 'hindi';
export type MoodType = 'energized' | 'calm' | 'tired' | 'stressed';

export type ActiveTab =
  | 'dashboard'
  | 'body3d'
  | 'breathing'
  | 'chat'
  | 'habits'
  | 'report'
  | 'profile';

export interface StudentProfile {
  ownerId: string;
  name: string;
  email: string;
  studentClass: StudentClass;
  favouriteFruit: string;
  favouriteSport: string;
  mode: BuddyMode;
  language: AppLanguage;
  totalPoints: number;
  currentStreak: number;
  bestStreak: number;
  badges: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MedicalImagePayload {
  base64: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
  previewUrl: string;
}

export interface ChatMessage {
  id: string;
  ownerId: string;
  role: 'user' | 'assistant';
  text: string;
  mode: BuddyMode;
  language: AppLanguage;
  hasImage?: boolean;
  createdAt?: unknown;
  createdAtMs?: number;
}

export interface HabitLog {
  date: string; // YYYY-MM-DD
  ownerId: string;
  waterGlasses: number;
  earlySleep: boolean;
  sleepHours: number;
  exerciseDone: boolean;
  stressFreeBreak: boolean;
  healthyTiffin: boolean;
  studyHours: number;
  breakMinutes: number;
  dailyChallengeDone: boolean;
  dailyChallengeId: string;
  pointsEarned: number;
  mood: MoodType;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BadgeDefinition {
  id: string;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
  colorClass: string;
  iconKey: 'droplets' | 'moon' | 'dumbbell' | 'sparkles' | 'utensils' | 'flame';
}

export interface DailyChallenge {
  id: string;
  points: number;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
}

export interface TiffinIdea {
  id: string;
  nameEn: string;
  nameHi: string;
  prepTime: string;
  bestForEn: string;
  bestForHi: string;
  benefitsEn: string;
  benefitsHi: string;
  examFriendly: boolean;
}

export interface SchoolLifeTip {
  id: string;
  categoryEn: string;
  categoryHi: string;
  headlineEn: string;
  headlineHi: string;
  pointsEn: string[];
  pointsHi: string[];
  iconKey: 'chair' | 'backpack' | 'store' | 'trophy';
}

export interface SeasonalTip {
  season: 'summer' | 'monsoon' | 'winter';
  titleEn: string;
  titleHi: string;
  monthsEn: string;
  monthsHi: string;
  dosEn: string[];
  dosHi: string[];
  avoidEn: string[];
  avoidHi: string[];
}
