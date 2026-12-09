import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Users, FileText, Award, Quote, LogOut, Plus, Trash2, BookOpen, CheckCircle2, XCircle, Ban, AlertTriangle
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { EduPathLogo } from '../../components/brand/EduPathLogo';
import { Card, Badge, Modal } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { phpApi } from '../../lib/api';
import { getApiError } from '../../lib/utils';
import toast from 'react-hot-toast';

interface OverviewData {
  stats: {
    studentsCount: number;
    vtuResourcesCount: number;
    pendingNotesCount?: number;
    certificatesCount: number;
    quotesCount: number;
  };
  students: { id: number; name: string; email: string; usn: string; branch: string; semester: number; role: string; is_active?: number }[];
  vtuResources: { id: number; title: string; branch: string; semester: number; resource_type: string; status?: string; review_feedback?: string | null; subject?: string }[];
  certificates: { id: number; certificate_code: string; student_name: string; course_title: string; issued_at: string }[];
  quotes: { id: number; quote_text: string; author: string }[];
  auditLogs?: { id: number; admin_email: string; action: string; target_type: string; target_id: string; details?: string; created_at: string }[];
}

interface DeleteStudentDataResult {
  deletedRecordCount: number;
  deletedFiles: number;
  fileCleanupFailures: number;
  auditLogged: boolean;
}

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [data, setData] = useState<OverviewData | null>(null);
  const [adminCourses, setAdminCourses] = useState<any[]>([]);
  const [internshipRequests, setInternshipRequests] = useState<any[]>([]);
  const [courseFeedback, setCourseFeedback] = useState<Record<string, string>>({});
  const [noteFeedback, setNoteFeedback] = useState<Record<number, string>>({});
  const [quoteText, setQuoteText] = useState('');
  const [quoteAuthor, setQuoteAuthor] = useState('');
  const [clearUserDataOpen, setClearUserDataOpen] = useState(false);
  const [clearUserDataConfirmation, setClearUserDataConfirmation] = useState('');
  const [isClearingUserData, setIsClearingUserData] = useState(false);

  const loadOverview = useCallback(async () => {
    try {
      const [ovRes, coursesRes, internRes] = await Promise.all([
        phpApi.get('/admin/overview'),
        phpApi.get('/admin/courses').catch(() => ({ data: { data: [] } })),
        phpApi.get('/admin/internships').catch(() => ({ data: { data: [] } })),
      ]);
      setData(ovRes.data?.data || null);
      setAdminCourses(coursesRes.data?.data || []);
      setInternshipRequests(internRes.data?.data || []);
    } catch {
      toast.error('Failed to load admin overview.');
    }
  }, []);

  const moderateCourse = async (courseId: string, status: 'PUBLISHED' | 'REJECTED' | 'SUSPENDED') => {
    try {
      await phpApi.post(`/admin/courses/${courseId}/moderate`, {
        status,
        reviewFeedback: courseFeedback[courseId] || '',
      });
      toast.success(`Course ${status.toLowerCase()}!`);
      loadOverview();
    } catch {
      toast.error('Course moderation failed.');
    }
  };

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const handleAddQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quoteText.trim()) return;
    try {
      await phpApi.post('/admin/quotes', { quoteText: quoteText.trim(), author: quoteAuthor.trim() || 'EduPath' });
      toast.success('Quote added!');
      setQuoteText('');
      setQuoteAuthor('');
      loadOverview();
    } catch {
      toast.error('Failed to add quote.');
    }
  };

  const handleDeleteQuote = async (id: number) => {
    try {
      await phpApi.delete(`/admin/quotes/${id}`);
      toast.success('Quote removed');
      loadOverview();
    } catch {
      toast.error('Failed to remove quote.');
    }
  };

  const handleClearUserData = async () => {
    if (clearUserDataConfirmation !== 'DELETE STUDENT ACCOUNTS') return;

    setIsClearingUserData(true);
    try {
      const response = await phpApi.post<{ data: DeleteStudentDataResult }>('/admin/clear-user-content', {
        confirmation: clearUserDataConfirmation,
      });
      const result = response.data?.data;
      if (!result || typeof result.deletedRecordCount !== 'number') {
        throw new Error('The server returned an invalid clear-data result.');
      }

      setClearUserDataOpen(false);
      setClearUserDataConfirmation('');
      await loadOverview();

      if (result.fileCleanupFailures > 0 || !result.auditLogged) {
        const issues: string[] = [];
        if (result.fileCleanupFailures > 0) {
          issues.push(`${result.fileCleanupFailures} uploaded file(s) could not be removed`);
        }
        if (!result.auditLogged) {
          issues.push('the action could not be added to the audit log');
        }
        toast.error(`Student data was deleted, but ${issues.join(' and ')}.`);
      } else {
        toast.success(
          `Permanently deleted ${result.deletedRecordCount} student records and removed ${result.deletedFiles} uploaded file(s).`
        );
      }
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setIsClearingUserData(false);
    }
  };

  const moderateInternship = async (requestId: number, status: 'APPROVED' | 'REJECTED') => {
    try {
      await phpApi.post(`/admin/internships/${requestId}/moderate`, { status });
      toast.success(`Internship request ${status.toLowerCase()}!`);
      loadOverview();
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6 sm:p-10">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <EduPathLogo size="md" />
            <div className="border-l border-slate-200 dark:border-slate-700 pl-4">
              <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">Admin Console</h1>
              <p className="text-xs text-slate-500">
                Signed in as {user?.email} · <Badge variant="accent">ADMIN</Badge>
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Link to="/vtu" className="btn-outline text-xs py-2 px-3">Manage VTU PDFs & Rankings</Link>
            <Button variant="outline" size="sm" onClick={handleLogout} leftIcon={<LogOut className="w-4 h-4" />}>
              Sign Out
            </Button>
          </div>
        </div>

        {/* Platform Statistics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="text-center">
            <Users className="w-6 h-6 text-primary-600 mx-auto mb-1" />
            <div className="text-2xl font-black text-slate-900 dark:text-white">{data?.stats.studentsCount ?? 0}</div>
            <div className="text-xs text-slate-500">Registered Students</div>
          </Card>
          <Card className="text-center">
            <FileText className="w-6 h-6 text-secondary-600 mx-auto mb-1" />
            <div className="text-2xl font-black text-slate-900 dark:text-white">{data?.stats.vtuResourcesCount ?? 0}</div>
            <div className="text-xs text-slate-500">VTU PDFs</div>
          </Card>
          <Card className="text-center">
            <Award className="w-6 h-6 text-emerald-600 mx-auto mb-1" />
            <div className="text-2xl font-black text-slate-900 dark:text-white">{data?.stats.certificatesCount ?? 0}</div>
            <div className="text-xs text-slate-500">Issued Certificates</div>
          </Card>
          <Card className="text-center">
            <Quote className="w-6 h-6 text-accent-600 mx-auto mb-1" />
            <div className="text-2xl font-black text-slate-900 dark:text-white">{data?.stats.quotesCount ?? 0}</div>
            <div className="text-xs text-slate-500">Custom Quotes</div>
          </Card>
        </div>

        {/* Students List */}
        <Card>
          <h2 className="font-bold text-slate-900 dark:text-white mb-4">Registered Users</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-700 text-slate-500">
                  <th className="text-left py-2 pr-4">Name</th>
                  <th className="text-left py-2 pr-4">Email</th>
                  <th className="text-left py-2 pr-4">USN</th>
                  <th className="text-left py-2 pr-4">Branch / Sem</th>
                  <th className="text-left py-2 pr-4">Role</th>
                  <th className="text-left py-2">Account</th>
                </tr>
              </thead>
              <tbody>
                {(data?.students || []).map((s) => (
                  <tr key={s.id} className="border-b border-slate-100 dark:border-slate-800">
                    <td className="py-2 pr-4 font-semibold text-slate-900 dark:text-white">{s.name}</td>
                    <td className="py-2 pr-4 text-slate-600 dark:text-slate-300">{s.email}</td>
                    <td className="py-2 pr-4">{s.usn || '—'}</td>
                    <td className="py-2 pr-4">{s.branch} · Sem {s.semester}</td>
                    <td className="py-2 pr-4">
                      <Badge variant={s.role === 'ADMIN' ? 'accent' : 'primary'}>{s.role}</Badge>
                    </td>
                    <td className="py-2">
                      {s.role !== 'ADMIN' && (
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await phpApi.post(`/admin/users/${s.id}/toggle-active`);
                              toast.success('Updated user account status');
                              loadOverview();
                            } catch {
                              toast.error('Failed to update user status');
                            }
                          }}
                          className="text-xs font-semibold text-primary-600 hover:underline"
                        >
                          {s.is_active === 0 ? 'Activate' : 'Suspend'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Internship Approvals */}
        <Card>
          <h2 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Award className="w-5 h-5 text-primary-600" />
            <span>Internship Approval Requests ({internshipRequests.length})</span>
          </h2>
          {internshipRequests.length === 0 ? (
            <p className="text-xs text-slate-500">No internship approval requests yet.</p>
          ) : (
            <div className="space-y-3">
              {internshipRequests.map((req) => (
                <div key={req.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">{req.internship_title}</div>
                    <div className="text-xs text-slate-500">
                      Student: {req.student_name} {req.student_email ? `(${req.student_email})` : ''} · {req.created_at}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant={req.status === 'APPROVED' ? 'success' : req.status === 'REJECTED' ? 'danger' : 'warning'}>
                      {req.status}
                    </Badge>
                    <Button size="sm" variant="primary" onClick={() => moderateInternship(req.id, 'APPROVED')} leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}>
                      Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => moderateInternship(req.id, 'REJECTED')} leftIcon={<XCircle className="w-3.5 h-3.5" />}>
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Student Course Submissions Moderation */}
        <Card>
          <h2 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-primary-600" />
            <span>Student Course Submissions &amp; Moderation ({adminCourses.length})</span>
          </h2>
          {adminCourses.length === 0 ? (
            <p className="text-xs text-slate-500">No student-submitted courses yet.</p>
          ) : (
            <div className="space-y-3">
              {adminCourses.map((c) => (
                <div key={c.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-white">{c.title}</div>
                      <div className="text-xs text-slate-500">
                        {c.category} · {c.level} · Creator: {c.instructor}
                      </div>
                    </div>
                    <Badge variant={c.status === 'PUBLISHED' ? 'success' : c.status === 'REJECTED' ? 'danger' : 'warning'}>
                      {c.status}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-2 items-center">
                    <input
                      type="text"
                      value={courseFeedback[c.id] ?? c.reviewFeedback ?? ''}
                      onChange={(e) => setCourseFeedback((prev) => ({ ...prev, [c.id]: e.target.value }))}
                      placeholder="Feedback (required to reject)"
                      className="input py-1.5 text-xs flex-1 min-w-[200px]"
                    />
                    <Button size="sm" variant="primary" onClick={() => moderateCourse(c.id, 'PUBLISHED')} leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}>
                      Approve &amp; Publish
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => moderateCourse(c.id, 'REJECTED')} leftIcon={<XCircle className="w-3.5 h-3.5" />}>
                      Reject
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => moderateCourse(c.id, 'SUSPENDED')} leftIcon={<Ban className="w-3.5 h-3.5" />}>
                      Suspend
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Pending Student VTU Notes Moderation */}
        <Card>
          <h2 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <FileText className="w-5 h-5 text-cyan-600" />
            <span>VTU Student Note Uploads &amp; Approval ({(data?.vtuResources || []).filter((r) => r.status === 'PENDING_REVIEW').length} pending)</span>
          </h2>
          {(data?.vtuResources || []).filter((r) => r.status === 'PENDING_REVIEW').length === 0 ? (
            <p className="text-xs text-slate-500">No pending student VTU note uploads.</p>
          ) : (
            <div className="space-y-3">
              {(data?.vtuResources || [])
                .filter((r) => r.status === 'PENDING_REVIEW')
                .map((n) => (
                  <div key={n.id} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">{n.title}</div>
                        <div className="text-xs text-slate-500">
                          {n.branch} · Sem {n.semester} · {n.subject} · {n.resource_type}
                        </div>
                      </div>
                      <Badge variant="warning">PENDING REVIEW</Badge>
                    </div>
                    <div className="flex flex-wrap gap-2 items-center">
                      <input
                        type="text"
                        value={noteFeedback[n.id] ?? ''}
                        onChange={(e) => setNoteFeedback((prev) => ({ ...prev, [n.id]: e.target.value }))}
                        placeholder="Rejection reason (required if rejecting)"
                        className="input py-1.5 text-xs flex-1 min-w-[200px]"
                      />
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={async () => {
                          try {
                            await phpApi.post(`/admin/vtu-notes/${n.id}/moderate`, { status: 'APPROVED' });
                            toast.success('VTU note approved and published!');
                            loadOverview();
                          } catch {
                            toast.error('Failed to approve note.');
                          }
                        }}
                      >
                        Approve Note
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={async () => {
                          try {
                            await phpApi.post(`/admin/vtu-notes/${n.id}/moderate`, {
                              status: 'REJECTED',
                              reviewFeedback: noteFeedback[n.id] || '',
                            });
                            toast.success('VTU note rejected.');
                            loadOverview();
                          } catch (err: any) {
                            toast.error(err?.response?.data?.message || 'Provide rejection reason.');
                          }
                        }}
                      >
                        Reject Note
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          )}
        </Card>

        {/* Admin Audit Log */}
        <Card>
          <h2 className="font-bold text-slate-900 dark:text-white mb-4">Recent Admin Audit Logs</h2>
          {(data?.auditLogs || []).length === 0 ? (
            <p className="text-xs text-slate-500">No admin actions recorded yet.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {(data?.auditLogs || []).slice(0, 10).map((log) => (
                <div key={log.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-900/50">
                  <span>
                    <strong className="text-primary-600">{log.action}</strong> on {log.target_type} #{log.target_id} {log.details ? `(${log.details})` : ''}
                  </span>
                  <span className="text-slate-400">{log.admin_email} · {log.created_at}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Motivational Quotes Manager */}
        <Card>
          <h2 className="font-bold text-slate-900 dark:text-white mb-4">Manage Motivational Quotes</h2>
          <form onSubmit={handleAddQuote} className="flex flex-wrap gap-3 mb-4">
            <div className="flex-1 min-w-[220px]">
              <Input placeholder="Enter motivational quote..." value={quoteText} onChange={(e) => setQuoteText(e.target.value)} required />
            </div>
            <div className="w-48">
              <Input placeholder="Author (optional)" value={quoteAuthor} onChange={(e) => setQuoteAuthor(e.target.value)} />
            </div>
            <Button type="submit" size="sm" leftIcon={<Plus className="w-4 h-4" />}>Add Quote</Button>
          </form>
          <div className="space-y-2">
            {(data?.quotes || []).map((q) => (
              <div key={q.id} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-900/50 text-xs">
                <span>“{q.quote_text}” — <strong>{q.author}</strong></span>
                <button onClick={() => handleDeleteQuote(q.id)} className="text-red-500 p-1 hover:bg-red-50 rounded" aria-label="Delete quote">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </Card>

        <Card className="border border-red-200 dark:border-red-900/60">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="max-w-3xl">
              <h2 className="font-bold text-red-700 dark:text-red-400 flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Danger zone
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                Permanently delete all PHP student accounts, profiles, activity, and uploaded files.
                The admin account, built-in learning content, academic rankings, admin uploads, and audit logs will be kept.
              </p>
            </div>
            <Button
              variant="danger"
              onClick={() => setClearUserDataOpen(true)}
              leftIcon={<Trash2 className="w-4 h-4" />}
            >
              Delete student accounts &amp; data
            </Button>
          </div>
        </Card>
      </div>

      <Modal
        isOpen={clearUserDataOpen}
        onClose={() => {
          if (!isClearingUserData) {
            setClearUserDataOpen(false);
            setClearUserDataConfirmation('');
          }
        }}
        title="Permanently delete student accounts"
      >
        <div className="space-y-4 text-sm">
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-900 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-200">
            <p className="font-semibold">This hard-deletes every student account and matching PHP database row, then removes associated uploaded files. It cannot be undone from this site.</p>
            <ul className="mt-2 list-disc space-y-1 pl-5">
              <li>Student accounts, profiles, login sessions, and password/email verification records</li>
              <li>Student-submitted courses, including published submissions</li>
              <li>Student notes, profile photos, and their uploaded files</li>
              <li>Student VTU submissions and their uploaded files</li>
              <li>Lesson progress, quiz and coding submissions, certificates, and notifications</li>
            </ul>
          </div>
          <p className="text-slate-600 dark:text-slate-300">
            This only clears the live PHP database and its associated uploads; database backups are not erased. Progress in users’ browsers, the separate Node store, and optional Firebase storage are not cleared. The admin account, built-in courses and quizzes, academic rankings, admin uploads, and audit logs are preserved. Deleted students will need to register again.
          </p>
          <div>
            <label htmlFor="clear-user-data-confirmation" className="mb-1.5 block font-medium text-slate-700 dark:text-slate-200">
              Type <span className="font-bold">DELETE STUDENT ACCOUNTS</span> to confirm
            </label>
            <input
              id="clear-user-data-confirmation"
              type="text"
              autoComplete="off"
              value={clearUserDataConfirmation}
              onChange={(event) => setClearUserDataConfirmation(event.target.value)}
              className="input"
              disabled={isClearingUserData}
            />
          </div>
          <div className="flex justify-end gap-3">
            <Button
              variant="outline"
              onClick={() => {
                setClearUserDataOpen(false);
                setClearUserDataConfirmation('');
              }}
              disabled={isClearingUserData}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleClearUserData}
              disabled={clearUserDataConfirmation !== 'DELETE STUDENT ACCOUNTS' || isClearingUserData}
              leftIcon={<Trash2 className="w-4 h-4" />}
            >
              {isClearingUserData ? 'Deleting…' : 'Permanently delete student data'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
