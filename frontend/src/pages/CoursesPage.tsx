import { useState, useMemo, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  SlidersHorizontal,
  BookOpen,
  Clock,
  CheckCircle2,
  Bookmark,
  ChevronRight,
  Sparkles,
  X,
  RotateCcw,
  PlusCircle,
} from 'lucide-react';
import { Badge } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { BRANCHES, COURSE_CATEGORIES, SEMESTERS } from '../constants';
import { COURSES_DATA, type CourseItem } from '../data/coursesData';
import { useLearning } from '../contexts/LearningContext';
import { phpApi } from '../lib/api';
import toast from 'react-hot-toast';

type DurationFilter = 'all' | 'short' | 'medium' | 'long';
type StatusFilter = 'all' | 'not_started' | 'in_progress' | 'completed';

export default function CoursesPage() {
  const [searchParams] = useSearchParams();
  const [search, setSearch] = useState(() => searchParams.get('q') || '');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
    const c = searchParams.get('category');
    return c ? [c] : [];
  });
  const [selectedLevels, setSelectedLevels] = useState<string[]>([]);
  const [selectedBranch, setSelectedBranch] = useState('');
  const [selectedSemester, setSelectedSemester] = useState('');
  const [durationFilter, setDurationFilter] = useState<DurationFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [publishedExtraCourses, setPublishedExtraCourses] = useState<CourseItem[]>([]);

  const { progress, enrollInCourse, toggleSaveCourse } = useLearning();

  useEffect(() => {
    const cat = searchParams.get('category');
    const q = searchParams.get('q');
    if (cat) setSelectedCategories([cat]);
    if (q !== null) setSearch(q);
  }, [searchParams]);

  // Fetch published student-created courses approved by admin
  useEffect(() => {
    phpApi
      .get('/courses')
      .then((res) => {
        const list = res.data?.data;
        if (Array.isArray(list)) {
          setPublishedExtraCourses(list);
        }
      })
      .catch(() => {
        // Fallback to curated catalog if endpoint returns none
      });
  }, []);

  const allCourses = useMemo(() => {
    const ids = new Set(COURSES_DATA.map((c) => c.id));
    const extras = publishedExtraCourses.filter((c) => !ids.has(c.id));
    return [...extras, ...COURSES_DATA];
  }, [publishedExtraCourses]);

  const toggleCategory = (cat: string) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const toggleLevel = (lvl: string) => {
    setSelectedLevels((prev) =>
      prev.includes(lvl) ? prev.filter((l) => l !== lvl) : [...prev, lvl]
    );
  };

  const clearFilters = () => {
    setSearch('');
    setSelectedCategories([]);
    setSelectedLevels([]);
    setSelectedBranch('');
    setSelectedSemester('');
    setDurationFilter('all');
    setStatusFilter('all');
  };

  const activeFilterCount =
    (search.trim() ? 1 : 0) +
    selectedCategories.length +
    selectedLevels.length +
    (selectedBranch ? 1 : 0) +
    (selectedSemester ? 1 : 0) +
    (durationFilter !== 'all' ? 1 : 0) +
    (statusFilter !== 'all' ? 1 : 0);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allCourses.filter((c) => {
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.description.toLowerCase().includes(q) &&
        !c.category.toLowerCase().includes(q)
      ) {
        return false;
      }

      if (
        selectedCategories.length > 0 &&
        !selectedCategories.includes(c.category)
      ) {
        return false;
      }

      if (selectedLevels.length > 0 && !selectedLevels.includes(c.level)) {
        return false;
      }

      const courseBranch = (c as any).branch || 'All Branches';
      if (
        selectedBranch &&
        courseBranch !== 'All Branches' &&
        courseBranch !== selectedBranch
      ) {
        return false;
      }

      const courseSem = Number((c as any).semester || 0);
      if (selectedSemester && courseSem !== 0 && String(courseSem) !== selectedSemester) {
        return false;
      }

      if (durationFilter === 'short' && c.duration >= 10) return false;
      if (durationFilter === 'medium' && (c.duration < 10 || c.duration > 20)) return false;
      if (durationFilter === 'long' && c.duration <= 20) return false;

      const totalLessons = c.modules.reduce((acc, m) => acc + m.lessons.length, 0);
      const doneLessons = (progress.completedLessons[c.id] || []).length;
      const isCompleted = totalLessons > 0 && doneLessons >= totalLessons;
      const isInProgress = (progress.enrolledCourses.includes(c.id) || doneLessons > 0) && !isCompleted;

      if (statusFilter === 'not_started' && (isInProgress || isCompleted)) return false;
      if (statusFilter === 'in_progress' && !isInProgress) return false;
      if (statusFilter === 'completed' && !isCompleted) return false;

      return true;
    });
  }, [
    allCourses,
    search,
    selectedCategories,
    selectedLevels,
    selectedBranch,
    selectedSemester,
    durationFilter,
    statusFilter,
    progress.completedLessons,
    progress.enrolledCourses,
  ]);

  const filterSidebarContent = (
    <div className="space-y-6">
      {/* Search */}
      <div>
        <label
          htmlFor="trending-search"
          className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2"
        >
          Search Courses
        </label>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
          <input
            id="trending-search"
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search courses..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {/* Category */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          Category
        </h3>
        <div className="space-y-1.5 max-h-64 overflow-y-auto pr-1">
          {COURSE_CATEGORIES.map((cat) => (
            <label
              key={cat}
              className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer hover:text-primary-600 dark:hover:text-cyan-400"
            >
              <input
                type="checkbox"
                checked={selectedCategories.includes(cat)}
                onChange={() => toggleCategory(cat)}
                className="rounded border-slate-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500 w-3.5 h-3.5"
              />
              <span>{cat}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Difficulty Level */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          Difficulty Level
        </h3>
        <div className="space-y-1.5">
          {(['beginner', 'intermediate', 'advanced'] as const).map((lvl) => (
            <label
              key={lvl}
              className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer capitalize hover:text-primary-600 dark:hover:text-cyan-400"
            >
              <input
                type="checkbox"
                checked={selectedLevels.includes(lvl)}
                onChange={() => toggleLevel(lvl)}
                className="rounded border-slate-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500 w-3.5 h-3.5"
              />
              <span>{lvl}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Engineering Branch */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          Branch
        </h3>
        <select
          aria-label="Filter by branch"
          value={selectedBranch}
          onChange={(e) => setSelectedBranch(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
        >
          <option value="">All Branches</option>
          {BRANCHES.map((b) => (
            <option key={b.value} value={b.value}>{b.label}</option>
          ))}
        </select>
      </div>

      {/* Semester */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          Semester
        </h3>
        <select
          aria-label="Filter by semester"
          value={selectedSemester}
          onChange={(e) => setSelectedSemester(e.target.value)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
        >
          <option value="">All Semesters</option>
          {SEMESTERS.map((s) => (
            <option key={s} value={String(s)}>Semester {s}</option>
          ))}
        </select>
      </div>

      {/* Duration */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          Duration
        </h3>
        <select
          aria-label="Filter by duration"
          value={durationFilter}
          onChange={(e) => setDurationFilter(e.target.value as DurationFilter)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
        >
          <option value="all">All Durations</option>
          <option value="short">Short (&lt; 10 hours)</option>
          <option value="medium">Medium (10 - 20 hours)</option>
          <option value="long">Extended (20+ hours)</option>
        </select>
      </div>

      {/* Course Status */}
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
          Course Status
        </h3>
        <select
          aria-label="Filter by course status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white"
        >
          <option value="all">All Courses</option>
          <option value="not_started">Not Started</option>
          <option value="in_progress">In Progress</option>
          <option value="completed">Completed</option>
        </select>
      </div>

      {activeFilterCount > 0 && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={clearFilters}
          className="w-full justify-center"
          leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
        >
          Clear Filters ({activeFilterCount})
        </Button>
      )}
    </div>
  );

  return (
    <div className="pt-16 min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-slate-950 via-primary-900 to-slate-900 py-12 px-4 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-3.5 py-1 text-xs font-semibold text-secondary-300 mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Interactive Learning Hub
            </div>
            <h1 className="text-3xl sm:text-5xl font-black text-white mb-2">
              Trending Courses
            </h1>
            <p className="text-slate-300 text-sm sm:text-base">
              Discover skills, explore structured lessons and learn at your own pace.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/courses/create"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white text-xs sm:text-sm font-bold shadow-lg transition-all"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Create &amp; Upload Course</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 border border-white/20 text-white text-xs font-bold"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-cyan-500 text-slate-950 text-[10px]">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Collapsible Filter Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-sm"
            onClick={() => setMobileDrawerOpen(false)}
          />
          <div className="relative w-80 max-w-[85vw] bg-white dark:bg-slate-900 h-full p-5 overflow-y-auto shadow-2xl border-r border-slate-200 dark:border-slate-700 z-10">
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-200 dark:border-slate-700">
              <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                <SlidersHorizontal className="w-4 h-4 text-primary-600" />
                Course Filters
              </span>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {filterSidebarContent}
          </div>
        </div>
      )}

      {/* Main Content: Left Sidebar (Desktop) + Course Cards */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          {/* LEFT SIDEBAR ON DESKTOP */}
          <aside className="hidden lg:block w-72 shrink-0 card p-5 sticky top-20">
            {filterSidebarContent}
          </aside>

          <div className="flex-1 w-full space-y-5">
            {/* Active Filters Bar */}
            <div className="card px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600 dark:text-slate-300">
                Showing <strong className="text-slate-900 dark:text-white">{filtered.length}</strong> of {allCourses.length} courses
              </span>

              {activeFilterCount > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedCategories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800"
                    >
                      <span>{cat}</span>
                      <X className="w-3 h-3" />
                    </button>
                  ))}
                  {selectedLevels.map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => toggleLevel(lvl)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-cyan-50 dark:bg-cyan-900/30 text-cyan-700 dark:text-cyan-300 border border-cyan-200 dark:border-cyan-800 capitalize"
                    >
                      <span>{lvl}</span>
                      <X className="w-3 h-3" />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-rose-600 hover:underline font-semibold ml-1"
                  >
                    Clear all
                  </button>
                </div>
              )}
            </div>

            {/* Course Grid or Empty State */}
            {filtered.length > 0 ? (
              <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {filtered.map((course) => {
                  const isEnrolled = progress.enrolledCourses.includes(course.id);
                  const isSaved = progress.savedCourses.includes(course.id);
                  const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);
                  const completedCount = (progress.completedLessons[course.id] || []).length;
                  const pct = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

                  return (
                    <div
                      key={course.id}
                      className="card group overflow-hidden flex flex-col justify-between hover:shadow-card-hover transition-all duration-200 p-5"
                    >
                      <div>
                        <div className={`h-32 bg-gradient-to-br ${course.color} flex items-center justify-center relative -mx-5 -mt-5 mb-4 rounded-t-2xl overflow-hidden`}>
                          <BookOpen className="w-12 h-12 text-white/25" />
                          <div className="absolute top-3 left-3 flex gap-1.5">
                            <Badge
                              variant={
                                course.level === 'beginner'
                                  ? 'success'
                                  : course.level === 'intermediate'
                                  ? 'warning'
                                  : 'danger'
                              }
                            >
                              {course.level.charAt(0).toUpperCase() + course.level.slice(1)}
                            </Badge>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              toggleSaveCourse(course.id);
                              toast.success(isSaved ? 'Removed from saved courses' : 'Saved course');
                            }}
                            aria-label="Save course"
                            className="absolute top-3 right-3 p-2 rounded-xl bg-black/25 hover:bg-black/40 text-white transition-colors"
                          >
                            <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current text-secondary-300' : ''}`} />
                          </button>
                        </div>

                        <div className="text-xs font-semibold text-primary-600 dark:text-primary-400 mb-1">
                          {course.category}
                        </div>
                        <h3 className="font-bold text-slate-900 dark:text-white mb-2 text-base group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                          <Link to={`/courses/${course.id}`}>{course.title}</Link>
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mb-4">
                          {course.description}
                        </p>

                        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 mb-4">
                          <span className="flex items-center gap-1">
                            <BookOpen className="w-3.5 h-3.5" /> {course.modules.length} module{course.modules.length !== 1 ? 's' : ''}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" /> {course.duration}h
                          </span>
                        </div>

                        <div className="mb-4">
                          <div className="flex justify-between text-xs mb-1">
                            <span className="text-slate-500 flex items-center gap-1">
                              {isEnrolled && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />}
                              {pct === 100 ? 'Completed' : isEnrolled ? 'In Progress' : 'Not started'}
                            </span>
                            <span className="font-semibold text-primary-600">{pct}%</span>
                          </div>
                          <div className="progress-bar">
                            <div className="progress-fill" style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-100 dark:border-slate-700">
                        <Link
                          to={`/courses/${course.id}`}
                          onClick={() => !isEnrolled && enrollInCourse(course.id)}
                          className="btn-primary text-xs py-2.5 w-full justify-center font-bold tracking-wide"
                        >
                          START LEARNING <ChevronRight className="w-4 h-4" />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="text-center py-16 card">
                <BookOpen className="w-14 h-14 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">
                  No courses match your filters
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mb-5">
                  Try clearing some category, difficulty, or duration filters.
                </p>
                <Button onClick={clearFilters}>Clear Filters</Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
