import { useState, useMemo, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft, BookOpen, CheckCircle2, Clock, Star, Users, PlayCircle,
  Download, ChevronLeft, ChevronRight, Copy, Check,
  HelpCircle, Award, Target, Lock
} from 'lucide-react';
import { COURSES_DATA, type CourseItem } from '../data/coursesData';
import { useLearning } from '../contexts/LearningContext';
import { phpApi } from '../lib/api';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import toast from 'react-hot-toast';

export default function CourseDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [customCourse, setCustomCourse] = useState<CourseItem | null>(null);
  const builtInCourse = COURSES_DATA.find((c) => c.id === id);
  const course = builtInCourse || customCourse;
  const { progress, enrollInCourse, markLessonComplete } = useLearning();

  useEffect(() => {
    if (builtInCourse || !id) return;
    phpApi
      .get(`/courses?id=${encodeURIComponent(id)}`)
      .then((res) => {
        if (res.data?.data) setCustomCourse(res.data.data);
      })
      .catch(() => {});
  }, [builtInCourse, id]);

  const allLessons = useMemo(
    () => (course ? course.modules.flatMap((m) => m.lessons) : []),
    [course]
  );

  const [selectedLessonId, setSelectedLessonId] = useState<string>(() => allLessons[0]?.id || '');
  const [copied, setCopied] = useState(false);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [notesConfirmed, setNotesConfirmed] = useState<Record<string, boolean>>({});
  const [certificateCode, setCertificateCode] = useState<string | null>(null);

  useEffect(() => {
    if (allLessons.length > 0 && !selectedLessonId) {
      setSelectedLessonId(allLessons[0].id);
    }
  }, [allLessons, selectedLessonId]);

  if (!course) {
    return (
      <div className="pt-28 min-h-screen bg-slate-50 dark:bg-slate-950 px-4">
        <div className="max-w-xl mx-auto card p-8 text-center">
          <BookOpen className="w-14 h-14 text-slate-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Course not found</h1>
          <p className="text-slate-600 dark:text-slate-400 mb-6">
            The requested course could not be found in the Learning Hub.
          </p>
          <Link to="/courses" className="btn-primary">
            Back to Learning Hub
          </Link>
        </div>
      </div>
    );
  }

  const currentLessonIdx = Math.max(
    0,
    allLessons.findIndex((l) => l.id === selectedLessonId)
  );
  const activeLesson = allLessons[currentLessonIdx] || allLessons[0];
  const isEnrolled = progress.enrolledCourses.includes(course.id);
  const completedLessons = progress.completedLessons[course.id] || [];
  const isLessonDone = activeLesson ? completedLessons.includes(activeLesson.id) : false;
  const completionPercent =
    allLessons.length > 0 ? Math.round((completedLessons.length / allLessons.length) * 100) : 0;

  const selectLesson = (lessonId: string) => {
    setSelectedLessonId(lessonId);
    setSelectedOption(null);
  };

  const handleCopyCode = async () => {
    if (!activeLesson) return;
    await navigator.clipboard.writeText(activeLesson.codeExample.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    toast.success('Example code copied');
  };

  const handleDownloadResource = () => {
    if (!activeLesson) return;
    const content = `# ${course.title} — ${activeLesson.title}\n\nInstructor: ${course.instructor}\nVideo Reference: https://www.youtube.com/watch?v=${activeLesson.youtubeId}\n\n${activeLesson.resourceNotes}\n\n## Code Example (${activeLesson.codeExample.language})\n\`\`\`${activeLesson.codeExample.language}\n${activeLesson.codeExample.code}\n\`\`\`\n`;
    const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${course.id}-${activeLesson.id}-notes.md`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Downloaded lesson study sheet!');
  };

  return (
    <div className="pt-16 min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Course Banner */}
      <div className={`bg-gradient-to-br ${course.color} py-12 px-4 text-white`}>
        <div className="max-w-7xl mx-auto">
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-sm text-white/85 hover:text-white mb-4 font-medium"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Learning Hub
          </Link>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="badge bg-white/20 text-white">{course.category}</span>
                <span className="badge bg-black/20 text-white capitalize">{course.level}</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black mb-3">{course.title}</h1>
              <p className="text-white/90 text-base leading-relaxed mb-4">{course.introduction}</p>
              <div className="flex flex-wrap items-center gap-5 text-sm text-white/90">
                <span className="flex items-center gap-1.5">
                  <Star className="w-4 h-4 fill-yellow-300 text-yellow-300" /> {course.rating} Rating
                </span>
                <span className="flex items-center gap-1.5">
                  <Users className="w-4 h-4" /> {course.enrolled.toLocaleString()} Students
                </span>
                <span className="flex items-center gap-1.5">
                  <Clock className="w-4 h-4" /> {course.duration} Hours ({course.lessonsCount} total syllabus lessons)
                </span>
              </div>
            </div>

            <div className="bg-slate-950/35 backdrop-blur-md border border-white/20 rounded-2xl p-5 min-w-[260px]">
              <div className="flex items-center justify-between text-xs text-white/80 mb-2">
                <span>Your Progress</span>
                <span className="font-bold">{completionPercent}%</span>
              </div>
              <div className="h-2 bg-white/20 rounded-full overflow-hidden mb-3">
                <div
                  className="h-full bg-white rounded-full transition-all duration-300"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
              <div className="text-xs text-white/80 mb-4">
                {completedLessons.length} of {allLessons.length} interactive lessons completed
              </div>
              {isEnrolled ? (
                <div className="inline-flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 border border-emerald-300/40 text-white text-sm font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-300" /> Enrolled in Course
                </div>
              ) : (
                <Button
                  className="w-full bg-white text-slate-900 hover:bg-slate-100"
                  onClick={() => {
                    enrollInCourse(course.id);
                    toast.success(`Enrolled in ${course.title}!`);
                  }}
                >
                  Enrol Free Now
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Left / Main Lesson Player */}
          <div className="lg:col-span-2 space-y-6">
            {activeLesson && (
              <>
                {/* Integrated Lesson Player */}
                <Card padding="none" className="overflow-hidden">
                  <div className="aspect-video bg-slate-950 w-full">
                    {activeLesson.youtubeId ? (
                      <iframe
                        className="w-full h-full"
                        src={`https://www.youtube.com/embed/${activeLesson.youtubeId}?rel=0`}
                        title={activeLesson.youtubeTitle}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    ) : (activeLesson as any).videoUrl ? (
                      <video
                        controls
                        className="w-full h-full bg-black"
                        src={(activeLesson as any).videoUrl}
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-900 via-primary-950 to-slate-900 text-white space-y-2">
                        <PlayCircle className="w-12 h-12 text-cyan-400" />
                        <h3 className="text-lg font-bold">{activeLesson.title}</h3>
                        <p className="text-xs text-slate-300 max-w-md">{activeLesson.description}</p>
                      </div>
                    )}
                  </div>
                  <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-slate-200 dark:border-slate-700">
                    <div>
                      <div className="text-xs text-primary-600 dark:text-primary-400 font-semibold mb-1">
                        Lesson {currentLessonIdx + 1} of {allLessons.length} · {activeLesson.durationMinutes} min
                      </div>
                      <h2 className="text-xl font-bold text-slate-900 dark:text-white">{activeLesson.title}</h2>
                      <p className="text-xs text-slate-500 mt-1">
                        Video: {activeLesson.youtubeTitle} ({activeLesson.youtubeChannel})
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      {isLessonDone ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-xs font-bold">
                          <CheckCircle2 className="w-4 h-4" /> Lesson Completed
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant={
                            selectedOption === activeLesson.practiceQuestion.correctIndex &&
                            Boolean(notesConfirmed[activeLesson.id])
                              ? 'primary'
                              : 'outline'
                          }
                          onClick={async () => {
                            if (!notesConfirmed[activeLesson.id]) {
                              toast.error('Please review the lesson notes and check confirmation below first.');
                              return;
                            }
                            if (selectedOption !== activeLesson.practiceQuestion.correctIndex) {
                              toast.error('Please answer the Quick Concept Check correctly before marking complete.');
                              return;
                            }
                            markLessonComplete(course.id, activeLesson.id);
                            toast.success('Lesson verified and marked complete!');

                            const nextDoneCount = new Set([...completedLessons, activeLesson.id]).size;
                            if (nextDoneCount >= allLessons.length) {
                              try {
                                const certRes = await phpApi.post('/certificates/issue', {
                                  itemType: 'course',
                                  courseId: course.id,
                                  courseTitle: course.title,
                                  completedLessons: nextDoneCount,
                                  totalLessons: allLessons.length,
                                });
                                const code = certRes.data?.data?.certificate_code;
                                if (code) setCertificateCode(code);
                                toast.success('Course Completed! Certificate unlocked.');
                              } catch {
                                toast.error('Course completed, but its certificate could not be issued. Try again from My Certificates.');
                              }
                            }
                          }}
                          leftIcon={
                            selectedOption === activeLesson.practiceQuestion.correctIndex &&
                            Boolean(notesConfirmed[activeLesson.id]) ? (
                              <CheckCircle2 className="w-4 h-4" />
                            ) : (
                              <Lock className="w-3.5 h-3.5" />
                            )
                          }
                        >
                          Mark as Complete
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>

                {/* Description & Practical Example */}
                <Card>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Lesson Overview</h3>
                  <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed mb-6">
                    {activeLesson.description}
                  </p>

                  <div className="flex items-center justify-between mb-2">
                    <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                      Practical Example ({activeLesson.codeExample.language})
                    </h4>
                    <button
                      onClick={handleCopyCode}
                      className="inline-flex items-center gap-1.5 text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy Code'}
                    </button>
                  </div>
                  <pre className="bg-slate-900 text-slate-100 rounded-xl p-4 text-xs sm:text-sm overflow-x-auto font-mono leading-relaxed mb-5">
                    <code>{activeLesson.codeExample.code}</code>
                  </pre>

                  {/* Downloadable Notes & Reading Confirmation */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 mb-3">
                    <div>
                      <div className="text-sm font-semibold text-slate-900 dark:text-white">Lesson Study Sheet</div>
                      <div className="text-xs text-slate-500">Download summary notes & code snippet (.md)</div>
                    </div>
                    <Button size="sm" variant="outline" leftIcon={<Download className="w-4 h-4" />} onClick={handleDownloadResource}>
                      Download Resource
                    </Button>
                  </div>

                  {!isLessonDone && (
                    <label className="flex items-center gap-2.5 p-3 rounded-xl bg-primary-50/70 dark:bg-primary-900/20 border border-primary-200 dark:border-primary-800 text-xs text-slate-700 dark:text-slate-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(notesConfirmed[activeLesson.id])}
                        onChange={(e) =>
                          setNotesConfirmed((prev) => ({
                            ...prev,
                            [activeLesson.id]: e.target.checked,
                          }))
                        }
                        className="rounded border-slate-300 text-primary-600 focus:ring-primary-500 w-4 h-4"
                      />
                      <span>I have studied this lesson&apos;s video/notes and practical example.</span>
                    </label>
                  )}
                </Card>

                {/* Practice Question */}
                <Card>
                  <div className="flex items-center gap-2 mb-3">
                    <HelpCircle className="w-5 h-5 text-primary-600" />
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white">Quick Concept Check</h3>
                  </div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-4">
                    {activeLesson.practiceQuestion.question}
                  </p>
                  <div className="space-y-2">
                    {activeLesson.practiceQuestion.options.map((opt, idx) => {
                      const isPicked = selectedOption === idx;
                      const isCorrect = idx === activeLesson.practiceQuestion.correctIndex;
                      let style =
                        'border-slate-200 dark:border-slate-700 hover:border-primary-400 text-slate-700 dark:text-slate-200';
                      if (selectedOption !== null) {
                        if (isCorrect) {
                          style = 'border-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-800 dark:text-emerald-300';
                        } else if (isPicked) {
                          style = 'border-red-500 bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300';
                        }
                      }
                      return (
                        <button
                          key={opt}
                          onClick={() => setSelectedOption(idx)}
                          className={`w-full text-left px-4 py-3 rounded-xl border text-sm transition-all ${style}`}
                        >
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {selectedOption !== null && (
                    <div className="mt-4 p-3 rounded-xl bg-primary-50 dark:bg-primary-900/20 text-xs text-primary-900 dark:text-primary-200">
                      <strong>Explanation:</strong> {activeLesson.practiceQuestion.explanation}
                    </div>
                  )}
                </Card>

                {/* Prev / Next Lesson Navigation */}
                <div className="flex items-center justify-between gap-4">
                  <Button
                    variant="outline"
                    disabled={currentLessonIdx === 0}
                    onClick={() => selectLesson(allLessons[currentLessonIdx - 1].id)}
                    leftIcon={<ChevronLeft className="w-4 h-4" />}
                  >
                    Previous Lesson
                  </Button>
                  <Button
                    variant="primary"
                    disabled={currentLessonIdx >= allLessons.length - 1}
                    onClick={() => selectLesson(allLessons[currentLessonIdx + 1].id)}
                    rightIcon={<ChevronRight className="w-4 h-4" />}
                  >
                    Next Lesson
                  </Button>
                </div>
              </>
            )}
          </div>

          {/* Right Sidebar: Syllabus & Objectives */}
          <div className="space-y-6">
            <Card>
              <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary-600" /> Course Syllabus
              </h3>
              <div className="space-y-4">
                {course.modules.map((mod) => (
                  <div key={mod.id}>
                    <div className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
                      {mod.title}
                    </div>
                    <div className="space-y-1.5">
                      {mod.lessons.map((lesson) => {
                        const isActive = activeLesson?.id === lesson.id;
                        const done = completedLessons.includes(lesson.id);
                        return (
                          <button
                            key={lesson.id}
                            onClick={() => selectLesson(lesson.id)}
                            className={`w-full text-left p-3 rounded-xl border text-sm transition-all flex items-start gap-2.5 ${
                              isActive
                                ? 'bg-primary-50 dark:bg-primary-900/30 border-primary-400 text-primary-900 dark:text-primary-200 font-semibold'
                                : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                            ) : (
                              <PlayCircle className="w-4 h-4 text-primary-500 shrink-0 mt-0.5" />
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="truncate">{lesson.title}</div>
                              <div className="text-xs text-slate-500 font-normal">{lesson.durationMinutes} min</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h3 className="font-bold text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <Target className="w-5 h-5 text-secondary-500" /> Learning Objectives
              </h3>
              <ul className="space-y-2.5">
                {course.objectives.map((obj) => (
                  <li key={obj} className="flex items-start gap-2 text-xs text-slate-600 dark:text-slate-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{obj}</span>
                  </li>
                ))}
              </ul>
            </Card>

            {completionPercent === 100 && (
              <Card className="bg-gradient-to-br from-emerald-500/10 to-secondary-500/10 border-emerald-400/40">
                <div className="flex items-center gap-3 mb-2">
                  <Award className="w-7 h-7 text-emerald-500" />
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white text-sm">Course Completed!</div>
                    <div className="text-xs text-slate-500">
                      {certificateCode
                        ? `Certificate: ${certificateCode}`
                        : 'Course certificate available in My Certificates'}
                    </div>
                  </div>
                </div>
                <Link to="/dashboard/certificates" className="btn-primary w-full justify-center text-xs mt-2">
                  View Certificate
                </Link>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
