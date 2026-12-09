import { useState, useEffect, useCallback } from 'react';
import {
  ExternalLink, FileText, GraduationCap, AlertCircle, Search,
  Download, Eye, Upload, Trash2
} from 'lucide-react';
import { VTU_LINKS, BRANCHES, SEMESTERS, VTU_SCHEMES } from '../constants';
import { Badge, Card, EmptyState, Modal } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select } from '../components/ui/Input';
import { useAuth } from '../contexts/AuthContext';
import { phpApi, PHP_API_BASE_URL } from '../lib/api';
import { formatFileSize } from '../lib/utils';
import toast from 'react-hot-toast';

const RESOURCE_TYPES = [
  'VTU Notes',
  'Previous Year Question Papers',
  'Model Question Papers',
  'Syllabus',
  'Lab Manuals',
  'Important Questions',
  'Practical Records',
  'Reference Books and Materials',
  'Question Banks',
  'VTU Circulars and Notifications',
] as const;

interface VtuResourceRecord {
  id: number;
  title: string;
  branch: string;
  semester: number;
  scheme: string;
  subject: string;
  resource_type: string;
  file_name: string;
  file_size: number;
  created_at: string;
}

interface RankingRecord {
  id: number;
  university_name: string;
  ranking_body: string;
  ranking_year: number;
  category: string;
  rank_position: string;
  source_url: string;
  notes?: string;
}

