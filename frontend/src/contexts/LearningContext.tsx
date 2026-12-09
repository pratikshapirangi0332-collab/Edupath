import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import api from '../lib/api';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

export interface SavedQuizAttempt {
  _id: string;
  quizId: string;
  quizTitle: string;
  category: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  timeTakenSeconds: number;
  passed: boolean;
  completedAt: string;
}

export interface CodingSubmissionRecord {
  id: string;
  problemId: string;
  problemTitle: string;
  difficulty: 'easy' | 'medium' | 'hard';
  topic: string;
  language: string;
  status: string;
  isDemo: boolean;
  submittedAt: string;
}

export interface TimetableSlot {
  id: string;
  day: number;
  subject: string;
  startTime: string;
  endTime: string;
  location?: string;
  type: 'class' | 'lab' | 'exam' | 'study' | 'break';
}

export interface PlannerTask {
  id: string;
  title: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high';
  type: 'assignment' | 'exam' | 'quiz' | 'project' | 'other';
  isCompleted: boolean;
}

export interface LearningGoal {
  id: string;
  title: string;
  target: number;
  current: number;
  unit: string;
}

export interface LearningProgressState {
  enrolledCourses: string[];
  completedLessons: Record<string, string[]>;
  quizAttempts: SavedQuizAttempt[];
  solvedProblems: string[];
  codingSubmissions: CodingSubmissionRecord[];
  savedOpportunities: string[];
  savedCourses: string[];
  savedNotes: string[];
  timetable: TimetableSlot[];
  tasks: PlannerTask[];
  learningGoals: LearningGoal[];
}

const DEFAULT_PROGRESS: LearningProgressState = {
  enrolledCourses: [],
  completedLessons: {},
  quizAttempts: [],
  solvedProblems: [],
  codingSubmissions: [],
  savedOpportunities: [],
  savedCourses: [],
  savedNotes: [],
  timetable: [
    { id: 'tt-1', day: 1, subject: 'Data Structures & Algorithms', startTime: '09:00', endTime: '10:00', location: 'Room 301', type: 'class' },
    { id: 'tt-2', day: 3, subject: 'Database Management Systems', startTime: '11:00', endTime: '12:00', location: 'CS Lab 1', type: 'lab' },
    { id: 'tt-3', day: 5, subject: 'Coding Arena Practice', startTime: '18:30', endTime: '20:00', location: 'Self Study', type: 'study' },
  ],
  tasks: [
    { id: 'task-1', title: 'Complete Python OOP Module', dueDate: '2026-12-12', priority: 'high', type: 'project', isCompleted: false },
    { id: 'task-2', title: 'Practice DSA Arrays Quiz', dueDate: '2026-12-14', priority: 'medium', type: 'quiz', isCompleted: false },
  ],
  learningGoals: [
    { id: 'goal-1', title: 'Complete 3 Core Engineering Courses', target: 3, current: 0, unit: 'courses' },
    { id: 'goal-2', title: 'Solve 15 Coding Arena Problems', target: 15, current: 0, unit: 'problems' },
  ],
};

const STORAGE_PREFIX = 'edupath_progress_v1_';

interface LearningContextType {
  progress: LearningProgressState;
  enrollInCourse: (courseId: string) => void;
  toggleLessonComplete: (courseId: string, lessonId: string) => void;
  markLessonComplete: (courseId: string, lessonId: string) => void;
  toggleSaveCourse: (courseId: string) => void;
  toggleSaveOpportunity: (oppId: string) => void;
  recordQuizAttempt: (attempt: Omit<SavedQuizAttempt, '_id' | 'completedAt'>) => Promise<void>;
  recordCodingSubmission: (submission: Omit<CodingSubmissionRecord, 'id' | 'submittedAt'>) => void;
  addTask: (task: Omit<PlannerTask, 'id'>) => void;
  toggleTask: (taskId: string) => void;
  deleteTask: (taskId: string) => void;
  addTimetableSlot: (slot: Omit<TimetableSlot, 'id'>) => void;
  deleteTimetableSlot: (slotId: string) => void;
  addGoal: (goal: Omit<LearningGoal, 'id'>) => void;
  incrementGoal: (goalId: string, delta: number) => void;
  deleteGoal: (goalId: string) => void;
}

const LearningContext = createContext<LearningContextType | undefined>(undefined);

