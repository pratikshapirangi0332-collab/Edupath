import { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, Timer, ChevronLeft, ChevronRight, CheckCircle2,
  XCircle, RotateCcw, Flag, Award, AlertTriangle, Brain, RefreshCw
} from 'lucide-react';
import { QUIZZES_DATA, type QuizQuestionItem } from '../data/quizzesData';
import { COURSES_DATA } from '../data/coursesData';
import { useLearning } from '../contexts/LearningContext';
import { useAuth } from '../contexts/AuthContext';
import { phpApi } from '../lib/api';
import { Badge, Card, Modal } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { shuffleArray } from '../lib/utils';
import toast from 'react-hot-toast';

const SERVED_KEY_PREFIX = 'edupath_served_q_v1_';
const ROUND_SIZE = 10;

function shuffleQuestionOptions(q: QuizQuestionItem): QuizQuestionItem {
  const indexed = q.options.map((text, idx) => ({ text, isCorrect: idx === q.correctAnswer }));
  const mixed = shuffleArray(indexed);
  return {
    ...q,
    options: mixed.map((m) => m.text),
    correctAnswer: mixed.findIndex((m) => m.isCorrect),
  };
}

function selectFreshQuestions(
  pool: QuizQuestionItem[],
  storageKey: string,
  count: number
): QuizQuestionItem[] {
  let servedIds: string[] = [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) servedIds = JSON.parse(raw);
  } catch {
    servedIds = [];
  }

  const unseen = pool.filter((q) => !servedIds.includes(q.id));
  let chosen: QuizQuestionItem[] = [];

  if (unseen.length >= count) {
    chosen = shuffleArray(unseen).slice(0, count);
  } else {
    const remainingNeeded = count - unseen.length;
    const seenPool = shuffleArray(pool.filter((q) => servedIds.includes(q.id)));
    chosen = [...shuffleArray(unseen), ...seenPool.slice(0, remainingNeeded)];
    // Reset cycle if we exhausted unseen questions
    servedIds = [];
  }

  const updatedServed = Array.from(new Set([...servedIds, ...chosen.map((q) => q.id)]));
  try {
    localStorage.setItem(storageKey, JSON.stringify(updatedServed));
  } catch {
    // ignore storage quota errors
  }

  return chosen.map(shuffleQuestionOptions);
}

