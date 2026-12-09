import { useState, useEffect, useCallback } from 'react';
import {
  FileText, Upload, BookOpen, Search, Eye, Download, Trash2,
  Lock, FolderPlus, CheckCircle2
} from 'lucide-react';
import { BRANCHES, SEMESTERS } from '../constants';
import { Badge, Card, EmptyState, Modal } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Input, Select, Textarea } from '../components/ui/Input';
import { phpApi, PHP_API_BASE_URL } from '../lib/api';
import { formatFileSize } from '../lib/utils';
import toast from 'react-hot-toast';

interface PersonalNote {
  id: number;
  source_type: 'device_upload' | 'vtu_import';
  vtu_resource_id?: number;
  title: string;
  subject: string;
  branch: string;
  semester: number;
  description?: string;
  file_name: string;
  file_size: number;
  created_at: string;
}

interface VtuItem {
  id: number;
  title: string;
  branch: string;
  semester: number;
  scheme: string;
  subject: string;
  resource_type: string;
  file_name: string;
  file_size: number;
}

export default function MyNotesPage() {
  const [notes, setNotes] = useState<PersonalNote[]>([]);
  const [vtuResources, setVtuResources] = useState<VtuItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('');
  const [semFilter, setSemFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');

  // Option 1 Modal: Upload from Device
  const [deviceModalOpen, setDeviceModalOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [branch, setBranch] = useState('CSE');
  const [semester, setSemester] = useState(5);
  const [description, setDescription] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);

  // Option 2 Modal: Import from VTU Resources
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [vtuSearch, setVtuSearch] = useState('');
  const [importingId, setImportingId] = useState<number | null>(null);

  // Preview Modal
  const [previewNote, setPreviewNote] = useState<PersonalNote | null>(null);

  const loadNotes = useCallback(async () => {
    setLoading(true);
    try {
      const res = await phpApi.get('/notes', {
        params: {
          branch: branchFilter || undefined,
          semester: semFilter || undefined,
          sourceType: sourceFilter || undefined,
          search: search || undefined,
        },
      });
      setNotes(res.data?.data || []);
    } catch {
      setNotes([]);
    } finally {
      setLoading(false);
    }
  }, [branchFilter, semFilter, sourceFilter, search]);

  useEffect(() => {
    loadNotes();
  }, [loadNotes]);

  const openImportModal = async () => {
    setImportModalOpen(true);
    try {
      const res = await phpApi.get('/vtu/resources');
      setVtuResources(res.data?.data || []);
    } catch {
      setVtuResources([]);
    }
  };

  const handleDeviceUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subject.trim() || !file) {
      toast.error('Please fill in title, subject, and select a PDF file.');
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      toast.error('Only PDF files (.pdf) are allowed.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Maximum PDF size is 10 MB.');
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('title', title.trim());
      fd.append('subject', subject.trim());
      fd.append('branch', branch);
      fd.append('semester', String(semester));
      fd.append('description', description.trim());

      await phpApi.post('/notes/upload', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('PDF saved privately in My Notes!');
      setDeviceModalOpen(false);
      setTitle('');
      setSubject('');
      setDescription('');
      setFile(null);
      loadNotes();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to upload PDF.');
    } finally {
      setUploading(false);
    }
  };

  const handleImportVtu = async (vtuId: number) => {
    setImportingId(vtuId);
    try {
      await phpApi.post('/notes/import', { vtuResourceId: vtuId });
      toast.success('Added VTU PDF reference to My Notes!');
      loadNotes();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not import PDF.');
    } finally {
      setImportingId(null);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await phpApi.delete(`/notes/${id}`);
      toast.success('Note deleted');
      loadNotes();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete note.');
    }
  };

  const privateFileUrl = (id: number, download = false) =>
    `${PHP_API_BASE_URL}/notes/${id}/file${download ? '?download=1' : ''}`;

  const filteredVtuForImport = vtuResources.filter((v) => {
    const q = vtuSearch.trim().toLowerCase();
    return !q || v.title.toLowerCase().includes(q) || v.subject.toLowerCase().includes(q);
  });

  return (
    <div className="pt-16 min-h-screen bg-slate-50 dark:bg-slate-950">
      {/* Header */}
      <div className="bg-gradient-to-br from-slate-950 via-primary-950 to-slate-900 py-14 px-4 border-b border-slate-800 text-white">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 bg-white/10 border border-white/15 rounded-full px-3.5 py-1 text-xs font-semibold text-secondary-300 mb-3">
                <Lock className="w-3.5 h-3.5" /> Private Student PDF Library
              </div>
              <h1 className="text-4xl font-black mb-2">My Notes</h1>
              <p className="text-slate-300 text-sm sm:text-base max-w-2xl">
                Organize your personal engineering PDFs. Upload directly from your device or import verified PDFs from VTU Resources.
              </p>
            </div>

            {/* TWO SEPARATE ADD OPTIONS */}
            <div className="flex flex-wrap gap-3">
              <Button
                variant="primary"
                leftIcon={<Upload className="w-4 h-4" />}
                onClick={() => setDeviceModalOpen(true)}
              >
                Upload PDF from Device
              </Button>
              <Button
                variant="secondary"
                leftIcon={<FolderPlus className="w-4 h-4" />}
                onClick={openImportModal}
              >
                Import PDF from VTU Resources
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        {/* Filters */}
        <Card>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Input
              label="Search My Notes"
              placeholder="Title, subject, description..."
              leftIcon={<Search className="w-4 h-4" />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              label="Branch"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              options={[{ value: '', label: 'All Branches' }, ...BRANCHES]}
            />
            <Select
              label="Semester"
              value={semFilter}
              onChange={(e) => setSemFilter(e.target.value)}
              options={[
                { value: '', label: 'All Semesters' },
                ...SEMESTERS.map((s) => ({ value: String(s), label: `Semester ${s}` })),
              ]}
            />
            <Select
              label="Source"
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              options={[
                { value: '', label: 'All Sources' },
                { value: 'device_upload', label: 'Uploaded from Device' },
                { value: 'vtu_import', label: 'Imported from VTU Resources' },
              ]}
            />
          </div>
        </Card>

        {loading ? (
          <div className="grid md:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="card p-6 h-40 skeleton" />
            ))}
          </div>
        ) : notes.length === 0 ? (
          <Card>
            <EmptyState
              icon={<FileText className="w-8 h-8" />}
              title="Your My Notes library is empty"
              description="Upload a PDF from your device or import one from VTU Resources to access it anytime."
              action={
                <div className="flex flex-wrap gap-3 justify-center">
                  <Button size="sm" onClick={() => setDeviceModalOpen(true)} leftIcon={<Upload className="w-4 h-4" />}>
                    Upload from Device
                  </Button>
                  <Button size="sm" variant="secondary" onClick={openImportModal} leftIcon={<FolderPlus className="w-4 h-4" />}>
                    Import from VTU
                  </Button>
                </div>
              }
            />
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {notes.map((n) => (
              <Card key={n.id} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <Badge variant={n.source_type === 'device_upload' ? 'primary' : 'secondary'}>
                      {n.source_type === 'device_upload' ? 'Device Upload' : 'VTU Import'}
                    </Badge>
                    <span className="text-xs text-slate-500">
                      {n.branch} · Sem {n.semester}
                    </span>
                  </div>
                  <h2 className="font-bold text-slate-900 dark:text-white mb-1">{n.title}</h2>
                  <div className="text-xs font-semibold text-primary-600 dark:text-primary-400 mb-2">{n.subject}</div>
                  {n.description && <p className="text-xs text-slate-600 dark:text-slate-400 mb-3 line-clamp-2">{n.description}</p>}
                  <div className="text-[11px] text-slate-500 mb-4 space-y-0.5">
                    <div>{n.file_name} ({formatFileSize(n.file_size)})</div>
                    <div>Added {new Date(n.created_at).toLocaleDateString()}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-700">
                  <Button size="sm" variant="outline" className="flex-1 text-xs" leftIcon={<Eye className="w-3.5 h-3.5" />} onClick={() => setPreviewNote(n)}>
                    Preview
                  </Button>
                  <a href={privateFileUrl(n.id, true)} download={n.file_name} className="btn-primary text-xs py-1.5 px-3 flex-1 justify-center">
                    <Download className="w-3.5 h-3.5" /> Download
                  </a>
                  <button onClick={() => handleDelete(n.id)} className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg" aria-label="Delete note">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* OPTION 1 MODAL: Upload PDF from Device */}
      <Modal isOpen={deviceModalOpen} onClose={() => setDeviceModalOpen(false)} title="Option 1: Upload PDF from Device" size="lg">
        <form onSubmit={handleDeviceUpload} className="space-y-4">
          <Input label="Document Title" required placeholder="e.g. DSA Unit 2 Handwritten Notes" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid sm:grid-cols-3 gap-3">
            <Input label="Subject" required placeholder="e.g. Data Structures" value={subject} onChange={(e) => setSubject(e.target.value)} />
            <Select label="Branch" value={branch} onChange={(e) => setBranch(e.target.value)} options={BRANCHES} />
            <Select label="Semester" value={semester} onChange={(e) => setSemester(Number(e.target.value))} options={SEMESTERS.map((s) => ({ value: s, label: `Sem ${s}` }))} />
          </div>
          <Textarea label="Description" rows={2} placeholder="Brief summary..." value={description} onChange={(e) => setDescription(e.target.value)} />
          <div>
            <label className="label">Select PDF File from Computer / Mobile (max 10 MB) *</label>
            <input type="file" accept="application/pdf,.pdf" required onChange={(e) => setFile(e.target.files?.[0] || null)} className="input py-2 text-xs" />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDeviceModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={uploading}>Save to My Notes</Button>
          </div>
        </form>
      </Modal>

      {/* OPTION 2 MODAL: Import PDF from VTU Resources */}
      <Modal isOpen={importModalOpen} onClose={() => setImportModalOpen(false)} title="Option 2: Import PDF from VTU Resources" size="lg">
        <div className="space-y-4">
          <Input
            placeholder="Search available VTU PDFs by title or subject..."
            leftIcon={<Search className="w-4 h-4" />}
            value={vtuSearch}
            onChange={(e) => setVtuSearch(e.target.value)}
          />
          {filteredVtuForImport.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="w-8 h-8" />}
              title="No VTU PDFs available to import yet"
              description="Ask an administrator to upload verified VTU PDFs in VTU Resources, or upload a PDF directly from your device."
            />
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto">
              {filteredVtuForImport.map((v) => {
                const alreadySaved = notes.some((n) => n.vtu_resource_id === v.id);
                return (
                  <div key={v.id} className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-sm text-slate-900 dark:text-white truncate">{v.title}</div>
                      <div className="text-xs text-slate-500">
                        {v.subject} · {v.branch} Sem {v.semester} ({v.resource_type})
                      </div>
                    </div>
                    {alreadySaved ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 shrink-0">
                        <CheckCircle2 className="w-4 h-4" /> Saved
                      </span>
                    ) : (
                      <Button size="sm" variant="primary" isLoading={importingId === v.id} onClick={() => handleImportVtu(v.id)}>
                        Add to My Notes
                      </Button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </Modal>

      {/* PDF Preview Modal */}
      <Modal isOpen={Boolean(previewNote)} onClose={() => setPreviewNote(null)} title={previewNote?.title || ''} size="xl">
        {previewNote && (
          <div className="h-[68vh] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700">
            <iframe src={privateFileUrl(previewNote.id, false)} title={previewNote.title} className="w-full h-full" />
          </div>
        )}
      </Modal>
    </div>
  );
}