export default function VTUPage() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [branch, setBranch] = useState('CSE');
  const [semester, setSemester] = useState<string>('');
  const [scheme, setScheme] = useState('');
  const [resourceType, setResourceType] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [search, setSearch] = useState('');

  const [resources, setResources] = useState<VtuResourceRecord[]>([]);
  const [, setRankings] = useState<RankingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewItem, setPreviewItem] = useState<VtuResourceRecord | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');

  // Admin upload modal
  const [uploadOpen, setUploadOpen] = useState(false);
  const [upTitle, setUpTitle] = useState('');
  const [upBranch, setUpBranch] = useState('CSE');
  const [upSem, setUpSem] = useState(5);
  const [upScheme, setUpScheme] = useState('2022 Scheme');
  const [upSubject, setUpSubject] = useState('');
  const [upType, setUpType] = useState<string>('VTU Notes');
  const [upFile, setUpFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [myUploadedNotes, setMyUploadedNotes] = useState<any[]>([]);

  // Admin ranking modal
  const [rankOpen, setRankOpen] = useState(false);
  const [rkYear, setRkYear] = useState(2024);
  const [rkCategory, setRkCategory] = useState('Engineering');
  const [rkPos, setRkPos] = useState('');
  const [rkSource, setRkSource] = useState('https://www.nirfindia.org/');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [resRes, rankRes, myNotesRes] = await Promise.all([
        phpApi.get('/vtu/resources', {
          params: {
            branch: branch || undefined,
            semester: semester || undefined,
            scheme: scheme || undefined,
            resourceType: resourceType || undefined,
            subject: subjectFilter || undefined,
            search: search || undefined,
          },
        }),
        phpApi.get('/vtu/rankings'),
        user ? phpApi.get('/vtu/my-notes').catch(() => ({ data: { data: [] } })) : Promise.resolve({ data: { data: [] } }),
      ]);
      setResources(resRes.data?.data || []);
      setRankings(rankRes.data?.data || []);
      setMyUploadedNotes(myNotesRes.data?.data || []);
    } catch {
      setResources([]);
    } finally {
      setLoading(false);
    }
  }, [branch, semester, scheme, resourceType, subjectFilter, search, user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    if (!previewItem) {
      setPreviewUrl(null);
      setPreviewLoading(false);
      setPreviewError('');
      return;
    }

    const controller = new AbortController();
    let objectUrl: string | null = null;
    setPreviewUrl(null);
    setPreviewLoading(true);
    setPreviewError('');

    phpApi.get(`/vtu/resources/${previewItem.id}/file`, {
      responseType: 'blob',
      signal: controller.signal,
    }).then(({ data }) => {
      if (controller.signal.aborted) return;
      objectUrl = URL.createObjectURL(data);
      setPreviewUrl(objectUrl);
    }).catch(() => {
      if (!controller.signal.aborted) {
        setPreviewError('Unable to load this note preview. Please try downloading the PDF.');
      }
    }).finally(() => {
      if (!controller.signal.aborted) {
        setPreviewLoading(false);
      }
    });

    return () => {
      controller.abort();
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [previewItem]);

  const handleAdminUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!upTitle.trim() || !upSubject.trim() || !upFile) {
      toast.error('Title, subject, and PDF file are required.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', upFile);
      fd.append('title', upTitle.trim());
      fd.append('branch', upBranch);
      fd.append('semester', String(upSem));
      fd.append('scheme', upScheme);
      fd.append('subject', upSubject.trim());
      fd.append('resourceType', upType);

      const endpoint = isAdmin ? '/vtu/resources' : '/vtu/student-upload';
      await phpApi.post(endpoint, fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success(
        isAdmin
          ? 'VTU PDF uploaded and published!'
          : 'Submitted! Pending administrator approval before appearing publicly.'
      );
      setUploadOpen(false);
      setUpTitle('');
      setUpSubject('');
      setUpFile(null);
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const handleDeleteResource = async (id: number) => {
    try {
      await phpApi.delete(`/vtu/resources/${id}`);
      toast.success('Resource deleted');
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Delete failed.');
    }
  };

  const handleAddRanking = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await phpApi.post('/vtu/rankings', {
        rankingYear: rkYear,
        category: rkCategory,
        rankPosition: rkPos,
        sourceUrl: rkSource,
      });
      toast.success('Ranking record saved');
      setRankOpen(false);
      loadData();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save ranking.');
    }
  };

  const fileUrl = (id: number, download = false) =>
    `${PHP_API_BASE_URL}/vtu/resources/${id}/file${download ? '?download=1' : ''}`;

  return (
    <div className="pt-16 min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="bg-gradient-to-br from-slate-950 via-primary-950 to-slate-900 py-14 px-4 border-b border-slate-800 text-white">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-4 py-1.5 text-xs font-semibold text-secondary-300 mb-4">
            <GraduationCap className="w-4 h-4" /> Academic Resource Center
          </div>
          <h1 className="text-4xl sm:text-5xl font-black mb-3">VTU Resources</h1>
          <p className="text-slate-300 text-base sm:text-lg max-w-2xl mx-auto">
            Browse verified branch- and semester-wise notes, previous-year question papers, model papers, syllabus, and official VTU results & rankings.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-12">
        {/* Disclaimer */}
        <div className="flex items-start gap-3 p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl">
          <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
          <p className="text-xs sm:text-sm text-amber-800 dark:text-amber-300">
            <strong>Disclaimer:</strong> EduPath is an independent educational platform and is not affiliated with or endorsed by Visvesvaraya Technological University. Always verify official academic notices through official portals.
          </p>
        </div>

        {/* OFFICIAL VTU PORTALS — KEEP ONLY THESE TWO ITEMS */}
        <section>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-6">
            Official VTU Portals & Verified Ranking
          </h2>
          <div className="grid md:grid-cols-2 gap-6">
            {/* 1. VTU Results */}
            <a
              href={VTU_LINKS.results}
              target="_blank"
              rel="noopener noreferrer"
              className="card-hover p-6 flex flex-col justify-between group"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mb-4">
                  <FileText className="w-6 h-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white mb-2 group-hover:text-primary-600 transition-colors">
                  VTU Results
                </h3>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                  Check official semester examination results.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary-600 dark:text-primary-400">
                https://results.vtu.ac.in/ <ExternalLink className="w-4 h-4" />
              </div>
            </a>
          </div>
        </section>

        {/* My Uploaded Notes (Student Submissions & Approval Status) */}
        {user && myUploadedNotes.length > 0 && (
          <section>
            <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-4">
              My Uploaded Notes ({myUploadedNotes.length})
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {myUploadedNotes.map((mn) => (
                <Card key={mn.id} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white truncate">{mn.title}</span>
                    <Badge variant={mn.status === 'APPROVED' ? 'success' : mn.status === 'REJECTED' ? 'danger' : 'warning'}>
                      {String(mn.status || 'PENDING_REVIEW').replace('_', ' ')}
                    </Badge>
                  </div>
                  <div className="text-xs text-slate-500">
                    {mn.branch} · Sem {mn.semester} · {mn.subject}
                  </div>
                  {mn.review_feedback && (
                    <div className="text-xs text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 p-2 rounded-lg">
                      Feedback: {mn.review_feedback}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </section>
        )}

        {/* VTU Resources Filter & Library */}
        <section>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-slate-900 dark:text-white">VTU Study Materials Library</h2>
              <p className="text-xs text-slate-500 mt-1">
                Filter by branch, semester (1–8), scheme, subject, and resource category.
              </p>
            </div>
            {user && (
              <Button variant="primary" size="sm" leftIcon={<Upload className="w-4 h-4" />} onClick={() => setUploadOpen(true)}>
                {isAdmin ? 'Admin Upload VTU PDF' : 'Upload VTU Note PDF'}
              </Button>
            )}
          </div>

          <Card className="mb-6">
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <Select
                label="Branch"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                options={[{ value: '', label: 'All Branches' }, ...BRANCHES]}
              />
              <Select
                label="Semester"
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                options={[
                  { value: '', label: 'All Semesters' },
                  ...SEMESTERS.map((s) => ({ value: String(s), label: `Semester ${s}` })),
                ]}
              />
              <Select
                label="Scheme"
                value={scheme}
                onChange={(e) => setScheme(e.target.value)}
                options={[
                  { value: '', label: 'All Schemes' },
                  ...VTU_SCHEMES.map((sc) => ({ value: sc, label: sc })),
                ]}
              />
              <Select
                label="Resource Type"
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value)}
                options={[
                  { value: '', label: 'All Types' },
                  ...RESOURCE_TYPES.map((t) => ({ value: t, label: t })),
                ]}
              />
              <Input
                label="Search Subject / Title"
                placeholder="e.g. DBMS, BCS403..."
                leftIcon={<Search className="w-4 h-4" />}
                value={search || subjectFilter}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setSubjectFilter('');
                }}
              />
            </div>
          </Card>

          {loading ? (
            <div className="grid md:grid-cols-3 gap-5">
              {[1, 2, 3].map((i) => (
                <div key={i} className="card p-6 h-40 skeleton" />
              ))}
            </div>
          ) : resources.length === 0 ? (
            <Card>
              <EmptyState
                icon={<FileText className="w-8 h-8" />}
                title="No verified VTU PDFs uploaded for this filter yet"
                description="We never display fake download links for unavailable documents. Administrators can upload verified PDFs, or you can upload your own PDFs in My Notes."
              />
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
              {resources.map((item) => (
                <Card key={item.id} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <Badge variant="primary">{item.resource_type}</Badge>
                      <span className="text-xs text-slate-500">
                        {item.branch} · Sem {item.semester}
                      </span>
                    </div>
                    <h3 className="font-bold text-slate-900 dark:text-white mb-1">{item.title}</h3>
                    <div className="text-xs font-medium text-primary-600 dark:text-primary-400 mb-2">
                      {item.subject} ({item.scheme})
                    </div>
                    <div className="text-[11px] text-slate-500 mb-4">
                      {item.file_name} · {formatFileSize(item.file_size)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                    <Button size="sm" variant="outline" className="flex-1 text-xs" leftIcon={<Eye className="w-3.5 h-3.5" />} onClick={() => setPreviewItem(item)}>
                      Preview
                    </Button>
                    <a href={fileUrl(item.id, true)} download={item.file_name} className="btn-primary text-xs py-1.5 px-3 flex-1 justify-center">
                      <Download className="w-3.5 h-3.5" /> Download
                    </a>
                    {isAdmin && (
                      <button onClick={() => handleDeleteResource(item.id)} className="p-2 text-red-500 hover:bg-red-50 rounded-lg" aria-label="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* PDF Preview Modal */}
      <Modal isOpen={Boolean(previewItem)} onClose={() => setPreviewItem(null)} title={previewItem?.title || ''} size="xl">
        {previewItem && (
          <div className="h-[68vh] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
            {previewLoading ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                Loading note preview...
              </div>
            ) : previewError ? (
              <div className="flex h-full items-center justify-center px-6 text-center text-sm text-rose-600 dark:text-rose-400">
                {previewError}
              </div>
            ) : previewUrl ? (
              <iframe src={previewUrl} title={previewItem.title} className="w-full h-full" />
            ) : null}
          </div>
        )}
      </Modal>

      {/* Admin Upload Modal */}
      <Modal isOpen={uploadOpen} onClose={() => setUploadOpen(false)} title="Upload Verified VTU PDF Resource" size="lg">
        <form onSubmit={handleAdminUpload} className="space-y-4">
          <Input label="Resource Title" required value={upTitle} onChange={(e) => setUpTitle(e.target.value)} />
          <div className="grid sm:grid-cols-2 gap-4">
            <Select label="Branch" value={upBranch} onChange={(e) => setUpBranch(e.target.value)} options={BRANCHES} />
            <Select label="Semester" value={upSem} onChange={(e) => setUpSem(Number(e.target.value))} options={SEMESTERS.map((s) => ({ value: s, label: `Semester ${s}` }))} />
            <Select label="Scheme" value={upScheme} onChange={(e) => setUpScheme(e.target.value)} options={VTU_SCHEMES.map((s) => ({ value: s, label: s }))} />
            <Select label="Category" value={upType} onChange={(e) => setUpType(e.target.value)} options={RESOURCE_TYPES.map((t) => ({ value: t, label: t }))} />
          </div>
          <Input label="Subject Name / Code" required value={upSubject} onChange={(e) => setUpSubject(e.target.value)} />
          <div>
            <label className="label">PDF File (max 15 MB) *</label>
            <input type="file" accept="application/pdf,.pdf" required onChange={(e) => setUpFile(e.target.files?.[0] || null)} className="input py-2 text-xs" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setUploadOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={uploading}>Upload PDF</Button>
          </div>
        </form>
      </Modal>

      {/* Admin Ranking Modal */}
      <Modal isOpen={rankOpen} onClose={() => setRankOpen(false)} title="Update Verified VTU Ranking" size="md">
        <form onSubmit={handleAddRanking} className="space-y-4">
          <Input label="Ranking Year" type="number" required value={rkYear} onChange={(e) => setRkYear(Number(e.target.value))} />
          <Input label="Category" required value={rkCategory} onChange={(e) => setRkCategory(e.target.value)} />
          <Input label="Verified Rank / Position" placeholder="e.g. 101-150 Band (NIRF)" value={rkPos} onChange={(e) => setRkPos(e.target.value)} />
          <Input label="Official Source URL" type="url" required value={rkSource} onChange={(e) => setRkSource(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setRankOpen(false)}>Cancel</Button>
            <Button type="submit">Save Ranking</Button>
          </div>
        </form>
      </Modal>

    </div>
  );
}
