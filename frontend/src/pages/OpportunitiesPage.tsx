import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Search, MapPin, Clock, Bookmark, ExternalLink, Filter,
  Briefcase, GraduationCap, Award, Building2, ArrowUpDown, Globe, CheckCircle2, ShieldCheck
} from 'lucide-react';
import { Badge, Card, EmptyState, Modal } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { useLearning } from '../contexts/LearningContext';
import { useAuth } from '../contexts/AuthContext';
import { phpApi } from '../lib/api';
import toast from 'react-hot-toast';

interface PlatformItem {
  id: string;
  name: string;
  url: string;
  description: string;
  focus: string;
}

interface AcademyItem {
  name: string;
  url: string;
  description: string;
  skills: string[];
  offerings: string;
}

interface SampleOpportunity {
  id: string;
  title: string;
  organization: string;
  type: 'Internship' | 'Workshop' | 'Hackathon' | 'Certification';
  location: string;
  isRemote: boolean;
  isPaid: boolean;
  isFreeCourse: boolean;
  stipend: string;
  skills: string[];
  eligibility: string;
  duration: string;
  deadline: string;
  applicationUrl: string;
  description: string;
}

const INTERNSHIP_PLATFORMS: PlatformItem[] = [
  { id: 'platform-internshala', name: 'Internshala', url: 'https://internshala.com/', description: 'Student-focused internship and entry-level job portal across tech and core engineering.', focus: 'Internships & Trainings' },
  { id: 'platform-aicte', name: 'AICTE Internship Portal', url: 'https://internship.aicte-india.org/', description: 'Official Government of India / AICTE internship portal for engineering students.', focus: 'Verified Govt & Industry' },
  { id: 'platform-ncs', name: 'National Career Service', url: 'https://www.ncs.gov.in/', description: 'Ministry of Labour & Employment portal for career counseling and verified job listings.', focus: 'National Job Portal' },
  { id: 'platform-linkedin', name: 'LinkedIn Jobs', url: 'https://www.linkedin.com/jobs/', description: 'Professional networking and global internship/graduate engineering roles.', focus: 'Networking & Roles' },
  { id: 'platform-indeed', name: 'Indeed', url: 'https://www.indeed.com/', description: 'Broad aggregator of software, hardware, and graduate trainee opportunities.', focus: 'Global Search' },
  { id: 'platform-wellfound', name: 'Wellfound', url: 'https://wellfound.com/', description: 'Startup talent marketplace connecting engineers with early- and growth-stage startups.', focus: 'Startup Roles' },
  { id: 'platform-unstop', name: 'Unstop', url: 'https://unstop.com/', description: 'Platform for engineering hackathons, coding challenges, and campus hiring competitions.', focus: 'Hackathons & Hiring' },
];

