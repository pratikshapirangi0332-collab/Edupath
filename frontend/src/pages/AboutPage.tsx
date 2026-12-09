import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen, Brain, Code2, GraduationCap, Briefcase, Upload,
  Award, TrendingUp, Target, Eye, Heart, Send, CheckCircle2,
  Users, Compass, ShieldCheck
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Input, Textarea } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import api from '../lib/api';
import toast from 'react-hot-toast';

const OFFERINGS = [
  { icon: BookOpen, title: 'Structured Technical Courses', desc: 'Curated beginner-to-advanced engineering courses with syllabus modules, verified YouTube video lessons, and code examples.' },
  { icon: Brain, title: 'Interactive Practice Quizzes', desc: 'Timed subject quizzes with instant scoring, question navigation, explanations, and topic progress tracking.' },
  { icon: Code2, title: 'Coding Arena', desc: '32+ LeetCode-style problems across Beginner, Intermediate, and Advanced levels in C, C++, Java, Python, and JavaScript.' },
  { icon: GraduationCap, title: 'VTU Academic Resources', desc: 'Branch- and semester-wise subject maps, official VTU portal links, academic calendar, and PYQ organization.' },
  { icon: Upload, title: 'Student Notes Sharing', desc: 'Upload, preview, search, and download PDF study notes and question papers with permission-aware sharing.' },
  { icon: Briefcase, title: 'Internship & Academy Discovery', desc: 'Direct links to verified internship platforms (AICTE, Internshala, Unstop) and free industry training academies.' },
  { icon: TrendingUp, title: 'Career Roadmaps & Planner', desc: 'Structured role roadmaps, weekly timetable planner, and task tracking in your personal student dashboard.' },
  { icon: Award, title: 'Progress & Certificates', desc: 'Track course completion, quiz averages, coding milestones, and generate verifiable course certificates.' },
];

const WHY_CHOOSE = [
  { icon: Compass, title: 'All-in-One Engineering Hub', desc: 'Stop jumping between scattered blogs, drives, and portals—keep courses, coding, notes, and internships in one place.' },
  { icon: ShieldCheck, title: 'Honest & Transparent Data', desc: 'Official external portals are clearly verified, sample listings are explicitly labelled, and VTU disclaimers are always visible.' },
  { icon: Users, title: 'Built for Every Branch', desc: 'Supports CSE, ISE, AIML, ECE, EEE, Mechanical, Civil, and other engineering streams from 1st to 8th semester.' },
];

