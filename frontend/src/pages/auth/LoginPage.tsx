import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  ArrowRight,
  AlertCircle,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { EduPathLogo } from '../../components/brand/EduPathLogo';
import { Input } from '../../components/ui/Input';
import toast from 'react-hot-toast';
import { getApiError } from '../../lib/utils';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: { client_id: string; callback: (res: { credential?: string }) => void }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

const schema = z.object({
  email: z.string().email('Please enter a valid Gmail or email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

type FormData = z.infer<typeof schema>;
type GoogleCredentialResponse = { credential?: string };

const REMEMBER_EMAIL_KEY = 'edupath_remembered_email';
let googleCredentialHandler: ((response: GoogleCredentialResponse) => Promise<void>) | null = null;
let googleIdentityInitialized = false;

export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem(REMEMBER_EMAIL_KEY)));
  const [googleLoading, setGoogleLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const { login, loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;

    const initGis = () => {
      const googleId = window.google?.accounts?.id;
      const button = googleBtnRef.current;
      if (!googleId || !button) return;

      if (!googleIdentityInitialized) {
        googleId.initialize({
          client_id: googleClientId,
          callback: (response) => {
            if (googleCredentialHandler) void googleCredentialHandler(response);
          },
        });
        googleIdentityInitialized = true;
      }

      button.innerHTML = '';
      googleId.renderButton(button, {
        theme: 'outline',
        size: 'large',
        width: Math.max(200, Math.min(400, Math.floor(button.getBoundingClientRect().width))),
        text: 'continue_with',
      });
    };

    googleCredentialHandler = async (response) => {
      if (!response.credential) {
        toast.error('Google Sign-In was cancelled.');
        return;
      }
      setGoogleLoading(true);
      setFormError(null);
      try {
        await loginWithGoogle(response.credential);
        toast.success('Signed in with Google!');
        navigate('/home');
      } catch (err) {
        const msg = getApiError(err);
        setFormError(msg);
        toast.error(msg);
      } finally {
        setGoogleLoading(false);
      }
    };

    let script: HTMLScriptElement | null = null;
    if (window.google?.accounts?.id) {
      initGis();
    } else {
      script = document.getElementById('google-identity-services') as HTMLScriptElement | null;
      if (!script) {
        script = document.createElement('script');
        script.id = 'google-identity-services';
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
      }
      script.addEventListener('load', initGis);
      if (!script.isConnected) document.head.appendChild(script);
    }

    return () => {
      googleCredentialHandler = null;
      script?.removeEventListener('load', initGis);
    };
  }, [googleClientId, loginWithGoogle, navigate]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: localStorage.getItem(REMEMBER_EMAIL_KEY) || '',
      password: '',
    },
  });

  const onSubmit = async (data: FormData) => {
    setFormError(null);
    try {
      await login(data.email, data.password);
      if (rememberMe) {
        localStorage.setItem(REMEMBER_EMAIL_KEY, data.email.trim().toLowerCase());
      } else {
        localStorage.removeItem(REMEMBER_EMAIL_KEY);
      }
      toast.success('Welcome back to EduPath!');
      navigate('/student/dashboard');
    } catch (err) {
      const msg = getApiError(err);
      setFormError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 relative overflow-hidden">
      {/* Decorative Technology Gradients */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-96 h-96 bg-violet-600/25 rounded-full blur-3xl" />

      {/* Left Brand Showcase */}
      <div className="hidden lg:flex lg:w-1/2 relative flex-col justify-between p-12 text-white">
        <div className="relative z-10">
          <EduPathLogo size="lg" showTagline inverted />
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs text-cyan-200 font-semibold">
            <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
            <span>Learn. Practice. Build.</span>
          </div>
          <h2 className="text-4xl font-black leading-tight">
            Your engineering journey begins with clarity and daily practice.
          </h2>
          <p className="text-slate-300 text-sm leading-relaxed">
            Access structured engineering tracks, interactive coding challenges, VTU academic resources, and verified progress certificates in one unified workspace.
          </p>

          <div className="space-y-3 pt-2">
            {[
              'Structured courses with video lessons, notes, and assessments',
              'Interactive Code Arena across C, C++, Java, Python & JavaScript',
              'VTU branch & semester PDFs, personal notes, and exam rankings',
            ].map((item) => (
              <div key={item} className="flex items-start gap-2.5 text-xs text-slate-200">
                <ShieldCheck className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="relative z-10 text-slate-400 text-xs">
          © {new Date().getFullYear()} EduPath. Built for engineering learners.
        </div>
      </div>

      {/* Right Glass Login Card */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-5 sm:p-10 relative z-10">
        <div className="w-full max-w-md bg-white/95 dark:bg-slate-900/90 backdrop-blur-xl border border-white/20 dark:border-slate-700/70 rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 animate-fade-in">
          <div className="lg:hidden">
            <EduPathLogo size="md" showTagline />
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
              Welcome Back to EduPath
            </h1>
            <p className="text-slate-600 dark:text-slate-400 text-sm mt-1">
              Continue your engineering journey. Learn, practice and achieve more.
            </p>
          </div>

          {formError && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 flex items-start gap-2.5 text-xs text-rose-700 dark:text-rose-200"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{formError}</span>
            </div>
          )}

          {/* Google Sign-In */}
          {googleClientId ? (
            <div>
              <div ref={googleBtnRef} className="w-full flex justify-center min-h-[42px]" />
              {googleLoading && (
                <p className="text-xs text-center text-primary-600 mt-2">
                  Verifying Google account...
                </p>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => toast.error('Add VITE_GOOGLE_CLIENT_ID in Vercel Environment Variables (and frontend/.env) to enable Google Sign-In.')}
              className="w-full flex items-center justify-center gap-3 px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-semibold text-sm transition-all shadow-sm"
            >
              <svg className="w-5 h-5" viewBox="0 0 24 24" aria-hidden="true">
                <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
              </svg>
              <span>Continue with Google</span>
            </button>
          )}

          <div className="relative flex items-center justify-center">
            <div className="border-t border-slate-200 dark:border-slate-700 w-full" />
            <span className="px-3 text-[11px] uppercase tracking-wider text-slate-400 bg-white dark:bg-slate-900 whitespace-nowrap">
              or sign in with email
            </span>
            <div className="border-t border-slate-200 dark:border-slate-700 w-full" />
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Gmail / Email Address"
              type="email"
              placeholder="student@gmail.com"
              leftIcon={<Mail className="w-4 h-4" />}
              error={errors.email?.message}
              required
              autoComplete="email"
              {...register('email')}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Enter your password"
              leftIcon={<Lock className="w-4 h-4" />}
              rightIcon={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="hover:text-primary-600 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              }
              error={errors.password?.message}
              required
              autoComplete="current-password"
              {...register('password')}
            />

            <div className="flex items-center justify-between text-xs sm:text-sm">
              <label className="flex items-center gap-2 cursor-pointer text-slate-600 dark:text-slate-300 select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 dark:border-slate-600 text-primary-600 focus:ring-primary-500 w-4 h-4"
                />
                <span>Remember me</span>
              </label>

              <Link
                to="/forgot-password"
                className="text-primary-600 dark:text-cyan-400 hover:underline font-medium"
              >
                Forgot password?
              </Link>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              className="w-full bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-700 hover:to-violet-700"
              rightIcon={<ArrowRight className="w-5 h-5" />}
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <p className="text-center text-xs sm:text-sm text-slate-600 dark:text-slate-400 pt-1">
            New to EduPath?{' '}
            <Link
              to="/register"
              className="text-primary-600 dark:text-cyan-400 font-bold hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
