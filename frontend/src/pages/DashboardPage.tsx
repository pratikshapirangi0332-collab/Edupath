import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, Brain, Award, TrendingUp, Calendar, ArrowRight,
  Flame, Target, Code2, Clock, CheckCircle2, FileText, PlusCircle
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useLearning } from '../contexts/LearningContext';
import { phpApi } from '../lib/api';
import { StatCard, Card, Badge, Avatar } from '../components/ui/Card';
import { COURSES_DATA } from '../data/coursesData';
import { CODING_PROBLEMS } from '../data/codingProblemsData';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const weeklyData = [
  { day: 'Mon', hours: 2.5 },
  { day: 'Tue', hours: 1.8 },
  { day: 'Wed', hours: 3.2 },
  { day: 'Thu', hours: 2.0 },
  { day: 'Fri', hours: 4.1 },
  { day: 'Sat', hours: 2.8 },
  { day: 'Sun', hours: 1.5 },
];

export default function DashboardPage() {
  const { user, resolveMediaUrl } = useAuth();
  const { progress, incrementGoal } = useLearning();
  const [myCourses, setMyCourses] = useState<any[]>([]);
  const [myNotes, setMyNotes] = useState<any[]>([]);
  const [recentVtu, setRecentVtu] = useState<any[]>([]);

  useEffect(() => {
    phpApi.get('/courses/my').then((r) => setMyCourses(r.data?.data || [])).catch(() => {});
    phpApi.get('/vtu/my-notes').then((r) => setMyNotes(r.data?.data || [])).catch(() => {});
    phpApi.get('/vtu/resources').then((r) => setRecentVtu((r.data?.data || []).slice(0, 4))).catch(() => {});
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const enrolledCourseObjects = COURSES_DATA.filter((c) => progress.enrolledCourses.includes(c.id));
  const avgQuizScore =
    progress.quizAttempts.length > 0
      ? Math.round(
        progress.quizAttempts.reduce((sum, a) => sum + a.percentage, 0) / progress.quizAttempts.length
      )
      : 0;

  const completedCoursesCount = enrolledCourseObjects.filter((c) => {
    const total = c.modules.reduce((acc, m) => acc + m.lessons.length, 0);
    const done = (progress.completedLessons[c.id] || []).length;
    return total > 0 && done >= total;
  }).length;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Welcome header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {greeting}, {user?.name?.split(' ')[0]}!
          </h1>
          <p className="text-slate-600 dark:text-slate-400 mt-1 text-sm">
            {user?.branch} · Semester {user?.semester} · {user?.college}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/coding" className="btn-outline text-xs py-2 px-4">
            <Code2 className="w-4 h-4" /> Coding Arena
          </Link>
          <Link to="/courses" className="btn-primary text-xs py-2 px-4 shrink-0">
            Explore Courses <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Courses Enrolled"
          value={enrolledCourseObjects.length}
          icon={<BookOpen className="w-5 h-5" />}
          subtitle={`${completedCoursesCount} completed`}
        />
        <StatCard
          title="Quizzes Taken"
          value={progress.quizAttempts.length}
          icon={<Brain className="w-5 h-5" />}
          subtitle={progress.quizAttempts.length > 0 ? `Avg: ${avgQuizScore}%` : 'No attempts yet'}
        />
        <StatCard
          title="Coding Solved"
          value={`${progress.solvedProblems.length}/${CODING_PROBLEMS.length}`}
          icon={<Code2 className="w-5 h-5" />}
          subtitle={`${progress.codingSubmissions.length} submissions`}
        />
        <StatCard
          title="Learning Streak"
          value={`${user?.learningStreak || 1} Days`}
          icon={<Flame className="w-5 h-5 text-orange-500" />}
          subtitle={`${progress.savedCourses.length + progress.savedOpportunities.length} saved items`}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Activity chart */}
        <div className="lg:col-span-2 card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">Weekly Study Activity</h2>
              <p className="text-xs text-slate-500">Illustrative weekly hours template</p>
            </div>
            <Badge variant="primary">Study Tracker</Badge>
          </div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={weeklyData}>
              <defs>
                <linearGradient id="studyGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-700" />
              <XAxis dataKey="day" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} />
              <Tooltip
                contentStyle={{
                  background: 'rgba(15, 23, 42, 0.92)',
                  border: 'none',
                  borderRadius: '12px',
                  color: '#f1f5f9',
                }}
                formatter={(value) => [`${value}h`, 'Study time']}
              />
              <Area
                type="monotone"
                dataKey="hours"
                stroke="#4F46E5"
                fill="url(#studyGradient)"
                strokeWidth={2.5}
                dot={{ r: 4, fill: '#4F46E5' }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Profile card */}
        <div className="card p-6 flex flex-col justify-between">
          <div>
            <div className="text-center mb-5">
              <Avatar src={resolveMediaUrl(user?.profilePhoto)} name={user?.name || 'Student'} size="xl" className="mx-auto mb-3" />
              <h3 className="font-bold text-slate-900 dark:text-white">{user?.name}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">{user?.usn}</p>
              <div className="flex flex-wrap gap-1.5 justify-center mt-2">
                <Badge variant="primary">{user?.branch}</Badge>
                <Badge variant="secondary">Sem {user?.semester}</Badge>
              </div>
            </div>
          </div>
          <Link to="/profile" className="btn-outline w-full justify-center text-sm">
            Edit Profile & Skills
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Enrolled courses */}
        <Card>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Continue Learning</h2>
            <Link to="/dashboard/courses" className="text-sm text-primary-600 font-medium hover:underline">
              View all
            </Link>
          </div>
          {enrolledCourseObjects.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-sm text-slate-500 mb-3">You haven’t enrolled in any courses yet.</p>
              <Link to="/courses" className="btn-primary text-xs">Browse Learning Hub</Link>
            </div>
          ) : (
            <div className="space-y-4">
              {enrolledCourseObjects.slice(0, 4).map((course) => {
                const total = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
                const done = (progress.completedLessons[course.id] || []).length;
                const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                return (
                  <Link key={course.id} to={`/courses/${course.id}`} className="flex items-center gap-4 group">
                    <div className={`w-12 h-12 bg-gradient-to-br ${course.color} rounded-xl flex items-center justify-center flex-shrink-0`}>
                      <BookOpen className="w-6 h-6 text-white" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="font-semibold text-slate-900 dark:text-white text-sm group-hover:text-primary-600 truncate">
                          {course.title}
                        </span>
                        <span className="text-xs text-slate-500 ml-2">{pct}%</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                      <div className="flex items-center justify-between mt-1 text-xs text-slate-500">
                        <span>{course.category}</span>
                        <span>{done}/{total} lessons</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>

        {/* Recent quiz attempts */}
        <Card>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Recent Quizzes</h2>
            <Link to="/quizzes" className="text-sm text-primary-600 font-medium hover:underline">
              Take quiz
            </Link>
          </div>
          {progress.quizAttempts.length === 0 ? (
            <div className="text-center py-6">
              <p className="text-sm text-slate-500 mb-3">No quizzes attempted yet.</p>
              <Link to="/quizzes" className="btn-primary text-xs">Start a Practice Quiz</Link>
            </div>
          ) : (
            <div className="space-y-4">
              {progress.quizAttempts.slice(0, 4).map((quiz) => (
                <div key={quiz._id} className="flex items-center gap-4">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0 ${quiz.percentage >= 80
                      ? 'bg-emerald-100 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-400'
                      : quiz.percentage >= 60
                        ? 'bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400'
                        : 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400'
                      }`}
                  >
                    {quiz.percentage}%
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-slate-900 dark:text-white text-sm truncate">{quiz.quizTitle}</div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <Badge variant="neutral" className="text-xs">{quiz.category}</Badge>
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {new Date(quiz.completedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Learning Goals & Upcoming Tasks */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Target className="w-5 h-5 text-primary-600" /> Learning Goals
            </h2>
            <Link to="/dashboard/progress" className="text-xs text-primary-600 hover:underline">Manage</Link>
          </div>
          <div className="space-y-4">
            {progress.learningGoals.map((g) => {
              const pct = g.target > 0 ? Math.round((g.current / g.target) * 100) : 0;
              return (
                <div key={g.id}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{g.title}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-slate-500">
                        {g.current}/{g.target} {g.unit}
                      </span>
                      <button
                        onClick={() => incrementGoal(g.id, 1)}
                        className="px-2 py-0.5 rounded bg-primary-50 dark:bg-primary-900/30 text-primary-600 font-bold hover:bg-primary-100"
                      >
                        +1
                      </button>
                    </div>
                  </div>
                  <div className="progress-bar">
                    <div className="progress-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Calendar className="w-5 h-5 text-primary-600" /> Upcoming Study Tasks
            </h2>
            <Link to="/dashboard/timetable" className="text-xs text-primary-600 font-medium hover:underline">
              Open Planner
            </Link>
          </div>
          <div className="space-y-3">
            {progress.tasks.slice(0, 4).map((item) => (
              <div
                key={item.id}
                className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className={`w-4 h-4 shrink-0 ${item.isCompleted ? 'text-emerald-500' : 'text-slate-300'}`} />
                  <div className="min-w-0">
                    <div className={`text-sm font-medium truncate ${item.isCompleted ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-500">Due: {item.dueDate}</div>
                  </div>
                </div>
                <Badge variant={item.priority === 'high' ? 'danger' : 'warning'}>{item.priority}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { icon: BookOpen, label: 'Learning Hub', href: '/courses', color: 'text-primary-600', bg: 'bg-primary-50 dark:bg-primary-900/20' },
          { icon: Code2, label: 'Coding Arena', href: '/coding', color: 'text-accent-600', bg: 'bg-accent-50 dark:bg-accent-900/20' },
          { icon: TrendingUp, label: 'Internships', href: '/opportunities', color: 'text-secondary-600', bg: 'bg-secondary-50 dark:bg-secondary-900/20' },
          { icon: Award, label: 'Certificates', href: '/student/dashboard/certificates', color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
        ].map(({ icon: Icon, label, href, color, bg }) => (
          <Link key={href} to={href} className="card-hover p-5 text-center group">
            <div className={`w-12 h-12 ${bg} rounded-xl flex items-center justify-center mx-auto mb-3 group-hover:scale-105 transition-transform`}>
              <Icon className={`w-6 h-6 ${color}`} />
            </div>
            <div className="text-sm font-semibold text-slate-900 dark:text-white">{label}</div>
          </Link>
        ))}
      </div>

      {/* Created Courses, Uploaded Notes & Recent VTU Resources */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <PlusCircle className="w-4 h-4 text-primary-600" /> My Created Courses
            </h2>
            <Link to="/courses/create" className="text-xs text-primary-600 font-semibold hover:underline">
              Create New
            </Link>
          </div>
          {myCourses.length === 0 ? (
            <p className="text-xs text-slate-500">You haven&apos;t created a course yet.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {myCourses.slice(0, 4).map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">{c.title}</span>
                  <Badge variant={c.status === 'PUBLISHED' ? 'success' : c.status === 'REJECTED' ? 'danger' : 'warning'}>
                    {c.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-cyan-600" /> My Uploaded VTU Notes
            </h2>
            <Link to="/vtu" className="text-xs text-primary-600 font-semibold hover:underline">
              Upload Note
            </Link>
          </div>
          {myNotes.length === 0 ? (
            <p className="text-xs text-slate-500">No uploaded VTU notes yet.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {myNotes.slice(0, 4).map((n) => (
                <div key={n.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">{n.title}</span>
                  <Badge variant={n.status === 'APPROVED' ? 'success' : n.status === 'REJECTED' ? 'danger' : 'warning'}>
                    {n.status}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-violet-600" /> Recently Added VTU PDFs
            </h2>
            <Link to="/vtu" className="text-xs text-primary-600 font-semibold hover:underline">
              Browse All
            </Link>
          </div>
          {recentVtu.length === 0 ? (
            <p className="text-xs text-slate-500">No approved VTU PDFs available yet.</p>
          ) : (
            <div className="space-y-2.5 text-xs">
              {recentVtu.map((v) => (
                <div key={v.id} className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/50">
                  <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">{v.title}</span>
                  <span className="text-slate-400 shrink-0">{v.branch} · Sem {v.semester}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
