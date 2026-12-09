import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Compass, Lock, CheckCircle2, Play, BookOpen, Code2,
  Award, ExternalLink, Sparkles, ChevronRight
} from 'lucide-react';
import { JOURNEY_LEVELS, type JourneyLesson } from '../data/journeyData';
import { useLearning } from '../contexts/LearningContext';
import { Badge, Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import toast from 'react-hot-toast';

export default function JourneyPage() {
  const { progress, toggleLessonComplete } = useLearning();
  const journeyCourseKey = 'engineering-journey';
  const completedIds = progress.completedLessons[journeyCourseKey] || [];

  const levelStats = useMemo(() => {
    return JOURNEY_LEVELS.map((lvl) => {
      const done = lvl.lessons.filter((l) => completedIds.includes(l.id)).length;
      const pct = Math.round((done / lvl.lessons.length) * 100);
      return { id: lvl.id, done, total: lvl.lessons.length, pct };
    });
  }, [completedIds]);

  const unlockedMap: Record<string, boolean> = {
    beginner: true,
    intermediate: (levelStats[0]?.pct || 0) >= 60,
    advanced: (levelStats[1]?.pct || 0) >= 60,
  };

  const totalLessons = JOURNEY_LEVELS.reduce((s, l) => s + l.lessons.length, 0);
  const overallPct = Math.round((completedIds.length / totalLessons) * 100);

  // Resume learning: first incomplete unlocked lesson
  const nextIncompleteLesson = useMemo(() => {
    for (const lvl of JOURNEY_LEVELS) {
      if (!unlockedMap[lvl.id]) continue;
      const found = lvl.lessons.find((l) => !completedIds.includes(l.id));
      if (found) return { levelId: lvl.id, lesson: found };
    }
    return { levelId: 'beginner' as const, lesson: JOURNEY_LEVELS[0].lessons[0] };
  }, [completedIds, unlockedMap]);

  const [selectedLevelId, setSelectedLevelId] = useState<'beginner' | 'intermediate' | 'advanced'>(
    nextIncompleteLesson.levelId
  );
  const [selectedLessonId, setSelectedLessonId] = useState<string>(nextIncompleteLesson.lesson.id);
  const [quizChoice, setQuizChoice] = useState<number | null>(null);
  const [justCompletedId, setJustCompletedId] = useState<string | null>(null);

  const activeLevel = JOURNEY_LEVELS.find((l) => l.id === selectedLevelId) || JOURNEY_LEVELS[0];
  const activeLesson: JourneyLesson =
    activeLevel.lessons.find((l) => l.id === selectedLessonId) || activeLevel.lessons[0];

  const handleSelectLesson = (levelId: 'beginner' | 'intermediate' | 'advanced', lessonId: string) => {
    if (!unlockedMap[levelId]) {
      toast('Complete 60% of the previous level to unlock this level!', { icon: '🔒' });
      return;
    }
    setSelectedLevelId(levelId);
    setSelectedLessonId(lessonId);
    setQuizChoice(null);
  };

  const handleCompleteLesson = (lessonId: string) => {
    const alreadyDone = completedIds.includes(lessonId);
    const quizPassed = quizChoice === activeLesson.quiz.correctIndex;
    if (!alreadyDone && !quizPassed) {
      toast.error('Please answer the Short Concept Quiz below correctly first.');
      return;
    }
    toggleLessonComplete(journeyCourseKey, lessonId);
    if (!alreadyDone) {
      setJustCompletedId(lessonId);
      setTimeout(() => setJustCompletedId(null), 1500);
      toast.success('Lesson completed! Progress saved.');
    } else {
      toast('Marked incomplete');
    }
  };

  return (
    <div className="pt-16 min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="bg-gradient-to-br from-slate-950 via-primary-950 to-slate-900 py-12 px-4 text-white border-b border-slate-800">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-3.5 py-1 text-xs font-semibold text-secondary-300 mb-3">
                <Compass className="w-4 h-4" /> Step-by-Step Guided Path
              </div>
              <h1 className="text-3xl sm:text-4xl font-black mb-2">My Engineering Journey</h1>
              <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
                Three progressive levels designed to take you from zero programming experience to confident engineering mastery.
              </p>
            </div>

            <div className="bg-white/10 border border-white/15 rounded-2xl p-5 min-w-[260px]">
              <div className="flex justify-between text-xs text-slate-200 mb-2">
                <span>Overall Journey Progress</span>
                <span className="font-bold">{overallPct}%</span>
              </div>
              <div className="h-2.5 bg-white/15 rounded-full overflow-hidden mb-3">
                <div className="h-full bg-gradient-to-r from-secondary-400 to-primary-400 rounded-full transition-all duration-500" style={{ width: `${overallPct}%` }} />
              </div>
              <Button
                size="sm"
                variant="secondary"
                className="w-full text-xs"
                leftIcon={<Play className="w-3.5 h-3.5" />}
                onClick={() => handleSelectLesson(nextIncompleteLesson.levelId, nextIncompleteLesson.lesson.id)}
              >
                Resume Learning
              </Button>
            </div>
          </div>

          {/* 3 Level Cards + Badges */}
          <div className="grid md:grid-cols-3 gap-4 mt-8">
            {JOURNEY_LEVELS.map((lvl, idx) => {
              const st = levelStats[idx];
              const unlocked = unlockedMap[lvl.id];
              const active = selectedLevelId === lvl.id;
              const badgeEarned = st.pct === 100;

              return (
                <button
                  key={lvl.id}
                  onClick={() => handleSelectLesson(lvl.id, lvl.lessons[0].id)}
                  className={`text-left p-5 rounded-2xl border transition-all ${
                    active
                      ? 'bg-white/15 border-secondary-400 ring-2 ring-secondary-400/30'
                      : unlocked
                      ? 'bg-white/5 border-white/15 hover:bg-white/10'
                      : 'bg-slate-900/50 border-white/10 opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full bg-gradient-to-r ${lvl.color} text-white`}>
                      Level {lvl.number}
                    </span>
                    {badgeEarned ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                        <Award className="w-4 h-4" /> {lvl.badgeTitle}
                      </span>
                    ) : !unlocked ? (
                      <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                        <Lock className="w-3.5 h-3.5" /> Locked
                      </span>
                    ) : (
                      <span className="text-xs text-secondary-300 font-semibold">{st.pct}%</span>
                    )}
                  </div>
                  <h2 className="font-bold text-white text-base">{lvl.title}</h2>
                  <p className="text-xs text-slate-300 mt-1 mb-3">{unlocked ? lvl.subtitle : lvl.unlockRequirementText}</p>
                  <div className="h-1.5 bg-white/15 rounded-full overflow-hidden">
                    <div className="h-full bg-secondary-400 rounded-full transition-all" style={{ width: `${st.pct}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Level Lesson Workspace */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid lg:grid-cols-3 gap-8">
        {/* Left Sidebar: Level Lessons */}
        <Card className="h-fit">
          <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary-600" /> {activeLevel.title} Lessons
          </h3>
          <div className="space-y-2">
            {activeLevel.lessons.map((lesson, idx) => {
              const done = completedIds.includes(lesson.id);
              const isCurrent = activeLesson.id === lesson.id;
              return (
                <button
                  key={lesson.id}
                  onClick={() => handleSelectLesson(activeLevel.id, lesson.id)}
                  className={`w-full text-left p-3 rounded-xl border text-sm transition-all flex items-start gap-2.5 ${
                    isCurrent
                      ? 'bg-primary-50 dark:bg-primary-900/30 border-primary-400 text-primary-900 dark:text-primary-200 font-semibold'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                  ) : (
                    <span className="w-5 h-5 rounded-full bg-slate-200 dark:bg-slate-700 text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="leading-snug">{lesson.title}</div>
                    <div className="text-[11px] text-slate-500 font-normal mt-0.5">{lesson.topic}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Right Content: Lesson Details */}
        <div className="lg:col-span-2 space-y-6">
          <Card className={justCompletedId === activeLesson.id ? 'ring-2 ring-emerald-500 animate-scale-in' : ''}>
            <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
              <div>
                <Badge variant="primary" className="mb-2">{activeLesson.topic}</Badge>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{activeLesson.title}</h2>
              </div>
              <div className="flex flex-col items-end gap-1">
                <Button
                  variant={completedIds.includes(activeLesson.id) ? 'secondary' : 'primary'}
                  size="sm"
                  leftIcon={<CheckCircle2 className="w-4 h-4" />}
                  disabled={!completedIds.includes(activeLesson.id) && quizChoice !== activeLesson.quiz.correctIndex}
                  onClick={() => handleCompleteLesson(activeLesson.id)}
                >
                  {completedIds.includes(activeLesson.id) ? 'Completed' : 'Mark Lesson Completed'}
                </Button>
                {!completedIds.includes(activeLesson.id) && quizChoice !== activeLesson.quiz.correctIndex && (
                  <span className="text-[11px] text-slate-500 dark:text-slate-400">
                    Answer the Short Concept Quiz below to unlock
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1.5">Simple Explanation</h3>
                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">{activeLesson.explanation}</p>
              </div>

              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1.5 flex items-center gap-1.5">
                  <Code2 className="w-4 h-4 text-primary-600" /> Example
                </h3>
                <pre className="bg-slate-900 text-slate-100 rounded-xl p-4 text-xs sm:text-sm font-mono overflow-x-auto leading-relaxed">
                  <code>{activeLesson.example}</code>
                </pre>
              </div>

              <div className="p-4 rounded-xl bg-primary-50/70 dark:bg-primary-900/20 border border-primary-200/60 dark:border-primary-800/50">
                <h3 className="text-xs font-bold uppercase tracking-wider text-primary-700 dark:text-primary-300 mb-1">
                  Key Notes
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-200">{activeLesson.notes}</p>
              </div>

              <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-900/20 border border-emerald-200/60 dark:border-emerald-800/50">
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" /> Practice Task
                </h3>
                <p className="text-sm text-slate-700 dark:text-slate-200">{activeLesson.practiceTask}</p>
              </div>
            </div>
          </Card>

          {/* Short Lesson Quiz */}
          <Card>
            <h3 className="font-bold text-slate-900 dark:text-white mb-3">Short Concept Quiz</h3>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-4">{activeLesson.quiz.question}</p>
            <div className="space-y-2">
              {activeLesson.quiz.options.map((opt, idx) => {
                const picked = quizChoice === idx;
                const right = idx === activeLesson.quiz.correctIndex;
                let cls = 'border-slate-200 dark:border-slate-700 hover:border-primary-400 text-slate-700 dark:text-slate-200';
                if (quizChoice !== null) {
                  if (right) cls = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-300 font-semibold';
                  else if (picked) cls = 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300';
                }
                return (
                  <button
                    key={opt}
                    onClick={() => setQuizChoice(idx)}
                    className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all ${cls}`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
            {quizChoice !== null && (
              <div className="mt-4 p-3 rounded-xl bg-slate-100 dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300">
                <strong>Explanation:</strong> {activeLesson.quiz.explanation}
              </div>
            )}
          </Card>

          {activeLesson.resources.length > 0 && (
            <Card>
              <h3 className="font-bold text-slate-900 dark:text-white mb-3">Learning Resources</h3>
              <div className="flex flex-wrap gap-3">
                {activeLesson.resources.map((res) =>
                  res.url.startsWith('/') ? (
                    <Link key={res.label} to={res.url} className="btn-outline text-xs py-2 px-4">
                      {res.label} <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  ) : (
                    <a
                      key={res.label}
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline text-xs py-2 px-4"
                    >
                      {res.label} <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