const TRAINING_ACADEMIES: AcademyItem[] = [
  {
    name: 'NPTEL / SWAYAM',
    url: 'https://nptel.ac.in/',
    description: 'IIT & IISc online engineering courses with optional proctored certification exams.',
    skills: ['Core CS', 'ECE/EEE', 'Mechanical', 'AI/ML'],
    offerings: 'Free video courses + paid proctored credit exams',
  },
  {
    name: 'Infosys Springboard',
    url: 'https://infyspringboard.onwingspan.com/',
    description: 'Digital learning platform offering programming, AI, and soft-skills tracks for students.',
    skills: ['Python', 'Java', 'Angular', 'Agile'],
    offerings: 'Free courses and completion certificates',
  },
  {
    name: 'TCS iON',
    url: 'https://www.tcsion.com/',
    description: 'Career readiness courses, NQT preparation resources, and industry certifications.',
    skills: ['Aptitude', 'Interview Prep', 'IT Skills'],
    offerings: 'Career Edge modules & assessment prep',
  },
  {
    name: 'IBM SkillsBuild',
    url: 'https://skillsbuild.org/',
    description: 'Free technology training and digital badges in AI, cybersecurity, and cloud.',
    skills: ['Cybersecurity', 'Data Science', 'AI', 'Cloud'],
    offerings: 'Free learning paths & digital credentials',
  },
  {
    name: 'Microsoft Learn',
    url: 'https://learn.microsoft.com/',
    description: 'Official interactive documentation, sandboxes, and role-based learning paths.',
    skills: ['Azure', 'TypeScript', '.NET', 'GitHub'],
    offerings: 'Free interactive modules & certification prep',
  },
  {
    name: 'Cisco Networking Academy',
    url: 'https://www.netacad.com/',
    description: 'Networking, packet tracer labs, cybersecurity, and Linux foundations.',
    skills: ['Networking', 'CCNA', 'Cybersecurity', 'IoT'],
    offerings: 'Instructor-led and self-paced academy tracks',
  },
  {
    name: 'Google Cloud Skills Boost',
    url: 'https://www.cloudskillsboost.google/',
    description: 'Hands-on Google Cloud labs, Kubernetes quests, and Generative AI learning paths.',
    skills: ['GCP', 'Kubernetes', 'BigQuery', 'Vertex AI'],
    offerings: 'Interactive labs & skill badges',
  },
  {
    name: 'AWS Skill Builder',
    url: 'https://aws.amazon.com/training/digital/',
    description: 'Official AWS digital training covering cloud practitioner and solutions architect foundations.',
    skills: ['AWS', 'Serverless', 'DevOps', 'Cloud Security'],
    offerings: 'Free foundational courses & exam prep',
  },
  {
    name: 'Cisco Skills for All',
    url: 'https://skillsforall.com/',
    description: 'Free mobile-friendly courses in networking, Python essentials, and ethical hacking.',
    skills: ['Python', 'Networking', 'Cybersecurity'],
    offerings: 'Free self-paced courses & badges',
  },
];

const SAMPLE_OPPORTUNITIES: SampleOpportunity[] = [
  {
    id: 'opp-1',
    title: 'Software Developer Intern (Sample Listing)',
    organization: 'TechStartup India (Demo)',
    type: 'Internship',
    location: 'Bangalore',
    isRemote: true,
    isPaid: true,
    isFreeCourse: false,
    stipend: '₹12,000/month (Illustrative)',
    skills: ['Python', 'React', 'REST APIs'],
    eligibility: '5th–8th Semester Engineering',
    duration: '3 months',
    deadline: '2026-12-28',
    applicationUrl: 'https://internshala.com/',
    description: 'Illustrative internship card demonstrating full-stack product engineering requirements. Explore live roles on Internshala.',
  },
  {
    id: 'opp-2',
    title: 'AICTE Virtual Internship Portal',
    organization: 'AICTE India',
    type: 'Internship',
    location: 'Online / India',
    isRemote: true,
    isPaid: false,
    isFreeCourse: false,
    stipend: 'Varies by listed partner',
    skills: ['AI/ML', 'Cloud', 'Cybersecurity'],
    eligibility: 'VTU & AICTE-approved students',
    duration: '8–12 weeks',
    deadline: '2027-01-15',
    applicationUrl: 'https://internship.aicte-india.org/',
    description: 'Browse verified government, PSU, and industry internships directly on the official AICTE portal.',
  },
  {
    id: 'opp-3',
    title: 'Smart India & National Hackathons',
    organization: 'Unstop Competitions',
    type: 'Hackathon',
    location: 'Hybrid / Onsite',
    isRemote: false,
    isPaid: true,
    isFreeCourse: false,
    stipend: 'Prize Pools (Per Event)',
    skills: ['Problem Solving', 'Full-Stack', 'Pitching'],
    eligibility: 'All Engineering Branches',
    duration: '24–48 hours',
    deadline: '2026-12-22',
    applicationUrl: 'https://unstop.com/',
    description: 'Discover active university and corporate engineering hackathons via Unstop.',
  },
  {
    id: 'opp-4',
    title: 'Modern Web Engineering Workshop (Sample)',
    organization: 'EduPath Community (Demo)',
    type: 'Workshop',
    location: 'Online',
    isRemote: true,
    isPaid: false,
    isFreeCourse: true,
    stipend: 'Free Participation',
    skills: ['HTML', 'CSS', 'JavaScript', 'Git'],
    eligibility: '1st–6th Semester',
    duration: '2 days',
    deadline: '2026-12-18',
    applicationUrl: 'https://learn.microsoft.com/',
    description: 'Hands-on weekend workshop format covering semantic UI, Git PRs, and deployment.',
  },
  {
    id: 'opp-5',
    title: 'NPTEL / SWAYAM Technical Certification',
    organization: 'IIT / IISc Consortium',
    type: 'Certification',
    location: 'Online + Exam Centers',
    isRemote: true,
    isPaid: false,
    isFreeCourse: true,
    stipend: 'Free Learning (Exam fee optional)',
    skills: ['DSA', 'DBMS', 'Operating Systems', 'AI'],
    eligibility: 'All Engineering Students',
    duration: '8–12 weeks',
    deadline: '2027-01-25',
    applicationUrl: 'https://swayam.gov.in/',
    description: 'Enroll in credit-eligible engineering courses taught by IIT professors.',
  },
  {
    id: 'opp-6',
    title: 'Data Analytics Trainee (Sample Listing)',
    organization: 'Analytics Corp (Demo)',
    type: 'Internship',
    location: 'Hyderabad',
    isRemote: false,
    isPaid: true,
    isFreeCourse: false,
    stipend: '₹10,000/month (Illustrative)',
    skills: ['Python', 'SQL', 'Data Visualization'],
    eligibility: '4th Semester and above',
    duration: '2 months',
    deadline: '2026-12-20',
    applicationUrl: 'https://www.linkedin.com/jobs/',
    description: 'Sample onsite data analytics internship card. Click Apply Now to search active postings on LinkedIn Jobs.',
  },
];

