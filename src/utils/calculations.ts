import type { WorkoutSet, Challenge, ChallengeScore } from '../types';

export function calculateVolume(sets: WorkoutSet[]): number {
  return sets.reduce((total, set) => total + (set.kg * set.reps), 0);
}

export function calculateSetCount(sets: WorkoutSet[]): number {
  return sets.length;
}

export function groupSetsByDate(sets: WorkoutSet[]): Map<string, WorkoutSet[]> {
  const grouped = new Map<string, WorkoutSet[]>();
  for (const set of sets) {
    const existing = grouped.get(set.date) || [];
    existing.push(set);
    grouped.set(set.date, existing);
  }
  return grouped;
}

export function groupSetsBySession(sets: WorkoutSet[]): Map<string, WorkoutSet[]> {
  const grouped = new Map<string, WorkoutSet[]>();
  for (const set of sets) {
    const key = `${set.date}-${set.sessionName}`;
    const existing = grouped.get(key) || [];
    existing.push(set);
    grouped.set(key, existing);
  }
  return grouped;
}

export function groupSetsByExercise(sets: WorkoutSet[]): Map<string, WorkoutSet[]> {
  const grouped = new Map<string, WorkoutSet[]>();
  for (const set of sets) {
    const existing = grouped.get(set.exercise) || [];
    existing.push(set);
    grouped.set(set.exercise, existing);
  }
  return grouped;
}

export function getExerciseBestWeight(sets: WorkoutSet[], exerciseName: string): number {
  const exerciseSets = sets.filter(s => 
    s.exercise.toLowerCase() === exerciseName.toLowerCase()
  );
  if (exerciseSets.length === 0) return 0;
  return Math.max(...exerciseSets.map(s => s.kg));
}

export function calculateChallengeScores(
  challenge: Challenge,
  allSets: WorkoutSet[]
): ChallengeScore[] {
  const participants = challenge.participants;
  const startDate = new Date(challenge.startDate);
  const endDate = new Date(challenge.endDate);

  const relevantSets = allSets.filter(set => {
    const setDate = new Date(set.date);
    return setDate >= startDate && setDate <= endDate;
  });

  const scores: ChallengeScore[] = participants.map(person => {
    const personSets = relevantSets.filter(s => s.person === person);
    let score = 0;

    switch (challenge.metric) {
      case 'totalVolume':
        score = calculateVolume(personSets);
        break;

      case 'sessionCount':
        const sessions = new Set(
          personSets.map(s => `${s.date}-${s.sessionName}`)
        );
        score = sessions.size;
        break;

      case 'exerciseBestWeight':
        if (challenge.exerciseName) {
          score = getExerciseBestWeight(personSets, challenge.exerciseName);
        }
        break;

      case 'volumeGain':
        // Calculate volume gain vs previous month
        const challengeVolume = calculateVolume(personSets);
        
        // Get previous month's date range
        const prevMonthEnd = new Date(startDate);
        prevMonthEnd.setDate(prevMonthEnd.getDate() - 1);
        const daysInRange = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24));
        const prevMonthStart = new Date(prevMonthEnd);
        prevMonthStart.setDate(prevMonthStart.getDate() - daysInRange + 1);
        
        const prevMonthSets = allSets.filter(s => {
          if (s.person !== person) return false;
          const setDate = new Date(s.date);
          return setDate >= prevMonthStart && setDate <= prevMonthEnd;
        });
        
        const prevVolume = calculateVolume(prevMonthSets);
        score = prevVolume > 0 
          ? Math.round(((challengeVolume - prevVolume) / prevVolume) * 100)
          : 0;
        break;
    }

    return { person, score, rank: 0 };
  });

  // Assign ranks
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
  if (kg >= 1000) {
    return `${(kg / 1000).toFixed(1)}t`;
  }
  return `${kg.toFixed(0)} kg`;
}

export function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[date.getMonth()]} ${date.getDate()}`;
}
