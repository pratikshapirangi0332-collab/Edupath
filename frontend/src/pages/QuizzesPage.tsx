import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Brain, Timer, Trophy, Star, ChevronRight, BarChart2,
  Target, Sparkles, History
} from 'lucide-react';
import { Badge, Card, EmptyState } from '../components/ui/Card';
import { QUIZ_CATEGORIES } from '../constants';
import {
  QUIZZES_DATA,
  getDailyChallengeQuiz,
  SAMPLE_LEADERBOARD,
  type LeaderboardEntry,
} from '../data/quizzesData';
import { useLearning } from '../contexts/LearningContext';
import api from '../lib/api';

const diffColors: Record<string, 'success' | 'warning' | 'danger'> = {
  easy: 'success',
  medium: 'warning',
  hard: 'danger',
};

const diffLabels: Record<string, string> = {
  easy: 'Beginner (Easy)',
  medium: 'Intermediate (Medium)',
  hard: 'Advanced (Hard)',
};

export default function QuizzesPage() {
  const [selectedCat, setSelectedCat] = useState('');
  const [selectedDiff, setSelectedDiff] = useState('');
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(SAMPLE_LEADERBOARD);
  const [hasRealLeaderboard, setHasRealLeaderboard] = useState(false);

  const { progress } = useLearning();
  const dailyQuiz = useMemo(() => getDailyChallengeQuiz(), []);

  useEffect(() => {
    let active = true;
    api
      .get('/quizzes/leaderboard')
      .then((res) => {
        if (active && res.data?.data?.hasRealData) {
          setLeaderboard(res.data.data.entries);
          setHasRealLeaderboard(true);
        }
      })
      .catch(() => {
        // Keep clearly labelled sample leaderboard if backend is offline
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = QUIZZES_DATA.filter((q) => {
    const matchCat = !selectedCat || q.category === selectedCat;
    const matchDiff = !selectedDiff || q.difficulty === selectedDiff;
    return matchCat && matchDiff;
  });

  // Real student performance metrics
  const attempts = progress.quizAttempts;
  const quizzesTaken = attempts.length;
  const avgScore =
    quizzesTaken > 0
      ? Math.round(attempts.reduce((sum, a) => sum + a.percentage, 0) / quizzesTaken)
      : 0;

  let bestStreak = 0;
  let curStreak = 0;
  for (let i = attempts.length - 1; i >= 0; i--) {
    if (attempts[i].passed) {
      curStreak += 1;
      if (curStreak > bestStreak) bestStreak = curStreak;
    } else {
      curStreak = 0;
    }
  }

  const subjectStats = useMemo(() => {
    const map = new Map<string, { total: number; sum: number }>();
    for (const a of attempts) {
      const prev = map.get(a.category) || { total: 0, sum: 0 };
      map.set(a.category, { total: prev.total + 1, sum: prev.sum + a.percentage });
    }
    return Array.from(map.entries()).map(([category, v]) => ({
      category,
      attempts: v.total,
      avg: Math.round(v.sum / v.total),
    }));
  }, [attempts]);

  return (
    <div className="pt-16 min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="bg-gradient-to-br from-slate-900 via-accent-950 to-primary-950 py-14 px-4 border-b border-slate-800">
        <div className="max-w-7xl mx-auto text-center text-white">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-4 py-1.5 text-xs font-semibold text-secondary-300 mb-4">
            <Brain className="w-4 h-4" /> Timed Engineering Assessments
          </div>
          <h1 className="text-4xl sm:text-5xl font-black mb-3">Practice & Assess Your Knowledge</h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto">
            Test your knowledge across subjects with timed, scored quizzes. Track your progress and improve your skills.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid lg:grid-cols-4 gap-8">
          {/* Sidebar */}
          <div className="space-y-6">
            {/* Daily challenge */}
            <div className="bg-gradient-to-br from-primary-600 via-primary-700 to-accent-600 rounded-2xl p-5 text-white shadow-glow">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Target className="w-5 h-5 text-secondary-300" />
                  <span className="font-bold text-sm">Daily Challenge</span>
                </div>
                <span className="badge bg-white/20 text-white capitalize text-[11px]">
                  {dailyQuiz.difficulty}
                </span>
              </div>
              <div className="text-xs text-primary-100 mb-1">Today’s Topic: {dailyQuiz.category}</div>
              <h3 className="font-bold text-base mb-2">{dailyQuiz.title}</h3>
              <div className="flex items-center gap-3 text-xs text-white/80 mb-4">
                <span>{dailyQuiz.questions.length} Questions</span>
                <span>· {dailyQuiz.timeLimit} min</span>
              </div>
              <Link
                to={`/quizzes/${dailyQuiz.id}`}
                className="inline-flex items-center justify-center gap-2 bg-white text-primary-700 hover:bg-primary-50 font-semibold text-xs py-2.5 px-4 rounded-xl w-full transition-colors"
              >
                <Sparkles className="w-4 h-4" /> Start Challenge
              </Link>
            </div>

            {/* Categories */}
            <Card>
              <h3 className="font-bold text-slate-900 dark:text-white mb-3">Quiz Categories</h3>
              <div className="space-y-1">
                <button
                  onClick={() => setSelectedCat('')}
                  className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-all ${
                    !selectedCat
                      ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 font-semibold'
                      : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                  }`}
                >
                  All Categories ({QUIZZES_DATA.length})
                </button>
                {QUIZ_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCat(cat === selectedCat ? '' : cat)}
                    className={`w-full text-left px-3 py-2 text-sm rounded-lg transition-all ${
                      cat === selectedCat
                        ? 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-400 font-semibold'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </Card>

            {/* Leaderboard */}
            <Card>
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-yellow-500" />
                  <h3 className="font-bold text-slate-900 dark:text-white">Top Students</h3>
                </div>
                <Badge variant={hasRealLeaderboard ? 'success' : 'neutral'}>
                  {hasRealLeaderboard ? 'Live' : 'Sample'}
                </Badge>
              </div>
              <p className="text-[11px] text-slate-500 mb-4">
                {hasRealLeaderboard
                  ? 'Rankings computed from stored student quiz attempts.'
                  : 'Sample leaderboard data. Sign in & complete quizzes to record real scores.'}
              </p>
              <div className="space-y-3">
                {leaderboard.map((student) => (
                  <div key={`${student.rank}-${student.name}`} className="flex items-center gap-3">
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                        student.rank === 1
                          ? 'bg-yellow-400 text-slate-900'
                          : student.rank === 2
                          ? 'bg-slate-300 text-slate-900'
                          : student.rank === 3
                          ? 'bg-amber-600 text-white'
                          : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {student.rank}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">{student.name}</div>
                      <div className="text-xs text-slate-500">
                        {student.branch} · {student.points} pts
                      </div>
                    </div>
                    <div className="text-xs text-orange-500 font-medium">{student.streak}🔥</div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          {/* Main content */}
          <div className="lg:col-span-3 space-y-6">
            {/* Student Performance Stats */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Quizzes Taken', value: String(quizzesTaken), icon: BarChart2, color: 'text-primary-600' },
                { label: 'Average Score', value: quizzesTaken ? `${avgScore}%` : '—', icon: Star, color: 'text-yellow-500' },
                { label: 'Best Pass Streak', value: `${bestStreak} 🔥`, icon: Target, color: 'text-orange-500' },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="card p-4 text-center">
                  <Icon className={`w-6 h-6 ${color} mx-auto mb-1`} />
                  <div className="text-xl font-bold text-slate-900 dark:text-white">{value}</div>
                  <div className="text-xs text-slate-500">{label}</div>
                </div>
              ))}
            </div>

            {/* Difficulty filter */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {['', 'easy', 'medium', 'hard'].map((diff) => (
                  <button
                    key={diff || 'all'}
                    onClick={() => setSelectedDiff(diff)}
                    className={`px-4 py-1.5 text-sm rounded-full border font-medium transition-all ${
                      diff === selectedDiff
                        ? 'bg-primary-600 text-white border-primary-600'
                        : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-primary-400'
                    }`}
                  >
                    {diff ? diffLabels[diff] : 'All Levels'}
                  </button>
                ))}
              </div>
              <span className="text-xs text-slate-500">Sorted: Most Recently Added</span>
            </div>

            {/* Quiz list */}
            {filtered.length === 0 ? (
              <EmptyState
                icon={<Brain className="w-8 h-8" />}
                title="No quizzes found"
                description="Try clearing category or difficulty filters"
                action={
                  <button
                    onClick={() => {
                      setSelectedCat('');
                      setSelectedDiff('');
                    }}
                    className="btn-primary text-sm"
                  >
                    Show All Quizzes
                  </button>
                }
              />
            ) : (
              <div className="space-y-4">
                {filtered.map((quiz) => {
                  const quizAttempts = attempts.filter((a) => a.quizId === quiz.id);
                  const userBest =
                    quizAttempts.length > 0
                      ? Math.max(...quizAttempts.map((a) => a.percentage))
                      : null;

                  return (
                    <div key={quiz.id} className="card-hover group p-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-start gap-4">
                          <div className="w-12 h-12 bg-gradient-to-br from-primary-100 to-accent-100 dark:from-primary-900/30 dark:to-accent-900/30 rounded-xl flex items-center justify-center flex-shrink-0">
                            <Brain className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <h3 className="font-bold text-slate-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                                {quiz.title}
                              </h3>
                              <Badge variant={diffColors[quiz.difficulty]}>{quiz.difficulty}</Badge>
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">{quiz.description}</p>
                            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                              <span className="badge-primary">{quiz.category}</span>
                              <span className="flex items-center gap-1">
                                <Brain className="w-3.5 h-3.5" /> {quiz.questions.length} Questions
                              </span>
                              <span className="flex items-center gap-1">
                                <Timer className="w-3.5 h-3.5" /> {quiz.timeLimit} min
                              </span>
                              <span>Added {quiz.addedAt}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                          <div className="text-right">
                            {userBest !== null ? (
                              <div className="text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                                Your Best: {userBest}%
                              </div>
                            ) : (
                              <div className="text-xs text-slate-400">Not attempted</div>
                            )}
                          </div>
                          <Link to={`/quizzes/${quiz.id}`} className="btn-primary text-xs py-2 px-4">
                            Start Quiz <ChevronRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Recent Attempts & Subject Progress */}
            {attempts.length > 0 && (
              <div className="grid md:grid-cols-2 gap-6 pt-2">
                <Card>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <History className="w-4 h-4 text-primary-600" /> Recent Quiz Attempts
                  </h3>
                  <div className="space-y-3">
                    {attempts.slice(0, 5).map((att) => (
                      <div key={att._id} className="flex items-center justify-between text-sm border-b border-slate-100 dark:border-slate-700 pb-2 last:border-0">
                        <div className="min-w-0 pr-2">
                          <div className="font-medium text-slate-900 dark:text-white truncate">{att.quizTitle}</div>
                          <div className="text-xs text-slate-500">
                            {att.score}/{att.totalQuestions} correct · {new Date(att.completedAt).toLocaleDateString()}
                          </div>
                        </div>
                        <Badge variant={att.passed ? 'success' : 'warning'}>{att.percentage}%</Badge>
                      </div>
                    ))}
                  </div>
                </Card>

                <Card>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-secondary-500" /> Subject-wise Progress
                  </h3>
                  <div className="space-y-3">
                    {subjectStats.map((s) => (
                      <div key={s.category}>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-medium text-slate-800 dark:text-slate-200">{s.category}</span>
                          <span className="text-slate-500">
                            {s.avg}% avg ({s.attempts} attempt{s.attempts > 1 ? 's' : ''})
                          </span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${s.avg}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
