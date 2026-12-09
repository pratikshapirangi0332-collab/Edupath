import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { Shield, FileText, HelpCircle, KeyRound, ArrowLeft } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { phpApi } from '../lib/api';
import { getApiError } from '../lib/utils';
import toast from 'react-hot-toast';

export function PrivacyPolicyPage() {
  return (
    <div className="pt-24 pb-16 min-h-screen bg-slate-50 dark:bg-slate-950 px-4">
      <div className="max-w-3xl mx-auto">
        <Card className="p-8 space-y-4">
          <div className="flex items-center gap-2 text-primary-600">
            <Shield className="w-6 h-6" />
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">Privacy Policy</h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            EduPath protects student privacy using PHP password_hash() bcrypt hashing, PDO prepared statements, and HttpOnly session authentication. Passwords and OAuth/SMTP/Judge0 secrets are never exposed in client-side code.
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Personal notes uploaded by students remain restricted to their owner and are never exposed through public URLs.
          </p>
        </Card>
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="pt-24 pb-16 min-h-screen bg-slate-50 dark:bg-slate-950 px-4">
      <div className="max-w-3xl mx-auto">
        <Card className="p-8 space-y-4">
          <div className="flex items-center gap-2 text-primary-600">
            <FileText className="w-6 h-6" />
            <h1 className="text-2xl font-black text-slate-900 dark:text-white">Terms of Service</h1>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            EduPath provides structured learning tracks, quizzes, coding challenges, and study tools for engineering students. Always verify official VTU exam results and announcements through official portals.
          </p>
        </Card>
      </div>
    </div>
  );
}

export function HelpCenterPage() {
  const faqs = [
    { q: 'How does Google Sign-In work?', a: 'EduPath uses official Google OAuth 2.0. We never ask for or store your Google account password.' },
    { q: 'How do I verify my email?', a: 'After registering, enter the 6-digit OTP sent via SMTP (or shown in development mode when SMTP is unconfigured).' },
    { q: 'How do I switch between Light and Dark mode?', a: 'Use the Sun/Moon toggle in the navigation bar or Settings. Your preference is saved across sessions.' },
  ];

  return (
    <div className="pt-24 pb-16 min-h-screen bg-slate-50 dark:bg-slate-950 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="text-center">
          <HelpCircle className="w-10 h-10 text-primary-600 mx-auto mb-2" />
          <h1 className="text-3xl font-black text-slate-900 dark:text-white">Help Center</h1>
        </div>
        <div className="space-y-4">
          {faqs.map((f) => (
            <Card key={f.q}>
              <h2 className="font-bold text-slate-900 dark:text-white mb-1.5 text-base">{f.q}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">{f.a}</p>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{ smtpConfigured: boolean; emailSent: boolean; devResetUrl?: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      const res = await phpApi.post('/auth/forgot-password', { email: email.trim() });
      setResult(res.data.data);
      toast.success(res.data.message || 'Password reset request processed.');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md card p-8">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-primary-600 font-medium mb-4 hover:underline">
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Login
        </Link>
        <div className="w-11 h-11 rounded-xl bg-primary-100 dark:bg-primary-900/30 text-primary-600 flex items-center justify-center mb-4">
          <KeyRound className="w-5 h-5" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Forgot Password</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
          Enter your registered email address to receive a secure, expiring password reset link.
        </p>

        {result ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300 space-y-2">
              {result.emailSent ? (
                <p>Reset instructions have been sent to <strong>{email}</strong>.</p>
              ) : (
                <p>
                  <strong>SMTP Not Configured:</strong> Email was not dispatched externally because SMTP credentials are missing in <code className="font-mono">backend/php/.env</code>.
                </p>
              )}
              {result.devResetUrl && (
                <p>
                  Development reset link:{' '}
                  <Link to={result.devResetUrl} className="text-primary-600 underline font-semibold">
                    Open Reset Password Page
                  </Link>
                </p>
              )}
            </div>
            <Link to="/login" className="btn-outline text-xs w-full justify-center">
              Return to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              required
              placeholder="you@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <Button type="submit" isLoading={loading} className="w-full">
              Send Reset Link
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token') || '';
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await phpApi.post('/auth/reset-password', { token, password });
      toast.success('Password reset successfully! Please sign in.');
      navigate('/login');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md card p-8">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">Set New Password</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-6">
          Choose a strong new password (8+ chars, 1 uppercase letter, 1 number).
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label="New Password" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
          <Input label="Confirm Password" type="password" required value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <Button type="submit" isLoading={loading} className="w-full">
            Update Password
          </Button>
        </form>
      </div>
    </div>
  );
}
