export interface ExerciseSet {
  kg: number;
  reps: number;
}

export interface WorkoutExercise {
  name: string;
  sets: ExerciseSet[];
}

export interface Workout {
  key: string; // person|date
  person: string;
  date: string; // YYYY-MM-DD
  workout: WorkoutExercise[];
  updatedAt: string;
}

export interface Challenge {
  id: string;
  name: string;
  metric: 'totalVolume' | 'volumeGain' | 'sessionCount' | 'exerciseBestWeight';
  exerciseName?: string;
  startDate: string;
  endDate: string;
  participants: string[];
  createdAt: string;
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
  sets: ExerciseSet[];
}