export default function AboutPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedMode, setSubmittedMode] = useState<'backend' | 'demo' | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      toast.error('Please fill in all fields.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      toast.error('Please enter a valid email address.');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/contact', {
        name: name.trim(),
        email: email.trim(),
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubmittedMode('backend');
      toast.success('Message saved by EduPath backend!');
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch {
      setSubmittedMode('demo');
      toast('Backend offline — message validated in Demo Mode (not sent externally).', { icon: 'ℹ️' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-16 min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="bg-gradient-to-br from-slate-950 via-primary-950 to-accent-950 py-16 px-4 text-white border-b border-slate-800">
        <div className="max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-4 py-1.5 text-xs font-semibold text-secondary-300 mb-4">
            About EduPath
          </div>
          <h1 className="text-4xl sm:text-5xl font-black mb-4 leading-tight">
            Empowering Every Engineering Student to Grow.
          </h1>
          <p className="text-slate-300 text-lg max-w-3xl mx-auto">
            Learn. Practice. Grow. Achieve. — Bringing structured programming courses, academic resources, coding practice, and career discovery into one focused workspace.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        {/* Story, Mission, Vision */}
        <section className="grid md:grid-cols-3 gap-6">
          <Card>
            <div className="w-11 h-11 rounded-xl bg-primary-100 dark:bg-primary-900/30 text-primary-600 flex items-center justify-center mb-4">
              <Heart className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Our Story</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Engineering students often have to juggle dozens of disconnected websites to find programming courses, VTU study notes, previous-year papers, coding problems, and internship listings. EduPath was created to unify these essentials into one dependable academic companion.
            </p>
          </Card>

          <Card>
            <div className="w-11 h-11 rounded-xl bg-secondary-100 dark:bg-secondary-900/30 text-secondary-600 flex items-center justify-center mb-4">
              <Target className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Our Mission</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              To make high-quality technical learning, hands-on coding practice, and structured career development resources accessible to every engineering student—regardless of college or location.
            </p>
          </Card>

          <Card>
            <div className="w-11 h-11 rounded-xl bg-accent-100 dark:bg-accent-900/30 text-accent-600 flex items-center justify-center mb-4">
              <Eye className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Our Vision</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              To become a trusted, student-first learning companion that guides engineering undergraduates from their very first “Hello World” to confident technical interviews and meaningful engineering careers.
            </p>
          </Card>
        </section>

        {/* What EduPath Offers */}
        <section>
          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white mb-2">What EduPath Offers</h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm max-w-2xl mx-auto">
              Every module in EduPath works together to support both semester academics and industry readiness.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {OFFERINGS.map(({ icon: Icon, title, desc }) => (
              <Card key={title} hover>
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-600 to-accent-500 text-white flex items-center justify-center mb-3">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-slate-900 dark:text-white text-sm mb-1.5">{title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</p>
              </Card>
            ))}
          </div>
        </section>

        {/* Why Choose EduPath & Who Can Use */}
        <section className="grid lg:grid-cols-3 gap-6">
          {WHY_CHOOSE.map(({ icon: Icon, title, desc }) => (
            <Card key={title} className="bg-gradient-to-br from-white to-slate-50 dark:from-slate-800 dark:to-slate-900">
              <Icon className="w-7 h-7 text-primary-600 mb-3" />
              <h3 className="font-bold text-slate-900 dark:text-white mb-2">{title}</h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">{desc}</p>
            </Card>
          ))}
        </section>

        <Card className="bg-gradient-to-r from-primary-600 to-accent-600 text-white border-0 p-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h2 className="text-2xl font-black mb-2">Who Can Use EduPath?</h2>
              <p className="text-primary-100 text-sm max-w-2xl">
                Students across CSE, ISE, AI & ML, ECE, EEE, Mechanical, Civil, and all engineering semesters—whether preparing for university internals, building projects, or practicing for campus placements.
              </p>
            </div>
            <Link to="/courses" className="bg-white text-primary-700 font-bold text-sm px-6 py-3 rounded-xl hover:bg-primary-50 transition-colors shrink-0 text-center">
              Explore Courses →
            </Link>
          </div>
        </Card>

        {/* Contact Section */}
        <section id="contact" className="scroll-mt-24">
          <div className="max-w-2xl mx-auto">
            <Card className="p-6 sm:p-8">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-1">Contact Us</h2>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  Have feedback, a VTU resource suggestion, or a partnership inquiry? Send us a message.
                </p>
              </div>

              {submittedMode === 'backend' && (
                <div className="mb-5 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-sm text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 shrink-0" />
                  Thank you! Your message has been recorded in the EduPath backend database.
                </div>
              )}

              {submittedMode === 'demo' && (
                <div className="mb-5 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-xs sm:text-sm text-amber-800 dark:text-amber-300">
                  <strong>Demo State:</strong> Your form passed validation, but the backend API is currently offline/unconfigured so no email was sent. Start the backend server to persist contact messages.
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input
                    label="Full Name"
                    required
                    placeholder="Your name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    required
                    placeholder="you@college.edu"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <Input
                  label="Subject"
                  required
                  placeholder="How can we help?"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
                <Textarea
                  label="Message"
                  required
                  rows={4}
                  placeholder="Write your message here..."
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                />
                <Button
                  type="submit"
                  variant="primary"
                  isLoading={submitting}
                  className="w-full"
                  leftIcon={<Send className="w-4 h-4" />}
                >
                  Send Message
                </Button>
              </form>
            </Card>
          </div>
        </section>
      </div>
    </div>
  );
}
