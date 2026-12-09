import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Map, CheckCircle2, Circle, ArrowRight, Code2, Globe, Brain, Cloud, Shield } from 'lucide-react';
import { Card, Badge } from '../components/ui/Card';

interface RoadmapTrack {
  id: string;
  title: string;
  icon: React.ElementType;
  color: string;
  duration: string;
  summary: string;
  steps: { id: string; title: string; detail: string; linkTo: string; linkLabel: string }[];
}

const ROADMAPS: RoadmapTrack[] = [
  {
    id: 'dsa-placements',
    title: 'DSA & Campus Placement Mastery',
    icon: Code2,
    color: 'from-indigo-600 to-purple-500',
    duration: '12 Weeks',
    summary: 'Structured interview preparation from programming basics to graphs & dynamic programming.',
    steps: [
      { id: 'r1-1', title: 'Language Fundamentals (Python / Java / C)', detail: 'Master loops, functions, OOP, and standard collections.', linkTo: '/courses/python-beginners', linkLabel: 'Open Course' },
      { id: 'r1-2', title: 'Arrays, Strings & Hashing', detail: 'Two pointers, sliding window, prefix sums, frequency maps.', linkTo: '/quizzes/dsa-arrays-strings', linkLabel: 'Take Quiz' },
      { id: 'r1-3', title: 'Linear Structures, Trees & Graphs', detail: 'Stacks, queues, linked lists, BSTs, BFS/DFS, Dijkstra.', linkTo: '/coding', linkLabel: 'Practice in Arena' },
      { id: 'r1-4', title: 'CS Core: DBMS, OS & Networks', detail: 'Normalization, SQL joins, scheduling, paging, TCP/HTTP.', linkTo: '/courses/interview-prep', linkLabel: 'Interview Kit' },
    ],
  },
  {
    id: 'fullstack',
    title: 'Full-Stack Web Engineering',
    icon: Globe,
    color: 'from-emerald-600 to-teal-500',
    duration: '14 Weeks',
    summary: 'Build responsive frontend apps with React & TypeScript and REST backends with Node.js & SQL.',
    steps: [
      { id: 'r2-1', title: 'HTML5, CSS3 & Git/GitHub', detail: 'Semantic markup, Flexbox/Grid, and collaborative PR workflows.', linkTo: '/courses/git-github', linkLabel: 'Git Course' },
      { id: 'r2-2', title: 'Modern JavaScript & React', detail: 'DOM events, async/await, components, hooks, and routing.', linkTo: '/quizzes/js-dom-events', linkLabel: 'JS Quiz' },
      { id: 'r2-3', title: 'Node.js, Express & SQL Databases', detail: 'REST APIs, JWT auth, input validation, and PostgreSQL/SQL.', linkTo: '/courses/fullstack-web', linkLabel: 'Full-Stack Course' },
    ],
  },
  {
    id: 'aiml',
    title: 'AI & Machine Learning Engineer',
    icon: Brain,
    color: 'from-purple-600 to-violet-500',
    duration: '16 Weeks',
    summary: 'Python data science foundations, supervised/unsupervised ML, and neural networks.',
    steps: [
      { id: 'r3-1', title: 'Python & Linear Algebra Foundations', detail: 'Data structures, NumPy arrays, probability, and calculus.', linkTo: '/courses/python-beginners', linkLabel: 'Python Course' },
      { id: 'r3-2', title: 'Supervised & Unsupervised ML', detail: 'Regression, Decision Trees, SVM, K-Means, cross-validation.', linkTo: '/courses/ai-basics', linkLabel: 'AI Basics' },
      { id: 'r3-3', title: 'SQL & Data Pipelines', detail: 'Querying and aggregating structured datasets cleanly.', linkTo: '/courses/sql-database', linkLabel: 'SQL Course' },
    ],
  },
  {
    id: 'cloud-sec',
    title: 'Cloud & Cybersecurity Foundations',
    icon: Cloud,
    color: 'from-sky-600 to-blue-500',
    duration: '10 Weeks',
    summary: 'Networking, Linux/OS internals, defensive web security, and AWS/GCP cloud architectures.',
    steps: [
      { id: 'r4-1', title: 'Computer Networks & OS Internals', detail: 'TCP/IP, DNS, HTTPS, processes, permissions.', linkTo: '/quizzes/cn-protocols', linkLabel: 'CN Quiz' },
      { id: 'r4-2', title: 'Defensive Cybersecurity', detail: 'OWASP Top 10, parameterized queries, encryption, hashing.', linkTo: '/courses/cybersecurity-fundamentals', linkLabel: 'Security Course' },
      { id: 'r4-3', title: 'Cloud Architecture & IAM', detail: 'Compute, object storage, VPCs, and cloud skill academies.', linkTo: '/courses/cloud-essentials', linkLabel: 'Cloud Course' },
    ],
  },
];

const STORAGE_KEY = 'edupath_roadmap_checks_v1';

export default function RoadmapsPage() {
  const [checked, setChecked] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const toggleStep = (stepId: string) => {
    setChecked((prev) => {
      const next = prev.includes(stepId) ? prev.filter((x) => x !== stepId) : [...prev, stepId];
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  };

  return (
    <div className="pt-16 min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="bg-gradient-to-br from-slate-900 via-primary-950 to-slate-900 py-14 px-4 text-white border-b border-slate-800">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-4 py-1.5 text-xs font-semibold text-secondary-300 mb-4">
            <Map className="w-4 h-4" /> Guided Engineering Paths
          </div>
          <h1 className="text-4xl font-black mb-3">Career Roadmaps</h1>
          <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto">
            Follow step-by-step skill tracks tailored for engineering students and check off milestones as you progress.
          </p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid md:grid-cols-2 gap-6">
        {ROADMAPS.map((track) => {
          const Icon = track.icon || Shield;
          const doneCount = track.steps.filter((s) => checked.includes(s.id)).length;
          const pct = Math.round((doneCount / track.steps.length) * 100);

          return (
            <Card key={track.id} className="flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${track.color} text-white flex items-center justify-center shrink-0`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="font-bold text-lg text-slate-900 dark:text-white">{track.title}</h2>
                      <span className="text-xs text-slate-500">Estimated: {track.duration}</span>
                    </div>
                  </div>
                  <Badge variant={pct === 100 ? 'success' : 'primary'}>{pct}%</Badge>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">{track.summary}</p>
                <div className="progress-bar mb-5">
                  <div className="progress-fill" style={{ width: `${pct}%` }} />
                </div>

                <div className="space-y-3">
                  {track.steps.map((step) => {
                    const isDone = checked.includes(step.id);
                    return (
                      <div
                        key={step.id}
                        className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-900/50 flex items-start justify-between gap-3"
                      >
                        <button
                          onClick={() => toggleStep(step.id)}
                          className="flex items-start gap-2.5 text-left flex-1"
                        >
                          {isDone ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                          )}
                          <div>
                            <div className={`text-sm font-semibold ${isDone ? 'line-through text-slate-400' : 'text-slate-900 dark:text-white'}`}>
                              {step.title}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5">{step.detail}</div>
                          </div>
                        </button>
                        <Link
                          to={step.linkTo}
                          className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline inline-flex items-center gap-1 shrink-0 mt-0.5"
                        >
                          {step.linkLabel} <ArrowRight className="w-3 h-3" />
                        </Link>
                      </div>
                    );
                  })}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
