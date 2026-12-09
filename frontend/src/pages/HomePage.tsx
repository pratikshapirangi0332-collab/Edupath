import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Code2, BookOpen, Brain, GraduationCap,
  FileText, Award, Calendar, Sparkles, Compass, ChevronRight, Quote,
  Briefcase, Clock, CheckCircle2, ExternalLink, ShieldCheck
} from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../contexts/AuthContext';
import { useLearning } from '../contexts/LearningContext';
import { getDailyQuote, formatQuoteDate } from '../data/quotesData';
import { COURSES_DATA } from '../data/coursesData';
import { phpApi } from '../lib/api';
import { Badge, Modal } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import heroBg from '../assets/hero.png';

const LEARNING_LEVELS = [
  {
    level: 'Level 1 — Beginner',
    title: 'Start From Zero',
    desc: 'Computers, variables, operators, conditions, loops, functions, basic arrays, C & Python fundamentals.',
    color: 'from-emerald-500 to-teal-500',
    href: '/journey',
  },
  {
    level: 'Level 2 — Intermediate',
    title: 'Core Engineering Skills',
    desc: 'C/C++, Java, Python, OOP, searching & sorting, recursion, data structures, SQL/DBMS, and web basics.',
    color: 'from-primary-600 to-indigo-500',
    href: '/journey',
  },
  {
    level: 'Level 3 — Advanced',
    title: 'Professional Mastery',
    desc: 'Advanced DSA, algorithms, full-stack systems, OS, networks, Git/GitHub, real projects & interview prep.',
    color: 'from-accent-600 to-purple-500',
    href: '/journey',
  },
];

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();
  const { progress } = useLearning();
  const dailyQuote = getDailyQuote();
  const todayFormatted = formatQuoteDate();
  const featuredCourses = COURSES_DATA.slice(0, 4);

  const [internshipsOpen, setInternshipsOpen] = useState(true);
  const [internships, setInternships] = useState<Array<{
    id: string;
    title: string;
    company: string;
    category: string;
    duration: string;
    mode: string;
    registrationUrl: string;
    requestStatus?: string | null;
    adminNote?: string | null;
  }>>([]);
  const [selectedInternship, setSelectedInternship] = useState<{
    internship: {
      id: string;
      title: string;
      company: string;
      category: string;
      duration: string;
      mode: string;
      registrationUrl: string;
    };
    status: string;
    adminNote?: string | null;
  } | null>(null);
  const [requestingId, setRequestingId] = useState<string | null>(null);

  useEffect(() => {
    phpApi.get('/internships')
      .then((res) => setInternships(res.data?.data || []))
      .catch(() => {});
  }, [isAuthenticated]);

  const handleInternshipClick = async (item: typeof internships[number]) => {
    setRequestingId(item.id);
    try {
      const res = await phpApi.post('/internships/request', {
        internshipId: item.id,
        studentName: user?.name || 'Guest Student',
        studentEmail: user?.email || '',
      });
      const payload = res.data?.data;
      setSelectedInternship({
        internship: payload.internship || item,
        status: payload.status || 'PENDING_APPROVAL',
        adminNote: payload.adminNote || null,
      });
      setInternships((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, requestStatus: payload.status } : x))
      );
      if (payload.status === 'PENDING_APPROVAL') {
        toast.success('Approval request sent to Admin!');
      }
    } catch {
      toast.error('Could not submit internship request.');
    } finally {
      setRequestingId(null);
    }
  };

  return (
    <div className="min-h-screen">
      {/* Hero Section */}
      <section className="relative pt-28 pb-16 sm:pt-32 sm:pb-20 overflow-hidden bg-[#f7f8fc] text-slate-900 dark:bg-slate-950 dark:text-white">
        <img
          src={heroBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-[0.035] mix-blend-multiply pointer-events-none select-none dark:mix-blend-screen"
        />
        <div className="absolute -top-32 right-0 h-96 w-96 rounded-full bg-primary-200/30 blur-3xl dark:bg-primary-600/10" />
        <div className="absolute bottom-0 left-0 h-80 w-80 rounded-full bg-secondary-200/30 blur-3xl dark:bg-secondary-600/10" />

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 xl:gap-20 items-center">
            <div className="animate-slide-up">
              <div className="inline-flex items-center gap-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-primary-700 dark:text-primary-300 text-xs sm:text-sm font-semibold px-4 py-2 rounded-full mb-6 shadow-sm">
                <Sparkles className="w-4 h-4" />
                A clearer path to your engineering goals
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-[3.65rem] font-black leading-[1.08] mb-5 tracking-tight text-slate-950 dark:text-white">
                Make progress on the skills that{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 via-secondary-600 to-accent-600">
                  move you forward.
                </span>
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 mb-8 max-w-xl leading-relaxed">
                One focused space to learn the fundamentals, practice with purpose, and find the resources to build your future in engineering.
              </p>

              <div className="flex flex-col sm:flex-row gap-3 mb-8">
                <Link to="/journey" className="btn-primary text-sm py-3.5 px-6 justify-center shadow-md shadow-primary-600/20">
                  Start learning <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  to="/courses"
                  className="inline-flex items-center justify-center gap-2 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-900/70 hover:border-primary-300 hover:bg-white dark:hover:bg-slate-800 font-semibold rounded-xl py-3.5 px-6 transition-all text-sm"
                >
                  <BookOpen className="w-4 h-4 text-primary-600 dark:text-primary-400" /> Explore courses
                </Link>
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                <span className="font-medium text-slate-700 dark:text-slate-200">
                  {user ? `Welcome back, ${user.name.split(' ')[0]}` : 'Made for every step of your journey'}
                </span>
                <span className="hidden sm:inline h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                <span>Learn at your own pace</span>
                <span className="hidden sm:inline h-1 w-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                <span>Built for engineering students</span>
              </div>
            </div>

            <div className="animate-fade-in">
              <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700 p-5 sm:p-7 shadow-[0_24px_70px_-35px_rgba(15,23,42,0.28)]">
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400 dark:text-slate-500">Your learning space</p>
                    <h2 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">A little progress adds up.</h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-900/20 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Ready when you are
                  </span>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-primary-50 via-white to-secondary-50 dark:from-primary-900/20 dark:via-slate-800 dark:to-secondary-900/20 border border-primary-100/80 dark:border-slate-700 p-5 sm:p-6">
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary-700 dark:text-primary-300">
                      <Quote className="w-4 h-4" /> Today’s motivation
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                      <Calendar className="w-3.5 h-3.5" /> {todayFormatted}
                    </span>
                  </div>

                  <blockquote className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white leading-snug mb-4 animate-slide-up">
                    “{dailyQuote.text}”
                  </blockquote>

                  <div className="flex items-center justify-between pt-4 border-t border-slate-200/80 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400">
                    <span>— {dailyQuote.author}</span>
                    <span className="px-2.5 py-1 rounded-full bg-white dark:bg-slate-800 text-primary-700 dark:text-primary-300 font-semibold">
                      {dailyQuote.topic}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-700 mt-5">
                  <div className="px-3 text-center">
                    <div className="text-xl font-bold text-slate-900 dark:text-white">{progress.enrolledCourses.length}</div>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Courses</div>
                  </div>
                  <div className="px-3 text-center">
                    <div className="text-xl font-bold text-slate-900 dark:text-white">{progress.quizAttempts.length}</div>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Quizzes</div>
                  </div>
                  <div className="px-3 text-center">
                    <div className="text-xl font-bold text-slate-900 dark:text-white">{progress.solvedProblems.length}<span className="text-sm font-medium text-slate-400">/32</span></div>
                    <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Challenges</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Three Learning Levels Preview */}
      <section className="section bg-white dark:bg-slate-900">
        <div className="container-app">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <span className="badge-primary mb-2">Structured Roadmap</span>
              <h2 className="text-3xl font-bold text-slate-900 dark:text-white">
                My Engineering <span className="text-gradient">Journey</span>
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Progress step-by-step from zero programming experience to interview readiness.
              </p>
            </div>
            <Link to="/journey" className="btn-outline text-xs py-2 px-4 self-start">
              Open Learning Journey <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {LEARNING_LEVELS.map((item) => (
              <Link key={item.level} to={item.href} className="card-hover p-6 flex flex-col justify-between">
                <div>
                  <div className={`inline-block text-xs font-bold text-white px-3 py-1 rounded-full bg-gradient-to-r ${item.color} mb-4`}>
                    {item.level}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{item.title}</h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
                </div>
                <div className="mt-5 text-xs font-semibold text-primary-600 dark:text-primary-400 flex items-center gap-1">
                  Continue Track <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Quick Access Platform Hub */}
      <section className="section bg-slate-50 dark:bg-slate-950">
        <div className="container-app">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">
              Everything You Need in <span className="text-gradient">One Place</span>
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Jump directly into practice quizzes, coding challenges, VTU study materials, or your personal notes.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: Compass, title: 'Trending Courses', desc: 'Curated courses in AI, ML, Python, Full-Stack, Cloud & DSA.', to: '/courses', cta: 'Browse Courses' },
              { icon: Brain, title: 'Practice Quizzes', desc: 'Level-wise MCQs with Refresh Questions & explanations.', to: '/quizzes', cta: 'Take a Quiz' },
              { icon: Code2, title: 'Code Arena', desc: '32 structured coding challenges across C, C++, Java, Python & JS.', to: '/coding', cta: 'Solve Problems' },
              { icon: GraduationCap, title: 'VTU Resources', desc: 'Branch & semester PDFs, official VTU Results & rankings.', to: '/vtu', cta: 'Open VTU Hub' },
              { icon: FileText, title: 'My Notes', desc: 'Upload PDFs from your device or import from VTU Resources.', to: '/notes', cta: 'Manage Notes' },
              { icon: Award, title: 'My Certificates', desc: 'Download verified PDF certificates upon course completion.', to: '/certificates', cta: 'View Certificates' },
            ].map(({ icon: Icon, title, desc, to, cta }) => (
              <Link key={title} to={to} className="card-hover p-6 flex flex-col justify-between group">
                <div>
                  <div className="w-11 h-11 rounded-xl bg-primary-50 dark:bg-primary-900/30 text-primary-600 dark:text-primary-400 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-1.5 group-hover:text-primary-600 transition-colors">
                    {title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">{desc}</p>
                </div>
                <div className="mt-4 text-xs font-semibold text-primary-600 dark:text-primary-400">
                  {cta} →
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Trending Courses Preview */}
      <section className="section bg-white dark:bg-slate-900">
        <div className="container-app">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Trending Courses for <span className="text-gradient">Engineers</span>
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Curated tracks to build practical programming and engineering confidence
              </p>
            </div>
            <Link to="/courses" className="btn-ghost text-sm">
              View All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredCourses.map((course) => (
              <Link key={course.id} to={`/courses/${course.id}`} className="card-hover p-5 flex flex-col justify-between">
                <div>
                  <div className={`h-28 bg-gradient-to-br ${course.color} rounded-xl flex items-center justify-center mb-4`}>
                    <BookOpen className="w-10 h-10 text-white/40" />
                  </div>
                  <div className="text-xs font-semibold text-primary-600 dark:text-primary-400 mb-1">{course.category}</div>
                  <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-2">{course.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2">{course.description}</p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-500">
                  <span className="capitalize">{course.level}</span>
                  <span>{course.duration}h</span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Internship Opportunities Section */}
      <section className="section bg-slate-50 dark:bg-slate-950 border-t border-slate-200/70 dark:border-slate-800/70">
        <div className="container-app">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
            <div>
              <div className="inline-flex items-center gap-2 text-xs font-semibold text-primary-600 dark:text-primary-400 mb-1">
                <Briefcase className="w-4 h-4" />
                <span>Admin-Verified Internship Portal</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Internship <span className="text-gradient">Opportunities</span>
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Click any internship below to request Admin approval and unlock registration &amp; login.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setInternshipsOpen((v) => !v)}
            >
              {internshipsOpen ? 'Hide Internships' : 'Show Internships'}
            </Button>
          </div>

          {internshipsOpen && (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {internships.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleInternshipClick(item)}
                  disabled={requestingId === item.id}
                  className="card-hover p-5 text-left flex flex-col justify-between transition-all"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <Badge variant="primary">{item.company}</Badge>
                      {item.requestStatus === 'APPROVED' && <Badge variant="success">Approved</Badge>}
                      {item.requestStatus === 'PENDING_APPROVAL' && <Badge variant="warning">Pending Approval</Badge>}
                      {item.requestStatus === 'REJECTED' && <Badge variant="danger">Rejected</Badge>}
                    </div>
                    <h3 className="font-bold text-slate-900 dark:text-white text-base mb-1.5">
                      {item.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {item.category} · {item.mode}
                    </p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs font-semibold text-primary-600 dark:text-primary-400">
                    <span>{item.duration}</span>
                    <span className="inline-flex items-center gap-1">
                      {requestingId === item.id ? 'Checking...' : item.requestStatus === 'APPROVED' ? 'Open Registration' : 'Request Approval'}
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Internship Approval / Registration Modal */}
      <Modal
        isOpen={Boolean(selectedInternship)}
        onClose={() => setSelectedInternship(null)}
        title={selectedInternship?.internship.title || 'Internship Access'}
      >
        {selectedInternship && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-500">Approval Status</span>
                {selectedInternship.status === 'APPROVED' ? (
                  <Badge variant="success">Approved by Admin</Badge>
                ) : selectedInternship.status === 'REJECTED' ? (
                  <Badge variant="danger">Rejected</Badge>
                ) : (
                  <Badge variant="warning">Pending Admin Approval</Badge>
                )}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {selectedInternship.internship.company} · {selectedInternship.internship.duration} · {selectedInternship.internship.mode}
              </p>
            </div>

            {selectedInternship.status === 'PENDING_APPROVAL' && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
                <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold mb-1">Waiting for Administrator Approval</p>
                  <p>
                    Your request for <strong>{selectedInternship.internship.title}</strong> has been sent to the Admin Dashboard.
                    Once approved, the Internship Registration &amp; Login portal will unlock here.
                  </p>
                </div>
              </div>
            )}

            {selectedInternship.status === 'REJECTED' && (
              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                <p className="font-semibold mb-1">Request Not Approved</p>
                <p>{selectedInternship.adminNote || 'Please contact your administrator for more details.'}</p>
              </div>
            )}

            {selectedInternship.status === 'APPROVED' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold mb-1">Approved! Registration &amp; Login Unlocked</p>
                    <p>Sign in or register your EduPath student account to proceed with this internship application.</p>
                  </div>
                </div>

                {!isAuthenticated ? (
                  <div className="grid grid-cols-2 gap-3">
                    <Link to="/login" className="btn-primary justify-center text-sm py-2.5">
                      Student Login
                    </Link>
                    <Link to="/register" className="btn-outline justify-center text-sm py-2.5">
                      Student Register
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>Signed in as <strong>{user?.name}</strong> ({user?.email})</span>
                    </div>
                    <a
                      href={selectedInternship.internship.registrationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-primary w-full justify-center text-sm py-2.5"
                    >
                      Proceed to Internship Registration <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