export default function QuizPlayerPage() {
  const { id } = useParams<{ id: string }>();
  const quiz = QUIZZES_DATA.find((q) => q.id === id);
  const { user } = useAuth();
  const { progress, recordQuizAttempt } = useLearning();

  const servedKey = `${SERVED_KEY_PREFIX}${user?._id || 'guest'}_${quiz?.id || 'none'}`;

  // Question pool for this quiz (supports Refresh Questions without repeating recently served IDs)
  const questionPool = useMemo(() => {
    if (!quiz) return [];
    const sameCategoryExtra = QUIZZES_DATA.filter(
      (q) => q.id !== quiz.id && (q.category === quiz.category || q.difficulty === quiz.difficulty)
    ).flatMap((q) => q.questions);
    // Prioritize this quiz's own bank; append same-category questions if bank <= ROUND_SIZE
    return quiz.questions.length > ROUND_SIZE
      ? quiz.questions
      : [...quiz.questions, ...sameCategoryExtra.slice(0, 10)];
  }, [quiz]);

  const roundLength = quiz ? Math.min(ROUND_SIZE, questionPool.length) : 10;

  const [activeQuestions, setActiveQuestions] = useState<QuizQuestionItem[]>(() =>
    quiz ? selectFreshQuestions(questionPool, servedKey, Math.min(ROUND_SIZE, questionPool.length)) : []
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flagged, setFlagged] = useState<string[]>([]);
  const [secondsLeft, setSecondsLeft] = useState(() => (quiz ? quiz.timeLimit * 60 : 1200));
  const [submitted, setSubmitted] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefreshQuestions = () => {
    if (!quiz || isRefreshing) return;
    setIsRefreshing(true);
    setTimeout(() => {
      const fresh = selectFreshQuestions(questionPool, servedKey, roundLength);
      setActiveQuestions(fresh);
      setCurrentIndex(0);
      setAnswers({});
      setFlagged([]);
      setSubmitted(false);
      setShowReviewModal(false);
      setSecondsLeft(quiz.timeLimit * 60);
      setIsRefreshing(false);
      toast.success('Loaded a fresh set of questions! Saved quiz history preserved.');
    }, 350);
  };

  const handleSubmit = useCallback(
    async (autoSubmitted = false) => {
      if (!quiz || submitted || activeQuestions.length === 0) return;
      setSubmitted(true);
      setShowReviewModal(false);

      const correctCount = activeQuestions.reduce((acc, q) => {
        return answers[q.id] === q.correctAnswer ? acc + 1 : acc;
      }, 0);

      const percentage = Math.round((correctCount / activeQuestions.length) * 100);
      const timeTakenSeconds = Math.max(1, quiz.timeLimit * 60 - secondsLeft);
      const passed = percentage >= 60;

      await recordQuizAttempt({
        quizId: quiz.id,
        quizTitle: quiz.title,
        category: quiz.category,
        score: correctCount,
        totalQuestions: activeQuestions.length,
        percentage,
        timeTakenSeconds,
        passed,
      });

      if (passed) {
        const completedCourses = COURSES_DATA.flatMap((course) => {
          const totalLessons = course.modules.reduce((count, module) => count + module.lessons.length, 0);
          const completedLessons = progress.completedLessons[course.id] || [];
          return totalLessons > 0 && completedLessons.length >= totalLessons
            ? [{ course, totalLessons, completedLessons: completedLessons.length }]
            : [];
        });

        const certificateRequests = [
          phpApi.post('/certificates/issue', {
            itemType: 'quiz',
            quizId: quiz.id,
            quizTitle: quiz.title,
            quizScore: percentage,
            passingScore: 60,
          }),
          ...completedCourses.map(({ course, totalLessons, completedLessons }) =>
            phpApi.post('/certificates/issue', {
              itemType: 'course',
              courseId: course.id,
              courseTitle: course.title,
              completedLessons,
              totalLessons,
            })
          ),
        ];
        const certificateResults = await Promise.allSettled(certificateRequests);
        if (certificateResults.some((result) => result.status === 'rejected')) {
          toast.error('Some certificates could not be issued. You can retry from My Certificates.');
        } else {
          toast.success('Your quiz certificate is ready in My Certificates.');
        }
      }

      if (autoSubmitted) {
        toast('Time expired — your quiz was automatically submitted!', { icon: '⏱️' });
      } else {
        toast.success(`Quiz submitted! You scored ${percentage}%`);
      }
    },
    [quiz, submitted, activeQuestions, answers, secondsLeft, progress.completedLessons, recordQuizAttempt]
  );

  // Countdown timer
  useEffect(() => {
    if (!quiz || submitted || isRefreshing) return;
    if (secondsLeft <= 0) {
      handleSubmit(true);
      return;
    }
    const timer = setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [quiz, submitted, isRefreshing, secondsLeft, handleSubmit]);

  if (!quiz) {
    return (
      <div className="pt-28 min-h-screen bg-slate-50 dark:bg-slate-950 px-4">
        <div className="max-w-xl mx-auto card p-8 text-center">
          <Brain className="w-12 h-12 text-slate-400 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Quiz not found</h1>
          <Link to="/quizzes" className="btn-primary mt-4">
            Back to Quizzes
          </Link>
        </div>
      </div>
    );
  }

  const totalQ = activeQuestions.length;
  const currentQ = activeQuestions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const minutes = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const toggleFlag = (qId: string) => {
    setFlagged((prev) => (prev.includes(qId) ? prev.filter((x) => x !== qId) : [...prev, qId]));
  };

  const retrySameSet = () => {
    setAnswers({});
    setFlagged([]);
    setCurrentIndex(0);
    setSecondsLeft(quiz.timeLimit * 60);
    setSubmitted(false);
    setShowReviewModal(false);
  };

  if (submitted) {
    const correctCount = activeQuestions.reduce(
      (acc, q) => (answers[q.id] === q.correctAnswer ? acc + 1 : acc),
      0
    );
    const percentage = totalQ > 0 ? Math.round((correctCount / totalQ) * 100) : 0;
    const passed = percentage >= 60;
    const elapsedSec = Math.max(1, quiz.timeLimit * 60 - secondsLeft);

    return (
      <div className="pt-20 min-h-screen bg-slate-50 dark:bg-slate-950 pb-16 px-4">
        <div className="max-w-4xl mx-auto space-y-6">
          <Link to="/quizzes" className="inline-flex items-center gap-1.5 text-sm text-primary-600 font-medium hover:underline">
            <ArrowLeft className="w-4 h-4" /> Back to Practice Quizzes
          </Link>

          <Card className="text-center p-8">
            <div className={`w-16 h-16 rounded-2xl mx-auto mb-4 flex items-center justify-center ${passed ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600' : 'bg-amber-100 dark:bg-amber-900/30 text-amber-600'}`}>
              <Award className="w-8 h-8" />
            </div>
            <Badge variant={passed ? 'success' : 'warning'} className="mb-3">
              {passed ? 'Passed Assessment' : 'Keep Practicing'}
            </Badge>
            <h1 className="text-3xl font-black text-slate-900 dark:text-white mb-2">{quiz.title}</h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm mb-6">
              Completed in {Math.floor(elapsedSec / 60)}m {elapsedSec % 60}s
            </p>

            <div className="grid grid-cols-3 gap-4 max-w-lg mx-auto mb-6">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900">
                <div className="text-2xl font-black text-primary-600">{percentage}%</div>
                <div className="text-xs text-slate-500">Score</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900">
                <div className="text-2xl font-black text-emerald-600">
                  {correctCount}/{totalQ}
                </div>
                <div className="text-xs text-slate-500">Correct</div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900">
                <div className="text-2xl font-black text-red-500">{totalQ - correctCount}</div>
                <div className="text-xs text-slate-500">Incorrect / Skipped</div>
              </div>
            </div>

            <div className="flex flex-wrap justify-center gap-3">
              <Button variant="secondary" onClick={handleRefreshQuestions} leftIcon={<RefreshCw className="w-4 h-4" />}>
                Refresh Questions (New Set)
              </Button>
              <Button onClick={retrySameSet} leftIcon={<RotateCcw className="w-4 h-4" />}>
                Retry Same Set
              </Button>
              <Link to="/quizzes" className="btn-outline">
                Browse Quizzes
              </Link>
            </div>
          </Card>

          <Card>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6">
              Detailed Answer Review & Explanations
            </h2>
            <div className="space-y-5">
              {activeQuestions.map((q, idx) => {
                const picked = answers[q.id];
                const isCorrect = picked === q.correctAnswer;
                return (
                  <div key={q.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="font-semibold text-slate-900 dark:text-white text-sm">
                        <span className="text-primary-600 mr-1.5">Q{idx + 1}.</span>
                        {q.question}
                      </div>
                      {isCorrect ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-500 shrink-0" />
                      )}
                    </div>
                    <div className="space-y-1.5 mb-3">
                      {q.options.map((opt, optIdx) => {
                        const isRightOpt = optIdx === q.correctAnswer;
                        const isUserOpt = optIdx === picked;
                        let cls = 'text-slate-600 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/40';
                        if (isRightOpt) cls = 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-300 font-semibold border border-emerald-300 dark:border-emerald-700';
                        else if (isUserOpt) cls = 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 border border-red-300 dark:border-red-700';
                        return (
                          <div key={opt} className={`px-3 py-2 rounded-lg text-xs ${cls}`}>
                            {String.fromCharCode(65 + optIdx)}. {opt}
                            {isRightOpt && ' ✓ (Correct)'}
                            {isUserOpt && !isRightOpt && ' ✗ (Your Answer)'}
                          </div>
                        );
                      })}
                    </div>
                    <div className="text-xs text-slate-600 dark:text-slate-300 bg-primary-50/60 dark:bg-primary-900/20 p-3 rounded-lg">
                      <strong>Explanation:</strong> {q.explanation}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="pt-20 min-h-screen bg-slate-50 dark:bg-slate-950 pb-16 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Top Bar with Prominent Refresh Questions Button */}
        <div className="card p-4 mb-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/quizzes" className="btn-ghost p-2" aria-label="Exit quiz">
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <h1 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg">{quiz.title}</h1>
              <div className="text-xs text-slate-500">
                {quiz.category} · {quiz.difficulty.toUpperCase()} · {answeredCount}/{totalQ} answered
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefreshQuestions}
              isLoading={isRefreshing}
              leftIcon={<RefreshCw className="w-4 h-4" />}
            >
              Refresh Questions
            </Button>

            <div
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl font-mono font-bold text-sm ${
                secondsLeft < 60
                  ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 animate-pulse'
                  : 'bg-primary-50 text-primary-700 dark:bg-primary-900/30 dark:text-primary-300'
              }`}
            >
              <Timer className="w-4 h-4" />
              {timeFormatted}
            </div>

            <Button variant="primary" size="sm" onClick={() => setShowReviewModal(true)}>
              Review & Submit
            </Button>
          </div>
        </div>

        {isRefreshing ? (
          <Card className="p-16 text-center">
            <RefreshCw className="w-10 h-10 text-primary-600 animate-spin mx-auto mb-3" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Loading a fresh set of questions...
            </p>
          </Card>
        ) : (
          currentQ && (
            <div className="grid lg:grid-cols-4 gap-6">
              {/* Question Card */}
              <div className="lg:col-span-3 space-y-6">
                <Card className="p-6 sm:p-8">
                  <div className="flex items-center justify-between mb-6">
                    <span className="badge-primary">
                      Question {currentIndex + 1} of {totalQ}
                    </span>
                    <button
                      onClick={() => toggleFlag(currentQ.id)}
                      className={`inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border transition-colors ${
                        flagged.includes(currentQ.id)
                          ? 'bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-900/20 dark:text-amber-300'
                          : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:border-amber-300'
                      }`}
                    >
                      <Flag className="w-3.5 h-3.5" />
                      {flagged.includes(currentQ.id) ? 'Flagged' : 'Flag for review'}
                    </button>
                  </div>

                  <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white mb-6 leading-snug">
                    {currentQ.question}
                  </h2>

                  <div className="space-y-3">
                    {currentQ.options.map((opt, idx) => {
                      const selected = answers[currentQ.id] === idx;
                      return (
                        <button
                          key={`${currentQ.id}-${idx}`}
                          onClick={() => setAnswers((prev) => ({ ...prev, [currentQ.id]: idx }))}
                          className={`w-full text-left p-4 rounded-xl border-2 transition-all flex items-center gap-3 ${
                            selected
                              ? 'border-primary-600 bg-primary-50 dark:bg-primary-900/25 text-primary-900 dark:text-primary-200 font-semibold'
                              : 'border-slate-200 dark:border-slate-700 hover:border-primary-300 text-slate-700 dark:text-slate-200'
                          }`}
                        >
                          <span
                            className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold shrink-0 ${
                              selected
                                ? 'bg-primary-600 text-white'
                                : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span className="text-sm sm:text-base">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-100 dark:border-slate-700">
                    <Button
                      variant="outline"
                      disabled={currentIndex === 0}
                      onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
                      leftIcon={<ChevronLeft className="w-4 h-4" />}
                    >
                      Previous
                    </Button>

                    {currentIndex < totalQ - 1 ? (
                      <Button
                        variant="primary"
                        onClick={() => setCurrentIndex((i) => Math.min(totalQ - 1, i + 1))}
                        rightIcon={<ChevronRight className="w-4 h-4" />}
                      >
                        Next Question
                      </Button>
                    ) : (
                      <Button variant="secondary" onClick={() => setShowReviewModal(true)}>
                        Review & Finish
                      </Button>
                    )}
                  </div>
                </Card>
              </div>

              {/* Question Palette */}
              <Card>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-3">Question Navigator</h3>
                <div className="grid grid-cols-5 gap-2 mb-5">
                  {activeQuestions.map((q, idx) => {
                    const isCurrent = idx === currentIndex;
                    const isAnswered = answers[q.id] !== undefined;
                    const isFlagged = flagged.includes(q.id);

                    let style = 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300';
                    if (isAnswered) style = 'bg-emerald-500 text-white';
                    if (isFlagged) style = 'bg-amber-400 text-slate-900';
                    if (isCurrent) style += ' ring-2 ring-primary-600 ring-offset-2 dark:ring-offset-slate-800';

                    return (
                      <button
                        key={q.id}
                        onClick={() => setCurrentIndex(idx)}
                        className={`h-9 rounded-lg text-xs font-bold transition-all ${style}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-2 text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded bg-emerald-500" /> Answered ({answeredCount})
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded bg-slate-200 dark:bg-slate-700" /> Unanswered ({totalQ - answeredCount})
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded bg-amber-400" /> Flagged ({flagged.length})
                  </div>
                </div>
              </Card>
            </div>
          )
        )}
      </div>

      {/* Review Before Submission Modal */}
      <Modal
        isOpen={showReviewModal}
        onClose={() => setShowReviewModal(false)}
        title="Review Before Submission"
        size="md"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20">
              <div className="text-xl font-bold text-emerald-600">{answeredCount}</div>
              <div className="text-xs text-slate-600 dark:text-slate-400">Answered</div>
            </div>
            <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20">
              <div className="text-xl font-bold text-amber-600">{totalQ - answeredCount}</div>
              <div className="text-xs text-slate-600 dark:text-slate-400">Unanswered</div>
            </div>
          </div>

          {totalQ - answeredCount > 0 && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 text-amber-800 dark:text-amber-300 text-xs">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>You still have {totalQ - answeredCount} unanswered question(s).</span>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <Button variant="outline" className="flex-1" onClick={() => setShowReviewModal(false)}>
              Continue Quiz
            </Button>
            <Button variant="primary" className="flex-1" onClick={() => handleSubmit(false)}>
              Submit Quiz Now
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
