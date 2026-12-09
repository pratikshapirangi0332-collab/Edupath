import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Send,
  Save,
  BookOpen,
  Clock,
  Edit3,
  Sparkles,
} from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Card, Badge } from '../components/ui/Card';
import { BRANCHES, COURSE_CATEGORIES, SEMESTERS } from '../constants';
import { phpApi } from '../lib/api';
import { getApiError } from '../lib/utils';
import toast from 'react-hot-toast';

interface LessonDraft {
  title: string;
  description: string;
  videoUrl: string;
  notes: string;
  quizQuestion: string;
  durationMinutes: number;
}

interface SubmittedCourse {
  id: string;
  title: string;
  category: string;
  level: string;
  duration: number;
  description: string;
  thumbnailUrl?: string;
  objectives: string[];
  modules: Array<{ id: string; title: string; lessons: any[] }>;
  status: string;
  reviewFeedback?: string | null;
}

const EMPTY_LESSON: LessonDraft = {
  title: '',
  description: '',
  videoUrl: '',
  notes: '',
  quizQuestion: '',
  durationMinutes: 15,
};

export default function CreateCoursePage() {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(COURSE_CATEGORIES[0]);
  const [level, setLevel] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [branch, setBranch] = useState('All Branches');
  const [semester, setSemester] = useState(0);
  const [duration, setDuration] = useState(6);
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [objectivesText, setObjectivesText] = useState('');
  const [moduleTitle, setModuleTitle] = useState('Module 1: Core Foundations');
  const [lessons, setLessons] = useState<LessonDraft[]>([{ ...EMPTY_LESSON }]);

  const [myCourses, setMyCourses] = useState<SubmittedCourse[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadMyCourses = useCallback(async () => {
    setLoadingList(true);
    try {
      const res = await phpApi.get('/courses/my');
      setMyCourses(res.data?.data || []);
    } catch {
      // ignore if offline
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadMyCourses();
  }, [loadMyCourses]);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setCategory(COURSE_CATEGORIES[0]);
    setLevel('beginner');
    setDuration(6);
    setDescription('');
    setThumbnailUrl('');
    setObjectivesText('');
    setModuleTitle('Module 1: Core Foundations');
    setLessons([{ ...EMPTY_LESSON }]);
  };

  const handleEdit = (c: SubmittedCourse) => {
    setEditingId(c.id);
    setTitle(c.title);
    setCategory(c.category);
    setLevel((c.level as any) || 'beginner');
    setDuration(c.duration);
    setDescription(c.description);
    setThumbnailUrl(c.thumbnailUrl || '');
    setObjectivesText((c.objectives || []).join('\n'));
    const mod = c.modules?.[0];
    setModuleTitle(mod?.title || 'Module 1: Core Foundations');
    setLessons(
      mod?.lessons?.length
        ? mod.lessons.map((l: any) => ({
            title: l.title || '',
            description: l.description || '',
            videoUrl: l.videoUrl || '',
            notes: l.resourceNotes || '',
            quizQuestion: l.practiceQuestion?.question || '',
            durationMinutes: l.durationMinutes || 15,
          }))
        : [{ ...EMPTY_LESSON }]
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSave = async (submitForReview: boolean) => {
    setSaving(true);
    try {
      const objectives = objectivesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const payload = {
        title,
        category,
        level,
        branch,
        semester,
        duration,
        description,
        thumbnailUrl,
        objectives,
        moduleTitle,
        lessons,
        submitForReview,
      };

      if (editingId) {
        await phpApi.patch(`/courses/${editingId}`, payload);
      } else {
        await phpApi.post('/courses', payload);
      }

      toast.success(
        submitForReview
          ? 'Submitted! Status is Pending Admin Review.'
          : 'Course saved as Draft.'
      );
      resetForm();
      await loadMyCourses();
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setSaving(false);
    }
  };

  const updateLesson = (idx: number, field: keyof LessonDraft, value: string | number) => {
    setLessons((prev) => prev.map((l, i) => (i === idx ? { ...l, [field]: value } : l)));
  };

  return (
    <div className="pt-20 min-h-screen bg-slate-50 dark:bg-slate-950 pb-16">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-600 dark:text-cyan-400 hover:underline mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Trending Courses
          </Link>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Create &amp; Upload Course
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            Build and submit educational courses for administrator review. Approved courses are published to Trending Courses.
          </p>
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Course Creation Form */}
          <Card className="lg:col-span-7 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-primary-600" />
                <span>{editingId ? 'Edit & Resubmit Course' : 'Course Details'}</span>
              </h2>
              {editingId && (
                <button type="button" onClick={resetForm} className="text-xs text-slate-500 hover:underline">
                  Cancel Edit
                </button>
              )}
            </div>

            <Input
              label="Course Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Operating Systems & Concurrency Essentials"
              required
            />

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Category *
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="input text-xs py-2"
                >
                  {COURSE_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Difficulty *
                </label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value as any)}
                  className="input text-xs py-2"
                >
                  <option value="beginner">Beginner</option>
                  <option value="intermediate">Intermediate</option>
                  <option value="advanced">Advanced</option>
                </select>
              </div>
              <Input
                label="Duration (hours)"
                type="number"
                min={1}
                max={200}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
              />
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Engineering Branch
                </label>
                <select
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  className="input text-xs py-2"
                >
                  <option value="All Branches">All Branches</option>
                  {BRANCHES.map((b) => (
                    <option key={b.value} value={b.value}>{b.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Target Semester
                </label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(Number(e.target.value))}
                  className="input text-xs py-2"
                >
                  <option value={0}>All Semesters</option>
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>Semester {s}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Course Description *
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe what students will learn (minimum 20 characters)..."
                className="input text-sm"
              />
            </div>

            <Input
              label="Course Thumbnail URL (optional https://)"
              type="url"
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
              placeholder="https://..."
            />

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Learning Objectives (one per line)
              </label>
              <textarea
                rows={3}
                value={objectivesText}
                onChange={(e) => setObjectivesText(e.target.value)}
                placeholder={'Understand process scheduling\nBuild multi-threaded programs'}
                className="input text-xs"
              />
            </div>

            <Input
              label="Module Title"
              value={moduleTitle}
              onChange={(e) => setModuleTitle(e.target.value)}
            />

            {/* Lessons */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Lessons ({lessons.length})
                </span>
                <button
                  type="button"
                  onClick={() => setLessons((prev) => [...prev, { ...EMPTY_LESSON }])}
                  className="inline-flex items-center gap-1 text-xs font-bold text-primary-600 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Lesson
                </button>
              </div>

              {lessons.map((l, idx) => (
                <div
                  key={idx}
                  className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold">Lesson {idx + 1}</span>
                    {lessons.length > 1 && (
                      <button
                        type="button"
                        onClick={() => setLessons((prev) => prev.filter((_, i) => i !== idx))}
                        className="text-rose-500 p-1"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <Input
                    placeholder="Lesson title *"
                    value={l.title}
                    onChange={(e) => updateLesson(idx, 'title', e.target.value)}
                  />
                  <Input
                    placeholder="Authorized video link (https://...) or leave blank"
                    value={l.videoUrl}
                    onChange={(e) => updateLesson(idx, 'videoUrl', e.target.value)}
                  />
                  <Input
                    placeholder="Lesson notes / summary"
                    value={l.notes}
                    onChange={(e) => updateLesson(idx, 'notes', e.target.value)}
                  />
                  <Input
                    placeholder="Concept check question (optional)"
                    value={l.quizQuestion}
                    onChange={(e) => updateLesson(idx, 'quizQuestion', e.target.value)}
                  />
                </div>
              ))}
            </div>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <Button
                type="button"
                variant="outline"
                isLoading={saving}
                onClick={() => handleSave(false)}
                leftIcon={<Save className="w-4 h-4" />}
              >
                Save Draft
              </Button>
              <Button
                type="button"
                variant="primary"
                isLoading={saving}
                onClick={() => handleSave(true)}
                leftIcon={<Send className="w-4 h-4" />}
              >
                Submit for Admin Review
              </Button>
            </div>
          </Card>

          {/* Creator Submissions Status */}
          <Card className="lg:col-span-5 space-y-4">
            <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-cyan-500" />
              <span>Your Submissions ({myCourses.length})</span>
            </h2>

            {loadingList ? (
              <p className="text-xs text-slate-500">Loading submissions...</p>
            ) : myCourses.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">
                <BookOpen className="w-8 h-8 mx-auto mb-2 text-slate-400" />
                No courses submitted yet.
              </div>
            ) : (
              <div className="space-y-3">
                {myCourses.map((c) => (
                  <div
                    key={c.id}
                    className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-slate-900 dark:text-white">{c.title}</h3>
                        <p className="text-[11px] text-slate-500">
                          {c.category} · {c.level} · {c.duration}h
                        </p>
                      </div>
                      <Badge
                        variant={
                          c.status === 'PUBLISHED'
                            ? 'success'
                            : c.status === 'REJECTED'
                            ? 'danger'
                            : 'warning'
                        }
                      >
                        {c.status.replace('_', ' ')}
                      </Badge>
                    </div>

                    {c.reviewFeedback && (
                      <p className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 p-2 rounded-lg">
                        Admin Feedback: {c.reviewFeedback}
                      </p>
                    )}

                    {(c.status === 'DRAFT' || c.status === 'REJECTED') && (
                      <button
                        type="button"
                        onClick={() => handleEdit(c)}
                        className="inline-flex items-center gap-1 text-xs font-bold text-primary-600 hover:underline"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit &amp; Resubmit
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
