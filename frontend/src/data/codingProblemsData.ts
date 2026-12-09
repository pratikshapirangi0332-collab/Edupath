import {
  CODING_PROBLEMS_PART_1,
  type CodingLanguage,
  type CodingProblem,
  type ProblemDifficulty,
  type ProblemLevel,
} from './codingProblemsPart1';
import { CODING_PROBLEMS_PART_2 } from './codingProblemsPart2';

export type { CodingLanguage, CodingProblem, ProblemDifficulty, ProblemLevel };

export const CODING_PROBLEMS: CodingProblem[] = [
  ...CODING_PROBLEMS_PART_1,
  ...CODING_PROBLEMS_PART_2,
];

export const LEARNING_TRACKS = [
  {
    level: 'beginner' as ProblemLevel,
    title: 'Beginner Track',
    subtitle: 'Foundations of Programming',
    topics: [
      'Introduction to programming',
      'Variables & Data types',
      'Operators & Expressions',
      'Conditional statements',
      'Loops & Functions',
      'Basic arrays & Strings',
    ],
  },
  {
    level: 'intermediate' as ProblemLevel,
    title: 'Intermediate Track',
    subtitle: 'Core Data Structures',
    topics: [
      'Object-oriented programming',
      'Searching & Sorting',
      'Recursion',
      'Linked lists',
      'Stacks & Queues',
      'Hashing, Trees & Basic algorithms',
    ],
  },
  {
    level: 'advanced' as ProblemLevel,
    title: 'Advanced Track',
    subtitle: 'Competitive & Interview Mastery',
    topics: [
      'Graph algorithms',
      'Dynamic programming',
      'Greedy algorithms',
      'Advanced trees',
      'Backtracking',
      'Competitive problem-solving',
    ],
  },
];
