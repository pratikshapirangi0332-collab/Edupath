import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  BookOpen, Brain, Briefcase, Video, Calendar, Award, BarChart2,
  BookMarked, Bell, Settings, Plus, Trash2, CheckCircle2, Download,
  ExternalLink, Sun, Moon, ShieldCheck, Lock, LogOut
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { useLearning } from '../contexts/LearningContext';
import { phpApi } from '../lib/api';
import { getApiError } from '../lib/utils';
import { COURSES_DATA } from '../data/coursesData';
import { QUIZZES_DATA } from '../data/quizzesData';
import { CODING_PROBLEMS } from '../data/codingProblemsData';
import { Badge, Card, EmptyState } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import toast from 'react-hot-toast';

export function DashboardCoursesPage() {
  const { progress } = useLearning();
  const enrolled = COURSES_DATA.filter((c) => progress.enrolledCourses.includes(c.id));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">My Courses</h1>
          <p className="text-sm text-slate-500">Track progress across your enrolled engineering courses</p>
        </div>
        <Link to="/courses" className="btn-primary text-xs">Browse All Courses</Link>
      </div>

      {enrolled.length === 0 ? (
        <Card>
          <EmptyState
            icon={<BookOpen className="w-8 h-8" />}
            title="No enrolled courses yet"
            description="Enroll in any course from the Learning Hub to track your lessons and earn certificates."
            action={<Link to="/courses" className="btn-primary text-sm">Explore Learning Hub</Link>}
          />
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {enrolled.map((course) => {
            const total = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
            const done = (progress.completedLessons[course.id] || []).length;
            const pct = total > 0 ? Math.round((done / total) * 100) : 0;
            return (
              <Card key={course.id} className="flex flex-col justify-between">
                <div>
                  <Badge variant="primary" className="mb-2">{course.category}</Badge>
                  <h2 className="font-bold text-slate-900 dark:text-white mb-2">{course.title}</h2>
                  <p className="text-xs text-slate-500 mb-4">{course.description}</p>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-slate-500">{done}/{total} interactive lessons</span>
                    <span className="font-semibold text-primary-600">{pct}%</span>
                  </div>
                  <div className="progress-bar mb-4">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <Link to={`/courses/${course.id}`} className="btn-primary text-xs justify-center">
                  {pct === 100 ? 'Review Course' : 'Continue Learning'}
                </Link>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function DashboardQuizzesPage() {
  const { progress } = useLearning();
  const attempts = progress.quizAttempts;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">My Quizzes & Performance</h1>
          <p className="text-sm text-slate-500">Attempt history and quick access to subject assessments</p>
        </div>
        <Link to="/quizzes" className="btn-primary text-xs">Practice Quizzes</Link>
      </div>

      {attempts.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Brain className="w-8 h-8" />}
            title="No quiz attempts recorded yet"
            description="Take a timed quiz in Practice Quizzes to see your scores and explanations here."
            action={<Link to="/quizzes" className="btn-primary text-sm">Start a Quiz</Link>}
          />
        </Card>
      ) : (
        <Card>
          <h2 className="font-bold text-slate-900 dark:text-white mb-4">Attempt History</h2>
          <div className="space-y-3">
            {attempts.map((a) => (
              <div key={a._id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700">
                <div>
                  <div className="font-semibold text-sm text-slate-900 dark:text-white">{a.quizTitle}</div>
                  <div className="text-xs text-slate-500">
                    {a.category} · {a.score}/{a.totalQuestions} · {new Date(a.completedAt).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={a.passed ? 'success' : 'warning'}>{a.percentage}%</Badge>
                  <Link to={`/quizzes/${a.quizId}`} className="btn-outline text-xs py-1 px-3">Retry</Link>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <h2 className="font-bold text-slate-900 dark:text-white mb-4">Quick Launch Quizzes</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {QUIZZES_DATA.slice(0, 6).map((q) => (
            <Link key={q.id} to={`/quizzes/${q.id}`} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-primary-400 transition-colors">
              <div className="text-xs text-primary-600 font-semibold">{q.category}</div>
              <div className="font-bold text-sm text-slate-900 dark:text-white mt-0.5">{q.title}</div>
              <div className="text-xs text-slate-500 mt-1">{q.questions.length} Qs · {q.timeLimit} min</div>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function DashboardOpportunitiesPage() {
  const { progress } = useLearning();
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Career & Saved Opportunities</h1>
          <p className="text-sm text-slate-500">You have {progress.savedOpportunities.length} bookmarked opportunity item(s)</p>
        </div>
        <Link to="/opportunities" className="btn-primary text-xs">Open Opportunities Hub</Link>
      </div>
      <Card>
        <EmptyState
          icon={<Briefcase className="w-8 h-8" />}
          title="Explore Internships & Training Academies"
          description="Browse verified internship portals (AICTE, Internshala, Unstop) and free certification academies."
          action={<Link to="/opportunities" className="btn-primary text-sm">Discover Opportunities</Link>}
        />
      </Card>
    </div>
  );
}

export function DashboardVideosPage() {
  const lessons = COURSES_DATA.flatMap((c) =>
    c.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, courseId: c.id, courseTitle: c.title })))
  );
  const [active, setActive] = useState(lessons[0]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Video Lessons Library</h1>
        <p className="text-sm text-slate-500">Verified educational lectures from freeCodeCamp, Programming with Mosh, Neso Academy & Apna College</p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <Card padding="none" className="overflow-hidden">
            <div className="aspect-video bg-slate-950">
              <iframe
                className="w-full h-full"
                src={`https://www.youtube.com/embed/${active.youtubeId}?rel=0`}
                title={active.youtubeTitle}
                allowFullScreen
              />
            </div>
            <div className="p-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <Badge variant="primary" className="mb-1">{active.courseTitle}</Badge>
                <h2 className="font-bold text-slate-900 dark:text-white">{active.title}</h2>
                <p className="text-xs text-slate-500">{active.youtubeChannel} · {active.youtubeTitle}</p>
              </div>
              <a
                href={`https://www.youtube.com/watch?v=${active.youtubeId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline text-xs py-2 px-3"
              >
                YouTube <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
          </Card>
        </div>

        <Card className="max-h-[540px] overflow-y-auto space-y-2">
          <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-2 flex items-center gap-2">
            <Video className="w-4 h-4 text-primary-600" /> Lesson Playlist ({lessons.length})
          </h3>
          {lessons.map((l) => (
            <button
              key={l.id}
              onClick={() => setActive(l)}
              className={`w-full text-left p-3 rounded-xl border text-xs transition-all ${
                active.id === l.id
                  ? 'bg-primary-50 dark:bg-primary-900/30 border-primary-400 font-semibold text-primary-900 dark:text-primary-200'
                  : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'
              }`}
            >
              <div className="truncate">{l.title}</div>
              <div className="text-[11px] text-slate-500 font-normal mt-0.5">{l.courseTitle} · {l.youtubeChannel}</div>
            </button>
          ))}
        </Card>
      </div>
    </div>
  );
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function DashboardTimetablePage() {
  const { progress, addTask, toggleTask, deleteTask, addTimetableSlot, deleteTimetableSlot } = useLearning();
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDue, setTaskDue] = useState('2026-12-20');
  const [taskPriority, setTaskPriority] = useState<'low' | 'medium' | 'high'>('medium');

  const [slotSubject, setSlotSubject] = useState('');
  const [slotDay, setSlotDay] = useState(1);
  const [slotStart, setSlotStart] = useState('09:00');
  const [slotEnd, setSlotEnd] = useState('10:00');

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    addTask({ title: taskTitle.trim(), dueDate: taskDue, priority: taskPriority, type: 'assignment', isCompleted: false });
    setTaskTitle('');
    toast.success('Study task added');
  };

  const handleAddSlot = (e: React.FormEvent) => {
    e.preventDefault();
    if (!slotSubject.trim()) return;
    addTimetableSlot({ day: slotDay, subject: slotSubject.trim(), startTime: slotStart, endTime: slotEnd, type: 'study' });
    setSlotSubject('');
    toast.success('Timetable slot added');
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Timetable & Study Planner</h1>
        <p className="text-sm text-slate-500">Organize your weekly classes, labs, coding practice, and assignment deadlines</p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Study Tasks */}
        <Card>
          <h2 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-primary-600" /> Study Tasks & Deadlines
          </h2>
          <form onSubmit={handleAddTask} className="space-y-3 mb-5 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50">
            <Input placeholder="New task (e.g., Revise DBMS Module 3)" value={taskTitle} onChange={(e) => setTaskTitle(e.target.value)} required />
            <div className="grid grid-cols-2 gap-3">
              <Input type="date" value={taskDue} onChange={(e) => setTaskDue(e.target.value)} />
              <Select
                value={taskPriority}
                onChange={(e) => setTaskPriority(e.target.value as 'low' | 'medium' | 'high')}
                options={[
                  { value: 'low', label: 'Low Priority' },
                  { value: 'medium', label: 'Medium Priority' },
                  { value: 'high', label: 'High Priority' },
                ]}
              />
            </div>
            <Button type="submit" size="sm" leftIcon={<Plus className="w-4 h-4" />}>Add Task</Button>
          </form>

          <div className="space-y-2.5">
            {progress.tasks.map((t) => (
              <div key={t.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <button onClick={() => toggleTask(t.id)} className="flex items-center gap-2.5 text-left flex-1">
                  <CheckCircle2 className={`w-4 h-4 shrink-0 ${t.isCompleted ? 'text-emerald-500' : 'text-slate-300'}`} />
                  <div>
                    <div className={`text-sm font-medium ${t.isCompleted ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                      {t.title}
                    </div>
                    <div className="text-xs text-slate-500">Due {t.dueDate}</div>
                  </div>
                </button>
                <div className="flex items-center gap-2">
                  <Badge variant={t.priority === 'high' ? 'danger' : t.priority === 'medium' ? 'warning' : 'neutral'}>
                    {t.priority}
                  </Badge>
                  <button onClick={() => deleteTask(t.id)} className="p-1 text-red-500 hover:bg-red-50 rounded" aria-label="Delete task">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Weekly Timetable */}
        <Card>
          <h2 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-secondary-500" /> Weekly Schedule
          </h2>
          <form onSubmit={handleAddSlot} className="space-y-3 mb-5 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50">
            <Input placeholder="Subject or Activity" value={slotSubject} onChange={(e) => setSlotSubject(e.target.value)} required />
            <div className="grid grid-cols-3 gap-2">
              <Select
                value={slotDay}
                onChange={(e) => setSlotDay(Number(e.target.value))}
                options={DAYS.map((d, idx) => ({ value: idx, label: d }))}
              />
              <Input type="time" value={slotStart} onChange={(e) => setSlotStart(e.target.value)} />
              <Input type="time" value={slotEnd} onChange={(e) => setSlotEnd(e.target.value)} />
            </div>
            <Button type="submit" size="sm" variant="secondary" leftIcon={<Plus className="w-4 h-4" />}>Add Slot</Button>
          </form>

          <div className="space-y-2.5">
            {progress.timetable.map((s) => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-700">
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">{s.subject}</div>
                  <div className="text-xs text-slate-500">
                    {DAYS[s.day]} · {s.startTime}–{s.endTime}
                  </div>
                </div>
                <button onClick={() => deleteTimetableSlot(s.id)} className="p-1 text-red-500 hover:bg-red-50 rounded" aria-label="Remove slot">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

interface StoredCertificate {
  id: number;
  certificate_code: string;
  course_id: string;
  item_id?: string;
  certificate_type?: 'course' | 'quiz';
  course_title: string;
  student_name: string;
  issued_at: string;
}

export function DashboardCertificatesPage() {
  const { user } = useAuth();
  const { progress } = useLearning();
  const [issuedCerts, setIssuedCerts] = useState<StoredCertificate[]>([]);
  const [issuingId, setIssuingId] = useState<string | null>(null);

  const loadCerts = async () => {
    try {
      const res = await phpApi.get('/certificates');
      setIssuedCerts(res.data?.data || []);
    } catch {
      // ignore if unauthenticated
    }
  };

  useEffect(() => {
    loadCerts();
  }, []);

  const eligibleCourses = COURSES_DATA.filter((c) => {
    const total = c.modules.reduce((acc, m) => acc + m.lessons.length, 0);
    const done = (progress.completedLessons[c.id] || []).length;
    return total > 0 && done >= total;
  });

  const bestQuizScores = new Map<string, number>();
  progress.quizAttempts.forEach((attempt) => {
    bestQuizScores.set(
      attempt.quizId,
      Math.max(bestQuizScores.get(attempt.quizId) || 0, attempt.percentage)
    );
  });
  const eligibleQuizzes = QUIZZES_DATA.filter((quiz) => (bestQuizScores.get(quiz.id) || 0) >= 60);
  const hasCertificate = (type: 'course' | 'quiz', itemId: string) =>
    issuedCerts.some((cert) => {
      const certType = cert.certificate_type || (cert.course_id.startsWith('quiz:') ? 'quiz' : 'course');
      const certItemId = cert.item_id || (certType === 'quiz' ? cert.course_id.slice(5) : cert.course_id);
      return certType === type && certItemId === itemId;
    });
  const coursesReadyToClaim = eligibleCourses.filter((course) => !hasCertificate('course', course.id));
  const quizzesReadyToClaim = eligibleQuizzes.filter((quiz) => !hasCertificate('quiz', quiz.id));

  const handleClaimCertificate = async (courseId: string, courseTitle: string, totalLessons: number, completedLessons: number) => {
    setIssuingId(`course:${courseId}`);
    try {
      await phpApi.post('/certificates/issue', {
        itemType: 'course',
        courseId,
        courseTitle,
        completedLessons,
        totalLessons,
      });
      toast.success('Certificate verified and issued!');
      await loadCerts();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setIssuingId(null);
    }
  };

  const handleClaimQuizCertificate = async (quizId: string, quizTitle: string, quizScore: number) => {
    setIssuingId(`quiz:${quizId}`);
    try {
      await phpApi.post('/certificates/issue', {
        itemType: 'quiz',
        quizId,
        quizTitle,
        quizScore,
        passingScore: 60,
      });
      toast.success('Quiz certificate verified and issued!');
      await loadCerts();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setIssuingId(null);
    }
  };

  const downloadPdfCertificate = async (
    studentName: string,
    title: string,
    certId: string,
    issuedAt: string,
    certificateType: 'course' | 'quiz'
  ) => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });

    let templateLoaded = false;
    try {
      const resp = await fetch('/certificate-template.jpg');
      if (resp.ok) {
        const blob = await resp.blob();
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        doc.addImage(dataUrl, 'JPEG', 0, 0, 842, 595);
        templateLoaded = true;
      }
    } catch {
      templateLoaded = false;
    }

    if (templateLoaded) {
      doc.setFontSize(26);
      doc.setTextColor(15, 23, 42);
      doc.text(studentName || user?.name || 'Engineering Student', 421, 340, { align: 'center' });

      doc.setFontSize(12);
      doc.setTextColor(71, 85, 105);
      doc.text(
        certificateType === 'quiz'
          ? 'has successfully passed the quiz assessment for'
          : 'has successfully completed all required lessons and assessments for',
        421,
        372,
        { align: 'center' }
      );

      doc.setFontSize(19);
      doc.setTextColor(30, 58, 138);
      doc.text(title, 421, 404, { align: 'center' });

      doc.setFontSize(10);
      doc.setTextColor(71, 85, 105);
      doc.text(`Certificate ID: ${certId}   |   Issued: ${new Date(issuedAt).toLocaleDateString()}`, 421, 528, { align: 'center' });
    } else {
      doc.setFillColor(15, 23, 42);
      doc.rect(0, 0, 842, 595, 'F');
      doc.setDrawColor(79, 70, 229);
      doc.setLineWidth(6);
      doc.rect(28, 28, 786, 539);
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(34);
      doc.text('Certificate of Completion', 421, 170, { align: 'center' });
      doc.setFontSize(28);
      doc.text(studentName || user?.name || 'Engineering Student', 421, 275, { align: 'center' });
      doc.setFontSize(22);
      doc.setTextColor(129, 140, 248);
      doc.text(title, 421, 370, { align: 'center' });
      doc.setFontSize(11);
      doc.setTextColor(148, 163, 184);
      doc.text(`Certificate ID: ${certId}   |   Issued: ${new Date(issuedAt).toLocaleDateString()}`, 421, 470, { align: 'center' });
    }

    doc.save(`${certId}.pdf`);
    toast.success('Certificate PDF downloaded!');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">My Certificates</h1>
        <p className="text-sm text-slate-500">
          Earn a course certificate by completing all its lessons, or earn a separate certificate for each quiz passed with at least 60%.
        </p>
      </div>

      {(coursesReadyToClaim.length > 0 || quizzesReadyToClaim.length > 0) && (
        <Card className="space-y-3">
          <h2 className="font-bold text-slate-900 dark:text-white text-sm">Ready to Claim</h2>
          {coursesReadyToClaim.map((c) => {
            const total = c.modules.reduce((acc, m) => acc + m.lessons.length, 0);
            const done = (progress.completedLessons[c.id] || []).length;
            return (
              <div key={c.id} className="flex items-center justify-between gap-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
                <div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white">{c.title}</div>
                  <div className="text-xs text-emerald-700 dark:text-emerald-300">
                    All {done}/{total} lessons completed
                  </div>
                </div>
                <Button size="sm" isLoading={issuingId === `course:${c.id}`} onClick={() => handleClaimCertificate(c.id, c.title, total, done)}>
                  Generate Certificate
                </Button>
              </div>
            );
          })}
          {quizzesReadyToClaim.map((quiz) => {
            const score = bestQuizScores.get(quiz.id) || 0;
            return (
              <div key={quiz.id} className="flex items-center justify-between gap-4 p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800">
                <div>
                  <div className="font-bold text-sm text-slate-900 dark:text-white">{quiz.title}</div>
                  <div className="text-xs text-emerald-700 dark:text-emerald-300">
                    Quiz passed · Best score: {score}%
                  </div>
                </div>
                <Button size="sm" isLoading={issuingId === `quiz:${quiz.id}`} onClick={() => handleClaimQuizCertificate(quiz.id, quiz.title, score)}>
                  Generate Certificate
                </Button>
              </div>
            );
          })}
        </Card>
      )}

      {issuedCerts.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Award className="w-8 h-8" />}
            title="No certificates issued yet"
            description="Complete all course lessons for a course certificate, or pass any quiz with at least 60% for its individual certificate."
            action={
              <div className="flex gap-3">
                <Link to="/courses" className="btn-primary text-sm">Browse Courses</Link>
                <Link to="/quizzes" className="btn-outline text-sm">Take Quiz</Link>
              </div>
            }
          />
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-6">
          {issuedCerts.map((cert) => (
            <Card key={cert.id} className="border-2 border-primary-200 dark:border-primary-800 overflow-hidden">
              <div className="relative rounded-xl overflow-hidden mb-4 border border-slate-200 dark:border-slate-700 aspect-[1.414/1] bg-white">
                <img
                  src="/certificate-template.jpg"
                  alt="EduPath Certificate of Completion"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-x-0 top-[50%] flex flex-col items-center text-center px-8">
                  <span className="text-sm sm:text-base font-extrabold text-slate-900 line-clamp-1">
                    {cert.student_name}
                  </span>
                  <span className="text-[10px] text-slate-500 mt-1">has successfully completed</span>
                  <span className="text-xs sm:text-sm font-bold text-blue-900 mt-0.5 line-clamp-1">
                    {cert.course_title}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-3 mb-3">
                <Award className="w-9 h-9 text-yellow-500 shrink-0" />
                <div>
                  <Badge variant="primary" className="mb-1">
                    {cert.certificate_type || (cert.course_id.startsWith('quiz:') ? 'quiz' : 'course')} certificate
                  </Badge>
                  <div className="font-bold text-slate-900 dark:text-white">{cert.course_title}</div>
                  <div className="text-xs text-slate-500">
                    Issued to {cert.student_name} · ID: <code className="font-mono">{cert.certificate_code}</code>
                  </div>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button
                  size="sm"
                  className="flex-1"
                  leftIcon={<Download className="w-4 h-4" />}
                  onClick={() => downloadPdfCertificate(
                    cert.student_name,
                    cert.course_title,
                    cert.certificate_code,
                    cert.issued_at,
                    cert.certificate_type || (cert.course_id.startsWith('quiz:') ? 'quiz' : 'course')
                  )}
                >
                  Download PDF
                </Button>
                <Link to={`/certificates/verify/${cert.certificate_code}`} className="btn-outline text-xs py-2 px-4 flex-1 justify-center">
                  Verify
                </Link>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

export function CertificateVerifyPage() {
  const { id } = useParams<{ id: string }>();
  const [cert, setCert] = useState<StoredCertificate | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    phpApi
      .get(`/certificates/verify/${encodeURIComponent(id)}`)
      .then((res) => setCert(res.data?.data || null))
      .catch((err) => setError(getApiError(err)))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <div className="pt-28 pb-16 min-h-screen bg-slate-50 dark:bg-slate-950 px-4">
      <div className="max-w-lg mx-auto card p-8 text-center">
        <div className={`w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-4 ${cert ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600' : 'bg-slate-100 dark:bg-slate-800 text-slate-500'}`}>
          <ShieldCheck className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-2">Certificate Verification</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          Certificate ID: <code className="font-mono font-bold text-primary-600">{id}</code>
        </p>

        {loading ? (
          <p className="text-xs text-slate-500 py-4">Verifying against EduPath database...</p>
        ) : cert ? (
          <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-900 dark:text-emerald-200 space-y-1.5 mb-6 text-left">
            <div><strong>Status:</strong> Verified Authentic EduPath Certificate</div>
            <div><strong>Recipient:</strong> {cert.student_name}</div>
            <div><strong>{cert.certificate_type === 'quiz' ? 'Quiz' : 'Course'}:</strong> {cert.course_title}</div>
            <div><strong>Issued On:</strong> {new Date(cert.issued_at).toLocaleDateString()}</div>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300 mb-6">
            {error || 'Certificate not found in verified records.'}
          </div>
        )}

        <Link to="/home" className="btn-primary text-sm">Return Home</Link>
      </div>
    </div>
  );
}

export function DashboardProgressPage() {
  const { progress } = useLearning();
  const totalLessonsDone = Object.values(progress.completedLessons).reduce((s, a) => s + a.length, 0);

  const chartData = [
    { name: 'Courses', value: progress.enrolledCourses.length },
    { name: 'Lessons', value: totalLessonsDone },
    { name: 'Quizzes', value: progress.quizAttempts.length },
    { name: 'Coding', value: progress.solvedProblems.length },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Learning Progress Analytics</h1>
        <p className="text-sm text-slate-500">Live overview across Courses, Practice Quizzes, and Coding Arena</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="text-center">
          <div className="text-2xl font-black text-primary-600">{progress.enrolledCourses.length}</div>
          <div className="text-xs text-slate-500">Enrolled Courses</div>
        </Card>
        <Card className="text-center">
          <div className="text-2xl font-black text-secondary-600">{totalLessonsDone}</div>
          <div className="text-xs text-slate-500">Lessons Completed</div>
        </Card>
        <Card className="text-center">
          <div className="text-2xl font-black text-accent-600">{progress.quizAttempts.length}</div>
          <div className="text-xs text-slate-500">Quizzes Completed</div>
        </Card>
        <Card className="text-center">
          <div className="text-2xl font-black text-emerald-600">{progress.solvedProblems.length}/{CODING_PROBLEMS.length}</div>
          <div className="text-xs text-slate-500">Coding Problems Solved</div>
        </Card>
      </div>

      <Card>
        <h2 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <BarChart2 className="w-5 h-5 text-primary-600" /> Activity Breakdown
        </h2>
        <ResponsiveContainer width="100%" height={240}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
            <Tooltip />
            <Bar dataKey="value" fill="#4F46E5" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}

export function DashboardSavedPage() {
  const { progress, toggleSaveCourse } = useLearning();
  const savedCourses = COURSES_DATA.filter((c) => progress.savedCourses.includes(c.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Saved Items</h1>
        <p className="text-sm text-slate-500">Quick access to bookmarked courses and opportunities</p>
      </div>

      {savedCourses.length === 0 ? (
        <Card>
          <EmptyState
            icon={<BookMarked className="w-8 h-8" />}
            title="No saved courses yet"
            description="Bookmark courses in the Learning Hub to revisit them quickly."
            action={<Link to="/courses" className="btn-primary text-sm">Explore Courses</Link>}
          />
        </Card>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {savedCourses.map((c) => (
            <Card key={c.id}>
              <Badge variant="primary" className="mb-2">{c.category}</Badge>
              <h3 className="font-bold text-slate-900 dark:text-white mb-2">{c.title}</h3>
              <p className="text-xs text-slate-500 mb-4">{c.description}</p>
              <div className="flex gap-2">
                <Link to={`/courses/${c.id}`} className="btn-primary text-xs py-1.5 flex-1 justify-center">Open</Link>
                <Button size="sm" variant="outline" onClick={() => toggleSaveCourse(c.id)}>Remove</Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

interface NotificationRow {
  id: number;
  title: string;
  message: string;
  type: string;
  is_read: number;
  created_at: string;
}

export function DashboardNotificationsPage() {
  const [items, setItems] = useState<NotificationRow[]>([]);
  const { progress } = useLearning();

  const loadNotifs = async () => {
    try {
      const res = await phpApi.get('/notifications');
      setItems(res.data?.data || []);
    } catch {
      setItems([]);
    }
  };

  useEffect(() => {
    loadNotifs();
  }, []);

  const markAllRead = async () => {
    try {
      await phpApi.post('/notifications/read');
      toast.success('All notifications marked read');
      loadNotifs();
    } catch {
      // ignore
    }
  };

  const pendingTasks = progress.tasks.filter((t) => !t.isCompleted);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">Notifications</h1>
          <p className="text-sm text-slate-500">Account security alerts, certificates, and study reminders</p>
        </div>
        {items.some((i) => !i.is_read) && (
          <Button size="sm" variant="outline" onClick={markAllRead}>Mark All Read</Button>
        )}
      </div>

      <div className="space-y-3">
        {items.map((n) => (
          <Card key={n.id} className={`flex items-center justify-between gap-4 ${!n.is_read ? 'border-l-4 border-l-primary-600' : ''}`}>
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-primary-600 shrink-0" />
              <div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white">{n.title}</div>
                <div className="text-xs text-slate-500">{n.message} · {new Date(n.created_at).toLocaleString()}</div>
              </div>
            </div>
            <Badge variant={n.is_read ? 'neutral' : 'primary'}>{n.is_read ? 'Read' : 'New'}</Badge>
          </Card>
        ))}

        {pendingTasks.map((t) => (
          <Card key={t.id} className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Bell className="w-5 h-5 text-secondary-500 shrink-0" />
              <div>
                <div className="font-semibold text-sm text-slate-900 dark:text-white">Study Task: {t.title}</div>
                <div className="text-xs text-slate-500">Due {t.dueDate}</div>
              </div>
            </div>
            <Link to="/dashboard/timetable" className="btn-outline text-xs py-1.5 px-3">View</Link>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function DashboardSettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPwd, setChangingPwd] = useState(false);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    phpApi.put('/users/theme', { theme: next }).catch(() => {});
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangingPwd(true);
    try {
      await phpApi.post('/users/change-password', { currentPassword, newPassword });
      toast.success('Password updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setChangingPwd(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-black text-slate-900 dark:text-white">Settings</h1>
        <p className="text-sm text-slate-500">Manage Light/Dark theme, academic profile, notifications, password, and session</p>
      </div>

      {/* Theme & Profile */}
      <Card className="space-y-5">
        <div className="flex items-center justify-between gap-4">
          <div>
            <div className="font-semibold text-sm text-slate-900 dark:text-white">Appearance Theme (Light / Dark Mode)</div>
            <div className="text-xs text-slate-500">Currently active: <strong className="capitalize">{theme} Mode</strong> (saved across refreshes)</div>
          </div>
          <Button variant="outline" size="sm" onClick={handleToggleTheme} leftIcon={theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}>
            Switch to {theme === 'dark' ? 'Light' : 'Dark'}
          </Button>
        </div>

        <div className="border-t border-slate-200 dark:border-slate-700 pt-4 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-semibold text-sm text-slate-900 dark:text-white">Student Profile & Academic Details</div>
            <div className="text-xs text-slate-500">
              {user?.name} · {user?.usn} · {user?.branch} Sem {user?.semester} · {user?.college}
            </div>
          </div>
          <Link to="/profile" className="btn-primary text-xs py-2 px-4">
            <Settings className="w-3.5 h-3.5" /> Edit Profile & Photo
          </Link>
        </div>
      </Card>

      {/* Change Password */}
      <Card>
        <h2 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2 text-base">
          <Lock className="w-4 h-4 text-primary-600" /> Change Password
        </h2>
        <form onSubmit={handleChangePassword} className="space-y-3">
          <Input label="Current Password" type="password" required value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          <Input label="New Password (8+ chars, 1 uppercase, 1 number)" type="password" required value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          <Button type="submit" size="sm" isLoading={changingPwd}>Update Password</Button>
        </form>
      </Card>

      {/* Sign Out */}
      <Card className="flex items-center justify-between">
        <div>
          <div className="font-semibold text-sm text-slate-900 dark:text-white">Session Sign Out</div>
          <div className="text-xs text-slate-500">Revoke your current EduPath session</div>
        </div>
        <Button variant="danger" size="sm" onClick={handleLogout} leftIcon={<LogOut className="w-4 h-4" />}>
          Logout
        </Button>
      </Card>
    </div>
  );
}
