export interface WorkoutSet {
  id: string;
  person: string;
  date: string; // YYYY-MM-DD
  sessionName: string;
  exercise: string;
  kg: number;
  reps: number;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
}

export interface Challenge {
  id: string;
  name: string;
  metric: 'totalVolume' | 'volumeGain' | 'sessionCount' | 'exerciseBestWeight';
  exerciseName?: string; // for exerciseBestWeight metric
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  participants: string[];
  createdAt: string;
}

export interface WorkoutSession {
  date: string;
  name: string;
  sets: WorkoutSet[];
}

export interface DayData {
  date: string;
  sessions: WorkoutSession[];
  totalSets: number;
  totalVolume: number;
}

export interface MonthStats {
  totalSets: number;
  totalVolume: number;
  sessionCount: number;
}

export interface ChallengeScore {
  person: string;
  score: number;
  rank: number;
}

export interface ChallengeWithScores extends Challenge {
  scores: ChallengeScore[];
  status: 'upcoming' | 'active' | 'completed';
  daysLeft?: number;
}

export interface ExerciseHistory {
  date: string;
  sets: Array<{ kg: number; reps: number }>;
}
