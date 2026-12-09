import { useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLearning } from '../contexts/LearningContext';
import { Avatar, Badge, Card, ProgressRing } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Input';
import { useForm } from 'react-hook-form';
import { BRANCHES, SEMESTERS } from '../constants';
import { COURSES_DATA } from '../data/coursesData';
import toast from 'react-hot-toast';
import { getApiError, getBranchLabel } from '../lib/utils';
import {
  User, BookOpen, Award, BarChart2, Brain, Settings,
  Plus, X, Camera, LogOut, ArrowLeft
} from 'lucide-react';

const tabs = [
  { id: 'personal', label: 'Personal Info', icon: User },
  { id: 'skills', label: 'Skills', icon: Brain },
  { id: 'activity', label: 'Learning Activity', icon: BarChart2 },
  { id: 'certificates', label: 'Certificates', icon: Award },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const commonSkills = [
  'Python', 'Java', 'JavaScript', 'HTML/CSS', 'React', 'Node.js',
  'SQL', 'C Programming', 'DSA', 'Git', 'Machine Learning', 'Problem Solving',
];

export default function ProfilePage() {
  const { user, updateProfile, uploadAvatar, logout, resolveMediaUrl } = useAuth();
  const { progress } = useLearning();
  const [activeTab, setActiveTab] = useState('personal');
  const [skills, setSkills] = useState<string[]>(user?.skills || []);
  const [newSkill, setNewSkill] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isUsnPending = !user?.usn || user.usn.startsWith('PENDING-') || user.usn.startsWith('GOOG');

  const { register, handleSubmit } = useForm({
    defaultValues: {
      name: user?.name || '',
      usn: isUsnPending ? '' : user?.usn || '',
      phone: user?.phone || '',
      college: user?.college || '',
      branch: user?.branch || 'CSE',
      semester: user?.semester || 5,
      bio: user?.bio || '',
    },
  });

  if (!user) return null;

  const onSubmit = async (data: Record<string, unknown>) => {
    setSaving(true);
    try {
      await updateProfile({ ...data, skills } as Partial<typeof user>);
      toast.success('Profile updated successfully!');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast.error('Image must be smaller than 3 MB.');
      return;
    }
    setUploadingPhoto(true);
    try {
      await uploadAvatar(file);
      toast.success('Profile picture updated!');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setUploadingPhoto(false);
    }
  };

  const addSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (trimmed && !skills.includes(trimmed)) {
      setSkills((prev) => [...prev, trimmed]);
      setNewSkill('');
    }
  };

  const removeSkill = (skill: string) => {
    setSkills((prev) => prev.filter((s) => s !== skill));
  };

  const completenessFields = [user.name, user.branch, user.college, user.bio, skills.length > 0, user.profilePhoto];
  const profilePercent = Math.round(
    (completenessFields.filter(Boolean).length / completenessFields.length) * 100
  );

  const enrolledCourses = COURSES_DATA.filter((c) => progress.enrolledCourses.includes(c.id));
  const totalLessonsCompleted = Object.values(progress.completedLessons).reduce((acc, arr) => acc + arr.length, 0);
  const avgScore =
    progress.quizAttempts.length > 0
      ? Math.round(progress.quizAttempts.reduce((s, a) => s + a.percentage, 0) / progress.quizAttempts.length)
      : 0;

  return (
    <div className="pt-8 pb-16 min-h-screen bg-slate-50 dark:bg-slate-950">
      <div className="max-w-5xl mx-auto px-4 py-4">
        <div className="flex items-center justify-between mb-6">
          <Link to="/dashboard" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:underline">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
          <Button variant="ghost" size="sm" onClick={logout} leftIcon={<LogOut className="w-4 h-4" />} className="text-red-500">
            Sign Out
          </Button>
        </div>

        {/* Profile header */}
        <div className="card p-6 sm:p-8 mb-8">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
            <div className="relative">
              <Avatar src={resolveMediaUrl(user.profilePhoto)} name={user.name} size="xl" />
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="hidden"
                onChange={handleAvatarChange}
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload profile picture"
                className="absolute bottom-0 right-0 w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center text-white hover:bg-primary-700 transition-colors shadow"
              >
                <Camera className="w-4 h-4" />
              </button>
            </div>
            <div className="text-center sm:text-left flex-1">
              <h1 className="text-2xl font-black text-slate-900 dark:text-white">{user.name}</h1>
              <p className="text-slate-600 dark:text-slate-400 text-sm">{user.email}</p>
              <div className="flex flex-wrap gap-2 mt-3 justify-center sm:justify-start">
                <Badge variant="primary">{getBranchLabel(user.branch)}</Badge>
                <Badge variant="secondary">Semester {user.semester}</Badge>
                <Badge variant="neutral">{user.college}</Badge>
                <Badge variant="accent">{user.role === 'admin' ? 'Admin' : 'Student'}</Badge>
              </div>
            </div>
            <div className="flex flex-col items-center gap-2">
              <ProgressRing progress={profilePercent} size={80} />
              <span className="text-xs text-slate-500">Profile Complete</span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto gap-1 mb-6 bg-white dark:bg-slate-800 p-1 rounded-2xl border border-slate-200 dark:border-slate-700">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all flex-1 justify-center ${
                activeTab === id
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400'
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </button>
          ))}
        </div>

        {/* Personal Info Tab */}
        {activeTab === 'personal' && (
          <Card>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              <User className="w-5 h-5 text-primary-600" /> Personal & Academic Information
            </h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div className="grid sm:grid-cols-2 gap-5">
                <Input label="Full Name" required {...register('name')} />
                <Input label="Email Address" type="email" value={user.email} disabled hint="Email cannot be changed" />
                <Input label="Phone Number" type="tel" {...register('phone')} />
                <Input
                  label="USN"
                  placeholder="e.g., 1RV24CS042"
                  disabled={!isUsnPending}
                  hint={isUsnPending ? 'Enter your official USN to complete your academic profile' : 'USN cannot be changed'}
                  {...register('usn')}
                />
                <Select label="Engineering Branch" options={BRANCHES} required {...register('branch')} />
                <Select
                  label="Current Semester"
                  options={SEMESTERS.map((s) => ({ value: s, label: `Semester ${s}` }))}
                  required
                  {...register('semester', { valueAsNumber: true })}
                />
                <div className="sm:col-span-2">
                  <Input label="College Name" required {...register('college')} />
                </div>
                <div className="sm:col-span-2">
                  <Textarea label="Bio" placeholder="Tell others about your engineering interests..." rows={3} {...register('bio')} />
                </div>
              </div>
              <Button type="submit" variant="primary" isLoading={saving}>
                Save Changes
              </Button>
            </form>
          </Card>
        )}

        {/* Skills Tab */}
        {activeTab === 'skills' && (
          <Card>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              <Brain className="w-5 h-5 text-primary-600" /> My Skills
            </h2>
            <div className="mb-6">
              <div className="flex gap-2 mb-4">
                <input
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill(newSkill))}
                  placeholder="Type a skill and press Enter..."
                  className="input flex-1"
                />
                <Button type="button" onClick={() => addSkill(newSkill)} variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                  Add
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mb-4">
                {commonSkills
                  .filter((s) => !skills.includes(s))
                  .slice(0, 8)
                  .map((skill) => (
                    <button
                      key={skill}
                      onClick={() => addSkill(skill)}
                      className="badge bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 hover:bg-primary-100 hover:text-primary-700 transition-all cursor-pointer"
                    >
                      + {skill}
                    </button>
                  ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {skills.map((skill) => (
                  <span key={skill} className="badge-primary flex items-center gap-1.5 pr-1">
                    {skill}
                    <button onClick={() => removeSkill(skill)} className="hover:text-red-500 transition-colors">
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>
            <Button
              onClick={() =>
                onSubmit({
                  name: user.name,
                  phone: user.phone,
                  college: user.college,
                  branch: user.branch,
                  semester: user.semester,
                  bio: user.bio,
                })
              }
              variant="primary"
              isLoading={saving}
            >
              Save Skills
            </Button>
          </Card>
        )}

        {/* Learning Activity Tab */}
        {activeTab === 'activity' && (
          <Card>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-primary-600" /> Learning Activity
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {[
                { label: 'Courses Enrolled', value: String(enrolledCourses.length) },
                { label: 'Lessons Completed', value: String(totalLessonsCompleted) },
                { label: 'Quiz Attempts', value: String(progress.quizAttempts.length) },
                { label: 'Avg Quiz Score', value: progress.quizAttempts.length ? `${avgScore}%` : '—' },
              ].map(({ label, value }) => (
                <div key={label} className="text-center p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                  <div className="text-2xl font-bold text-primary-600">{value}</div>
                  <div className="text-xs text-slate-600 dark:text-slate-400">{label}</div>
                </div>
              ))}
            </div>
            <div className="space-y-3">
              {enrolledCourses.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-4">Enroll in a course to track progress here.</p>
              ) : (
                enrolledCourses.map((course) => {
                  const total = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
                  const done = (progress.completedLessons[course.id] || []).length;
                  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
                  return (
                    <div key={course.id} className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/20 rounded-xl flex items-center justify-center">
                        <BookOpen className="w-5 h-5 text-primary-600" />
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between mb-1">
                          <span className="font-medium text-slate-900 dark:text-white text-sm">{course.title}</span>
                          <span className="text-sm text-slate-500">{pct}%</span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        )}

        {/* Certificates Tab */}
        {activeTab === 'certificates' && (
          <Card>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
              <Award className="w-5 h-5 text-primary-600" /> Certificates
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
              Manage and download your course completion certificates in the dedicated Certificates portal.
            </p>
            <Link to="/dashboard/certificates" className="btn-primary text-sm">
              Open My Certificates →
            </Link>
          </Card>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <Card>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-6 flex items-center gap-2">
              <Settings className="w-5 h-5 text-primary-600" /> Learning & Privacy Preferences
            </h2>
            <div className="space-y-4">
              {[
                { label: 'Show my profile to other students', defaultVal: true },
                { label: 'Appear on quiz leaderboard', defaultVal: true },
                { label: 'Deadline reminder notifications', defaultVal: true },
              ].map(({ label, defaultVal }) => (
                <div key={label} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-700/50 rounded-xl">
                  <span className="text-sm font-medium text-slate-900 dark:text-white">{label}</span>
                  <input type="checkbox" defaultChecked={defaultVal} className="w-4 h-4 accent-primary-600" />
                </div>
              ))}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
