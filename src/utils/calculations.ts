import type { Workout, Challenge, ChallengeScore, ExerciseSet } from '../types';

export function calculateVolume(sets: ExerciseSet[]): number {
  return sets.reduce((total, set) => total + (set.kg * set.reps), 0);
}

export function calculateWorkoutVolume(workout: Workout): number {
  let total = 0;
  for (const exercise of workout.workout) {
    total += calculateVolume(exercise.sets);
  }
  return total;
}

export function getExerciseBestWeight(workouts: Workout[], exerciseName: string): number {
  let maxWeight = 0;
  for (const workout of workouts) {
    for (const exercise of workout.workout) {
      if (exercise.name.toLowerCase() === exerciseName.toLowerCase()) {
        for (const set of exercise.sets) {
          if (set.kg > maxWeight) {
            maxWeight = set.kg;
          }
        }
      }
    }
  }
  return maxWeight;
}

export function calculateChallengeScores(
  challenge: Challenge,
  allWorkouts: Workout[]
): ChallengeScore[] {
  const participants = challenge.participants;
  const startDate = new Date(challenge.startDate);
  const endDate = new Date(challenge.endDate);

  const relevantWorkouts = allWorkouts.filter(workout => {
    const workoutDate = new Date(workout.date);
    return workoutDate >= startDate && workoutDate <= endDate;
  });

  const scores: ChallengeScore[] = participants.map(person => {
    const personWorkouts = relevantWorkouts.filter(w => w.person === person);
    let score = 0;

    switch (challenge.metric) {
      case 'totalVolume':
        score = personWorkouts.reduce((sum, w) => sum + calculateWorkoutVolume(w), 0);
        break;

      case 'sessionCount':
        score = personWorkouts.length;
        break;

      case 'exerciseBestWeight':
        if (challenge.exerciseName) {
          score = getExerciseBestWeight(personWorkouts, challenge.exerciseName);
        }
        break;

      case 'volumeGain':
        const challengeVolume = personWorkouts.reduce((sum, w) => sum + calculateWorkoutVolume(w), 0);
        
        const prevMonthEnd = new Date(startDate);
        prevMonthEnd.setDate(prevMonthEnd.getDate() - 1);
        const daysInRange = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        const prevMonthStart = new Date(prevMonthEnd);
        prevMonthStart.setDate(prevMonthStart.getDate() - daysInRange + 1);
        
        const prevMonthWorkouts = allWorkouts.filter(w => {
          if (w.person !== person) return false;
          const workoutDate = new Date(w.date);
          return workoutDate >= prevMonthStart && workoutDate <= prevMonthEnd;
        });
        
        const prevVolume = prevMonthWorkouts.reduce((sum, w) => sum + calculateWorkoutVolume(w), 0);
        score = prevVolume > 0 
          ? Math.round(((challengeVolume - prevVolume) / prevVolume) * 100)
          : 0;
        break;
    }

    return { person, score, rank: 0 };
  });

  scores.sort((a, b) => b.score - a.score);
  let currentRank = 1;
  for (let i = 0; i < scores.length; i++) {
    if (i > 0 && scores[i].score < scores[i - 1].score) {
      currentRank = i + 1;
    }
    scores[i].rank = currentRank;
  }

  return scores;
}

export function getChallengeStatus(challenge: Challenge): 'upcoming' | 'active' | 'completed' {
  const now = new Date();
  const start = new Date(challenge.startDate);
  const end = new Date(challenge.endDate);

  if (now < start) return 'upcoming';
  if (now > end) return 'completed';
  return 'active';
}

export function getDaysLeft(challenge: Challenge): number | undefined {
  const status = getChallengeStatus(challenge);
  if (status !== 'active') return undefined;

  const now = new Date();
  const end = new Date(challenge.endDate);
  const diff = end.getTime() - now.getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function formatVolume(kg: number): string {
  return `${kg.toLocaleString('en-US', { maximumFractionDigits: 0 })} kg`;
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getMonth()]} ${date.getDate()}`;
}