export function LearningProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, token } = useAuth();
  const storageKey = `${STORAGE_PREFIX}${user?._id || 'guest'}`;

  const [progress, setProgress] = useState<LearningProgressState>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_PREFIX}guest`);
      if (saved) return { ...DEFAULT_PROGRESS, ...JSON.parse(saved) };
    } catch {
      // ignore
    }
    return DEFAULT_PROGRESS;
  });

  // Load progress when user changes
  useEffect(() => {
    let active = true;
    async function load() {
      let localData = DEFAULT_PROGRESS;
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) localData = { ...DEFAULT_PROGRESS, ...JSON.parse(raw) };
      } catch {
        // ignore
      }
      if (active) setProgress(localData);

      if (isAuthenticated && token && !token.startsWith('demo-local-token')) {
        if (isSupabaseConfigured && supabase && user?._id) {
          try {
            const { data: sbRow } = await supabase
              .from('student_progress')
              .select('progress')
              .eq('user_id', user._id)
              .maybeSingle();
            if (active && sbRow?.progress) {
              const merged = { ...DEFAULT_PROGRESS, ...(sbRow.progress as Partial<LearningProgressState>) };
              setProgress(merged);
              localStorage.setItem(storageKey, JSON.stringify(merged));
              return;
            }
          } catch {
            // fallback to backend API
          }
        }
        try {
          const res = await api.get('/users/progress');
          if (active && res.data?.data) {
            const merged = { ...DEFAULT_PROGRESS, ...res.data.data };
            setProgress(merged);
            localStorage.setItem(storageKey, JSON.stringify(merged));
          }
        } catch {
          // keep local data if offline
        }
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [storageKey, isAuthenticated, token, user?._id]);

  const persist = useCallback(
    (updater: (prev: LearningProgressState) => LearningProgressState) => {
      setProgress((prev) => {
        const next = updater(prev);
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // ignore quota error
        }
        if (isAuthenticated && token && !token.startsWith('demo-local-token')) {
          if (isSupabaseConfigured && supabase && user?._id) {
            supabase
              .from('student_progress')
              .upsert(
                {
                  user_id: user._id,
                  progress: next,
                  updated_at: new Date().toISOString(),
                },
                { onConflict: 'user_id' }
              )
              .then(() => {}, () => {});
          }
          api.put('/users/progress', next).catch(() => {
            // ignore offline sync errors
          });
        }
        return next;
      });
    },
    [storageKey, isAuthenticated, token, user?._id]
  );

  const enrollInCourse = useCallback(
    (courseId: string) => {
      persist((prev) => {
        if (prev.enrolledCourses.includes(courseId)) return prev;
        return { ...prev, enrolledCourses: [...prev.enrolledCourses, courseId] };
      });
    },
    [persist]
  );

  const toggleLessonComplete = useCallback(
    (courseId: string, lessonId: string) => {
      persist((prev) => {
        const current = prev.completedLessons[courseId] || [];
        const exists = current.includes(lessonId);
        const updated = exists ? current.filter((id) => id !== lessonId) : [...current, lessonId];
        const enrolled = prev.enrolledCourses.includes(courseId)
          ? prev.enrolledCourses
          : [...prev.enrolledCourses, courseId];
        return {
          ...prev,
          enrolledCourses: enrolled,
          completedLessons: { ...prev.completedLessons, [courseId]: updated },
        };
      });
    },
    [persist]
  );

  const markLessonComplete = useCallback(
    (courseId: string, lessonId: string) => {
      persist((prev) => {
        const current = prev.completedLessons[courseId] || [];
        if (current.includes(lessonId)) return prev;
        const enrolled = prev.enrolledCourses.includes(courseId)
          ? prev.enrolledCourses
          : [...prev.enrolledCourses, courseId];
        return {
          ...prev,
          enrolledCourses: enrolled,
          completedLessons: { ...prev.completedLessons, [courseId]: [...current, lessonId] },
        };
      });
    },
    [persist]
  );

  const toggleSaveCourse = useCallback(
    (courseId: string) => {
      persist((prev) => {
        const exists = prev.savedCourses.includes(courseId);
        return {
          ...prev,
          savedCourses: exists
            ? prev.savedCourses.filter((id) => id !== courseId)
            : [...prev.savedCourses, courseId],
        };
      });
    },
    [persist]
  );

  const toggleSaveOpportunity = useCallback(
    (oppId: string) => {
      persist((prev) => {
        const exists = prev.savedOpportunities.includes(oppId);
        return {
          ...prev,
          savedOpportunities: exists
            ? prev.savedOpportunities.filter((id) => id !== oppId)
            : [...prev.savedOpportunities, oppId],
        };
      });
    },
    [persist]
  );

  const recordQuizAttempt = useCallback(
    async (attemptInput: Omit<SavedQuizAttempt, '_id' | 'completedAt'>) => {
      const localAttempt: SavedQuizAttempt = {
        ...attemptInput,
        _id: `att-${Date.now()}`,
        completedAt: new Date().toISOString(),
      };
      persist((prev) => ({
        ...prev,
        quizAttempts: [localAttempt, ...prev.quizAttempts].slice(0, 100),
      }));

      if (isAuthenticated && token && !token.startsWith('demo-local-token')) {
        if (isSupabaseConfigured && supabase && user?._id) {
          try {
            const { data: sbRow } = await supabase
              .from('student_progress')
              .select('progress')
              .eq('user_id', user._id)
              .maybeSingle();
            if (active && sbRow?.progress) {
              const merged = { ...DEFAULT_PROGRESS, ...(sbRow.progress as Partial<LearningProgressState>) };
              setProgress(merged);
              localStorage.setItem(storageKey, JSON.stringify(merged));
              return;
            }
          } catch {
            // fallback to backend API
          }
        }
        try {
          await api.post('/quizzes/attempts', attemptInput);
        } catch {
          // already saved locally
        }
      }
    },
    [persist, isAuthenticated, token]
  );

  const recordCodingSubmission = useCallback(
    (submissionInput: Omit<CodingSubmissionRecord, 'id' | 'submittedAt'>) => {
      const entry: CodingSubmissionRecord = {
        ...submissionInput,
        id: `sub-${Date.now()}`,
        submittedAt: new Date().toISOString(),
      };
      persist((prev) => {
        const solved =
          submissionInput.status === 'Accepted' && !prev.solvedProblems.includes(submissionInput.problemId)
            ? [...prev.solvedProblems, submissionInput.problemId]
            : prev.solvedProblems;
        return {
          ...prev,
          solvedProblems: solved,
          codingSubmissions: [entry, ...prev.codingSubmissions].slice(0, 100),
        };
      });
    },
    [persist]
  );

  const addTask = useCallback(
    (task: Omit<PlannerTask, 'id'>) => {
      persist((prev) => ({
        ...prev,
        tasks: [{ ...task, id: `task-${Date.now()}` }, ...prev.tasks],
      }));
    },
    [persist]
  );

  const toggleTask = useCallback(
    (taskId: string) => {
      persist((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, isCompleted: !t.isCompleted } : t)),
      }));
    },
    [persist]
  );

  const deleteTask = useCallback(
    (taskId: string) => {
      persist((prev) => ({
        ...prev,
        tasks: prev.tasks.filter((t) => t.id !== taskId),
      }));
    },
    [persist]
  );

  const addTimetableSlot = useCallback(
    (slot: Omit<TimetableSlot, 'id'>) => {
      persist((prev) => ({
        ...prev,
        timetable: [...prev.timetable, { ...slot, id: `tt-${Date.now()}` }],
      }));
    },
    [persist]
  );

  const deleteTimetableSlot = useCallback(
    (slotId: string) => {
      persist((prev) => ({
        ...prev,
        timetable: prev.timetable.filter((s) => s.id !== slotId),
      }));
    },
    [persist]
  );

  const addGoal = useCallback(
    (goal: Omit<LearningGoal, 'id'>) => {
      persist((prev) => ({
        ...prev,
        learningGoals: [...prev.learningGoals, { ...goal, id: `goal-${Date.now()}` }],
      }));
    },
    [persist]
  );

  const incrementGoal = useCallback(
    (goalId: string, delta: number) => {
      persist((prev) => ({
        ...prev,
        learningGoals: prev.learningGoals.map((g) =>
          g.id === goalId ? { ...g, current: Math.max(0, Math.min(g.target, g.current + delta)) } : g
        ),
      }));
    },
    [persist]
  );

  const deleteGoal = useCallback(
    (goalId: string) => {
      persist((prev) => ({
        ...prev,
        learningGoals: prev.learningGoals.filter((g) => g.id !== goalId),
      }));
    },
    [persist]
  );

  return (
    <LearningContext.Provider
      value={{
        progress,
        enrollInCourse,
        toggleLessonComplete,
        markLessonComplete,
        toggleSaveCourse,
        toggleSaveOpportunity,
        recordQuizAttempt,
        recordCodingSubmission,
        addTask,
        toggleTask,
        deleteTask,
        addTimetableSlot,
        deleteTimetableSlot,
        addGoal,
        incrementGoal,
        deleteGoal,
      }}
    >
      {children}
    </LearningContext.Provider>
  );
}

export function useLearning() {
  const ctx = useContext(LearningContext);
  if (!ctx) throw new Error('useLearning must be used inside LearningProvider');
  return ctx;
}