const FILTERS = [
  'All Opportunities',
  'Internship',
  'Workshop',
  'Hackathon',
  'Certification',
  'Free Courses',
  'Paid Opportunities',
  'Remote',
  'Onsite',
] as const;

export default function OpportunitiesPage() {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<string>('All Opportunities');
  const [sortAsc, setSortAsc] = useState(true);
  const { progress, toggleSaveOpportunity } = useLearning();
  const { user, isAuthenticated } = useAuth();
  const [requestingId, setRequestingId] = useState<string | null>(null);
  const [approvalModal, setApprovalModal] = useState<{
    title: string;
    organization: string;
    applicationUrl: string;
    status: string;
    adminNote?: string | null;
  } | null>(null);

  const handleRequestApproval = async (opp: { id: string; title: string; organization: string; applicationUrl: string }) => {
    setRequestingId(opp.id);
    try {
      const res = await phpApi.post('/internships/request', {
        internshipId: opp.id,
        internshipTitle: opp.title,
        company: opp.organization,
        registrationUrl: opp.applicationUrl,
        studentName: user?.name || 'Guest Student',
        studentEmail: user?.email || '',
      });
      const payload = res.data?.data;
      setApprovalModal({
        title: opp.title,
        organization: opp.organization,
        applicationUrl: opp.applicationUrl,
        status: payload?.status || 'PENDING_APPROVAL',
        adminNote: payload?.adminNote || null,
      });
      if (payload?.status === 'PENDING_APPROVAL') {
        toast.success('Approval request sent to Admin!');
      }
    } catch {
      toast.error('Could not submit approval request.');
    } finally {
      setRequestingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = SAMPLE_OPPORTUNITIES.filter((o) => {
      const matchSearch =
        !q ||
        o.title.toLowerCase().includes(q) ||
        o.organization.toLowerCase().includes(q) ||
        o.skills.some((s) => s.toLowerCase().includes(q));

      let matchFilter = true;
      if (activeFilter === 'Internship' || activeFilter === 'Workshop' || activeFilter === 'Hackathon' || activeFilter === 'Certification') {
        matchFilter = o.type === activeFilter;
      } else if (activeFilter === 'Free Courses') {
        matchFilter = o.isFreeCourse;
      } else if (activeFilter === 'Paid Opportunities') {
        matchFilter = o.isPaid;
      } else if (activeFilter === 'Remote') {
        matchFilter = o.isRemote;
      } else if (activeFilter === 'Onsite') {
        matchFilter = !o.isRemote;
      }

      return matchSearch && matchFilter;
    });

    return [...list].sort((a, b) => {
      const diff = new Date(a.deadline).getTime() - new Date(b.deadline).getTime();
      return sortAsc ? diff : -diff;
    });
  }, [search, activeFilter, sortAsc]);

  return (
    <div className="pt-16 min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="bg-gradient-to-br from-slate-900 via-secondary-950 to-primary-950 py-14 px-4 border-b border-slate-800">
        <div className="max-w-7xl mx-auto text-center text-white">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-4 py-1.5 text-xs font-semibold text-secondary-300 mb-4">
            <Briefcase className="w-4 h-4" /> Career & Training Discovery
          </div>
          <h1 className="text-4xl sm:text-5xl font-black mb-3">Discover Your Career Opportunities</h1>
          <p className="text-slate-300 text-lg max-w-2xl mx-auto mb-8">
            Find internships, training programs, certifications and opportunities to build your engineering career.
          </p>
          <div className="max-w-xl mx-auto">
            <Input
              placeholder="Search by role, organization, or skill..."
              leftIcon={<Search className="w-4 h-4" />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-white/10 border-white/20 text-white placeholder:text-white/60"
            />
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-14">
        {/* A. Popular Internship Platforms */}
        <section>
          <div className="flex items-center gap-2 mb-2">
            <Globe className="w-5 h-5 text-primary-600" />
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Popular Internship Platforms</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            Request admin approval before opening a portal. Once approved, select the portal again to continue.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {INTERNSHIP_PLATFORMS.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => handleRequestApproval({
                  id: p.id,
                  title: `${p.name} Portal Access`,
                  organization: p.name,
                  applicationUrl: p.url,
                })}
                disabled={requestingId === p.id}
                className="card-hover p-5 flex flex-col justify-between group text-left disabled:opacity-60"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-bold text-slate-900 dark:text-white group-hover:text-primary-600 transition-colors">
                      {p.name}
                    </span>
                    <ExternalLink className="w-4 h-4 text-slate-400 group-hover:text-primary-500 shrink-0" />
                  </div>
                  <span className="badge-secondary text-[11px] mb-2">{p.focus}</span>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{p.description}</p>
                </div>
                <div className="text-xs text-primary-600 dark:text-primary-400 font-semibold mt-4">
                  {requestingId === p.id ? 'Requesting approval...' : 'Request approval to visit →'}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* B. Popular Learning & Training Academies */}
        <section>
          <div className="flex items-center gap-2 mb-2">
            <GraduationCap className="w-5 h-5 text-accent-600" />
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Popular Learning & Training Academies</h2>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
            Official industry and university academies offering free courses, hands-on labs, and skill credentials. (Enrollment is managed directly on each provider’s official site.)
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {TRAINING_ACADEMIES.map((a) => (
              <Card key={a.name} hover className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      <Building2 className="w-4 h-4 text-primary-500 shrink-0" />
                      {a.name}
                    </h3>
                    <Award className="w-4 h-4 text-amber-500 shrink-0" />
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 leading-relaxed">{a.description}</p>
                  <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium mb-3">
                    {a.offerings}
                  </div>
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {a.skills.map((skill) => (
                      <span key={skill} className="badge-neutral text-[11px]">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
                <a
                  href={a.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline text-xs py-2 justify-center"
                >
                  Open Official Website <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </Card>
            ))}
          </div>
        </section>

        {/* C & D. Filterable Opportunities */}
        <section>
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Featured Opportunities</h2>
              <p className="text-xs text-slate-500 mt-1">
                Includes clearly labelled sample cards alongside direct links to official portals.
              </p>
            </div>
            <button
              onClick={() => setSortAsc((s) => !s)}
              className="btn-outline text-xs py-2 px-3 self-start"
            >
              <ArrowUpDown className="w-3.5 h-3.5" />
              Deadline: {sortAsc ? 'Earliest First' : 'Latest First'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 mb-6">
            <Filter className="w-4 h-4 text-slate-500 mr-1" />
            {FILTERS.map((f) => (
              <button
                key={f}
                onClick={() => setActiveFilter(f)}
                className={`px-3 py-1.5 text-xs rounded-full border font-medium transition-all ${
                  activeFilter === f
                    ? 'bg-secondary-600 text-white border-secondary-600'
                    : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-300 hover:border-secondary-400'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {filtered.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="w-8 h-8" />}
              title="No opportunities match your filters"
              description="Try switching filter categories or clearing your search query."
            />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filtered.map((opp) => {
                const isSaved = progress.savedOpportunities.includes(opp.id);
                return (
                  <div key={opp.id} className="card p-6 flex flex-col justify-between hover:shadow-card-hover transition-all">
                    <div>
                      <div className="flex items-start justify-between mb-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5 mb-2">
                            <Badge variant="primary">{opp.type}</Badge>
                            <Badge variant={opp.isRemote ? 'secondary' : 'neutral'}>
                              {opp.isRemote ? 'Remote' : 'Onsite'}
                            </Badge>
                          </div>
                          <h3 className="font-bold text-slate-900 dark:text-white">{opp.title}</h3>
                          <p className="text-sm text-slate-600 dark:text-slate-400">{opp.organization}</p>
                        </div>
                        <button
                          onClick={() => {
                            toggleSaveOpportunity(opp.id);
                            toast.success(isSaved ? 'Removed from saved opportunities' : 'Saved opportunity');
                          }}
                          aria-label="Bookmark opportunity"
                          className={`p-2 rounded-xl transition-all ${
                            isSaved
                              ? 'text-primary-600 bg-primary-50 dark:bg-primary-900/20'
                              : 'text-slate-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
                        </button>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-slate-400 mb-4 leading-relaxed">
                        {opp.description}
                      </p>

                      <div className="space-y-1.5 mb-4 text-xs text-slate-600 dark:text-slate-400">
                        <div className="flex items-center gap-2">
                          <MapPin className="w-3.5 h-3.5 shrink-0" /> {opp.location}
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 shrink-0" /> {opp.duration} · Eligibility: {opp.eligibility}
                        </div>
                        <div className="font-semibold text-emerald-600 dark:text-emerald-400">
                          Stipend / Benefit: {opp.stipend}
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {opp.skills.map((skill) => (
                          <span key={skill} className="badge-neutral text-[11px]">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-700">
                      <span className="text-xs text-red-500 font-medium">Deadline: {opp.deadline}</span>
                      <button
                        type="button"
                        onClick={() => handleRequestApproval(opp)}
                        disabled={requestingId === opp.id}
                        className="btn-primary text-xs py-1.5 px-3"
                      >
                        {requestingId === opp.id ? 'Checking...' : 'Apply Now'} <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-8 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl text-xs sm:text-sm text-amber-800 dark:text-amber-300">
            <strong>Notice:</strong> Cards marked “(Sample Listing)” or “(Demo)” illustrate opportunity card structure and link out to official portals. Always verify active openings, stipends, and deadlines directly on the official organization or portal website before applying.
          </div>
        </section>
      </div>

      <Modal
        isOpen={Boolean(approvalModal)}
        onClose={() => setApprovalModal(null)}
        title={approvalModal?.title || 'Internship Approval'}
      >
        {approvalModal && (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">{approvalModal.organization}</span>
              {approvalModal.status === 'APPROVED' ? (
                <Badge variant="success">Approved by Admin</Badge>
              ) : approvalModal.status === 'REJECTED' ? (
                <Badge variant="danger">Rejected</Badge>
              ) : (
                <Badge variant="warning">Pending Admin Approval</Badge>
              )}
            </div>

            {approvalModal.status === 'PENDING_APPROVAL' && (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
                <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold mb-1">Waiting for Administrator Approval</p>
                  <p>
                    Your request has been sent to the Admin Dashboard. Once approved, you can proceed to internship registration &amp; login.
                  </p>
                </div>
              </div>
            )}

            {approvalModal.status === 'REJECTED' && (
              <div className="p-4 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-xs text-red-700 dark:text-red-300">
                <p className="font-semibold mb-1">Request Not Approved</p>
                <p>{approvalModal.adminNote || 'Please contact your administrator for more details.'}</p>
              </div>
            )}

            {approvalModal.status === 'APPROVED' && (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold mb-1">Approved! Registration &amp; Login Unlocked</p>
                    <p>You can now proceed to the internship registration portal.</p>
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
                      <span>Signed in as <strong>{user?.name}</strong></span>
                    </div>
                    <a
                      href={approvalModal.applicationUrl}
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
