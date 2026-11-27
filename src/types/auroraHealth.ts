export type AuroraTab =
  | 'home'
  | 'activity'
  | 'sleep'
  | 'heart'
  | 'nutrition'
  | 'mood'
  | 'profile'
  | 'body3d'
  | 'aidoctor';

export interface AiDoctorImagePayload {
  base64: string;
  mimeType: string;
  previewUrl: string;
}

export interface AiDoctorMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  hasImage?: boolean;
  createdAt: string;
}

export type UnitSystem = 'metric' | 'imperial';

export type MoodId = 'energized' | 'calm' | 'focused' | 'tired' | 'stressed';

export interface AuroraGoals {
  stepsGoal: number;
  waterGoalMl: number;
  sleepGoalHours: number;
  caloriesGoal: number;
  activeMinutesGoal: number;
}

export interface WorkoutEntry {
  id: string;
  title: string;
  category: 'Run' | 'Strength' | 'Cycle' | 'Yoga' | 'Walk';
  durationMin: number;
  calories: number;
  stepsAdded: number;
  timeLabel: string;
}

export interface MealEntry {
  id: string;
  name: string;
  mealType: 'Breakfast' | 'Lunch' | 'Dinner' | 'Snack';
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  timeLabel: string;
}

export interface MoodCheckinEntry {
  id: string;
  mood: MoodId;
  note: string;
  timeLabel: string;
  dateLabel: string;
}

export interface WeeklyDayActivity {
  day: string;
  steps: number;
  activeMinutes: number;
  calories: number;
}

export interface SleepTrendPoint {
  day: string;
  hours: number;
  score: number;
  deepMin: number;
  lightMin: number;
  remMin: number;
}

export interface SleepStageSegment {
  time: string;
  stageLabel: 'Awake' | 'REM' | 'Light' | 'Deep';
  depthLevel: number; // 1 = Deep, 2 = Light, 3 = REM, 4 = Awake
}

export interface HeartSamplePoint {
  time: string;
  bpm: number;
  zone: 'Rest' | 'Fat Burn' | 'Cardio' | 'Peak';
}

export interface AuroraHealthState {
  userName: string;
  darkTheme: boolean;
  units: UnitSystem;
  notifications: boolean;
  goals: AuroraGoals;
  todaySteps: number;
  waterMl: number;
  sleepHours: number;
  sleepBedtime: string;
  sleepWakeTime: string;
  sleepEfficiency: number;
  sleepDeepMin: number;
  sleepLightMin: number;
  sleepRemMin: number;
  currentMood: MoodId;
  workouts: WorkoutEntry[];
  meals: MealEntry[];
  moodEntries: MoodCheckinEntry[];
  weeklyActivity: WeeklyDayActivity[];
  sleepTrend: SleepTrendPoint[];
  sleepStages: SleepStageSegment[];
  heartSeries: HeartSamplePoint[];
}
