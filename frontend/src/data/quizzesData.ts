import { QUIZZES_PART_1, type QuizDefinition, type QuizQuestionItem } from './quizzesPart1';
import { QUIZZES_PART_2 } from './quizzesPart2';

export type { QuizDefinition, QuizQuestionItem };

// Sorted newest first so Most Recently Added Quizzes appear at the top
export const QUIZZES_DATA: QuizDefinition[] = [...QUIZZES_PART_1, ...QUIZZES_PART_2].sort(
  (a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime()
);

export function getDailyChallengeQuiz(date = new Date()): QuizDefinition {
  const startOfYear = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24));
  return QUIZZES_DATA[dayOfYear % QUIZZES_DATA.length];
}

export interface LeaderboardEntry {
  rank: number;
  name: string;
  branch: string;
  points: number;
  streak: number;
  isReal?: boolean;
}

export const SAMPLE_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, name: 'Priya S. (Sample)', branch: 'CSE', points: 2840, streak: 21, isReal: false },
  { rank: 2, name: 'Rahul M. (Sample)', branch: 'ISE', points: 2720, streak: 14, isReal: false },
  { rank: 3, name: 'Divya K. (Sample)', branch: 'AIML', points: 2650, streak: 18, isReal: false },
  { rank: 4, name: 'Arjun R. (Sample)', branch: 'ECE', points: 2480, streak: 9, isReal: false },
  { rank: 5, name: 'Sneha P. (Sample)', branch: 'CSE', points: 2310, streak: 12, isReal: false },
];
