import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Eye,
  EyeOff,
  User,
  Mail,
  Lock,
  Phone,
  BookOpen,
  ShieldCheck,
  Camera,
  X,
  CheckCircle2,
  ArrowLeft,
  ArrowRight,
  Building,
  Hash,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import type { RegisterData } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import { EduPathLogo } from '../../components/brand/EduPathLogo';
import { Input, Select } from '../../components/ui/Input';
import { BRANCHES, SEMESTERS, GRADUATION_YEARS } from '../../constants';
import toast from 'react-hot-toast';
import { getApiError } from '../../lib/utils';

const schema = z
  .object({
    name: z.string().min(2, 'Full name must be at least 2 characters').max(60),
    email: z.string().email('Enter a valid Gmail or email address'),
    phone: z.string().optional(),
    college: z.string().min(2, 'Enter your college name'),
    usn: z.string().min(5, 'USN is required').max(20),
    branch: z.string().min(1, 'Select your engineering branch'),
    semester: z.number().min(1).max(8),
    graduationYear: z.number().min(2024),
    scheme: z.string().min(1, 'Select your university scheme'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Must include at least one uppercase letter')
      .regex(/[a-z]/, 'Must include at least one lowercase letter')
      .regex(/[0-9]/, 'Must include at least one number'),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((v) => v === true, {
      message: 'Please accept the Terms and Conditions',
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type FormData = z.infer<typeof schema>;

const STEPS = [
  { id: 0, title: 'Personal Info', icon: User },
  { id: 1, title: 'Academic Info', icon: BookOpen },
  { id: 2, title: 'Account Security', icon: ShieldCheck },
];

export default function RegisterPage() {
  const [step, setStep] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [profilePhotoPreview, setProfilePhotoPreview] = useState<string>('');
  const [pendingEmail, setPendingEmail] = useState<string | null>(null);
  const [registrationComplete, setRegistrationComplete] = useState(false);
  const [otp, setOtp] = useState('');
  const [devNotice, setDevNotice] = useState<string | undefined>();
  const [verifying, setVerifying] = useState(false);

  const { register: registerUser, verifyEmailOtp, resendEmailOtp } = useAuth();
  const navigate = useNavigate();

  const {
    register,
    handleSubmit,
    trigger,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
    defaultValues: {
      semester: 5,
      graduationYear: new Date().getFullYear() + 1,
      scheme: '2022 Scheme',
      acceptTerms: false,
    },
  });

  const passwordVal = watch('password') || '';

  const passwordChecks = useMemo(
    () => ({
      length: passwordVal.length >= 8,
      upper: /[A-Z]/.test(passwordVal),
      lower: /[a-z]/.test(passwordVal),
      number: /[0-9]/.test(passwordVal),
      special: /[^A-Za-z0-9]/.test(passwordVal),
    }),
    [passwordVal]
  );

  const strengthMeta = useMemo(() => {
    const score = Object.values(passwordChecks).filter(Boolean).length;
    if (!passwordVal) return { label: 'Not set', color: 'bg-slate-200 dark:bg-slate-700', width: '0%' };
    if (score <= 2) return { label: 'Weak', color: 'bg-rose-500', width: '35%' };
    if (score === 3) return { label: 'Fair', color: 'bg-amber-500', width: '65%' };
    if (score === 4) return { label: 'Good', color: 'bg-blue-500', width: '85%' };
    return { label: 'Strong', color: 'bg-emerald-500', width: '100%' };
  }, [passwordVal, passwordChecks]);

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      toast.error('Please upload a PNG, JPG, or WEBP photo.');
      return;
    }
    if (file.size > 500 * 1024) {
      toast.error('Profile photo preview must be under 500 KB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setProfilePhotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const nextStep = async () => {
    const fieldsPerStep = [
      ['name', 'email', 'phone'] as const,
      ['college', 'usn', 'branch', 'semester', 'graduationYear', 'scheme'] as const,
      ['password', 'confirmPassword', 'acceptTerms'] as const,
    ];
    const valid = await trigger(fieldsPerStep[step] as any);
    if (valid) setStep((s) => Math.min(s + 1, 2));
  };

  const onSubmit = async (data: FormData) => {
    try {
      const payload: RegisterData = {
        name: data.name.trim(),
        email: data.email.trim().toLowerCase(),
        usn: data.usn.trim().toUpperCase(),
        password: data.password,
        confirmPassword: data.confirmPassword,
        phone: data.phone?.trim(),
        branch: data.branch,
        college: data.college.trim(),
        semester: data.semester,
        graduationYear: data.graduationYear,
        scheme: data.scheme,
        profilePhoto: profilePhotoPreview || undefined,
      };
      const result = await registerUser(payload);
      toast.success('Registration saved! Complete verification to continue.');
      if (result.requiresVerification) {
        setPendingEmail(payload.email);
        setDevNotice(result.devVerificationNotice);
      } else {
        setRegistrationComplete(true);
      }
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingEmail || !otp.trim()) return;
    setVerifying(true);
    try {
      await verifyEmailOtp(pendingEmail, otp.trim());
      toast.success('Email verified! Welcome to EduPath.');
      setRegistrationComplete(true);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!pendingEmail) return;
    try {
      const res = await resendEmailOtp(pendingEmail);
      if (res.devVerificationNotice) setDevNotice(res.devVerificationNotice);
      toast.success(res.verificationEmailSent ? 'New OTP sent to your email.' : 'New OTP generated.');
    } catch (err) {
      toast.error(getApiError(err));
    }
  };

  if (registrationComplete) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl p-8 text-center shadow-2xl border border-white/20 space-y-5 animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-emerald-100 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            Welcome to EduPath!
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Your engineering profile is verified and ready. Jump into your courses, quizzes, and coding challenges.
          </p>
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            onClick={() => navigate('/student/dashboard')}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Go to Student Dashboard
          </Button>
        </div>
      </div>
    );
  }

  if (pendingEmail) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/20">
          <div className="w-12 h-12 rounded-2xl bg-primary-100 dark:bg-primary-900/30 text-primary-600 flex items-center justify-center mb-4">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black text-slate-900 dark:text-white mb-2">
            Verify Your Email
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-5">
            Enter the 6-digit verification OTP for <strong>{pendingEmail}</strong>.
          </p>

          {devNotice && (
            <div className="mb-4 p-3 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
              {devNotice}
            </div>
          )}

          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <Input
              label="Verification Code (OTP)"
              placeholder="Enter 6-digit OTP"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              required
            />
            <Button type="submit" variant="primary" size="lg" className="w-full" isLoading={verifying}>
              Verify Email &amp; Continue
            </Button>
          </form>

          <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
            <button type="button" onClick={handleResend} className="text-primary-600 hover:underline font-medium">
              Resend verification OTP
            </button>
            <button type="button" onClick={() => navigate('/student/dashboard')} className="hover:underline">
              Continue to Dashboard →
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-indigo-950 to-slate-900 relative overflow-hidden flex items-center justify-center py-10 px-4">
      <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-96 h-96 bg-violet-600/25 rounded-full blur-3xl" />

      <div className="relative z-10 w-full max-w-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-white/20 dark:border-slate-700/70 rounded-3xl shadow-2xl p-6 sm:p-10 space-y-6 animate-fade-in">
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <EduPathLogo size="lg" showTagline />
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            Create Your Student Account
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
            Complete all three steps to unlock courses, coding practice, VTU resources, and progress tracking.
          </p>
        </div>

        {/* Step Progress Indicator */}
        <div className="flex items-center justify-between gap-2 pt-1">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const completed = step > i;
            const active = step === i;
            return (
              <div key={s.id} className="flex-1 flex items-center">
                <div className="flex flex-col items-center w-full gap-1.5">
                  <div
                    className={`w-10 h-10 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                      completed
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : active
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 border-transparent text-white shadow-md scale-105'
                        : 'bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-400'
                    }`}
                  >
                    {completed ? <CheckCircle2 className="w-5 h-5" /> : <Icon className="w-4 h-4" />}
                  </div>
                  <span
                    className={`text-[11px] sm:text-xs font-semibold text-center ${
                      active
                        ? 'text-primary-600 dark:text-cyan-400'
                        : completed
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-slate-400'
                    }`}
                  >
                    {s.title}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className="h-0.5 flex-1 -mt-5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full transition-all duration-300 ${
                        step > i ? 'w-full bg-emerald-500' : 'w-0'
                      }`}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
          {step === 0 && (
            <div className="space-y-4 animate-fade-in">
              {/* Optional Profile Photo */}
              <div className="flex flex-col items-center gap-2">
                <div className="relative">
                  <div className="w-20 h-20 rounded-full overflow-hidden border-2 border-dashed border-slate-300 dark:border-slate-600 bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    {profilePhotoPreview ? (
                      <img src={profilePhotoPreview} alt="Profile preview" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-8 h-8 text-slate-400" />
                    )}
                  </div>
                  {profilePhotoPreview ? (
                    <button
                      type="button"
                      onClick={() => setProfilePhotoPreview('')}
                      aria-label="Remove profile photo"
                      className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <label
                      htmlFor="reg-photo"
                      className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-primary-600 text-white flex items-center justify-center shadow cursor-pointer hover:bg-primary-700"
                      title="Upload optional profile photo"
                    >
                      <Camera className="w-3.5 h-3.5" />
                    </label>
                  )}
                  <input
                    id="reg-photo"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handlePhotoSelect}
                    className="hidden"
                  />
                </div>
                <span className="text-[11px] text-slate-500">Profile photo (optional, under 500 KB)</span>
              </div>

              <Input
                label="Full Name"
                placeholder="Enter your full name"
                leftIcon={<User className="w-4 h-4" />}
                error={errors.name?.message}
                required
                {...register('name')}
              />

              <Input
                label="Gmail / Email Address"
                type="email"
                placeholder="student@gmail.com"
                leftIcon={<Mail className="w-4 h-4" />}
                error={errors.email?.message}
                required
                {...register('email')}
              />

              <Input
                label="Phone Number (optional)"
                type="tel"
                placeholder="+91 9876543210"
                leftIcon={<Phone className="w-4 h-4" />}
                error={errors.phone?.message}
                {...register('phone')}
              />
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4 animate-fade-in">
              <Input
                label="College Name"
                placeholder="e.g., R.V. College of Engineering, Bengaluru"
                leftIcon={<Building className="w-4 h-4" />}
                error={errors.college?.message}
                required
                {...register('college')}
              />

              <Input
                label="University Seat Number (USN)"
                placeholder="e.g., 1RV24CS042"
                leftIcon={<Hash className="w-4 h-4" />}
                error={errors.usn?.message}
                required
                {...register('usn')}
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Engineering Branch"
                  options={BRANCHES}
                  error={errors.branch?.message}
                  required
                  {...register('branch')}
                />
                <Select
                  label="Current Semester"
                  options={SEMESTERS.map((s) => ({ value: s, label: `Semester ${s}` }))}
                  error={errors.semester?.message}
                  required
                  {...register('semester', { valueAsNumber: true })}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="University Scheme"
                  options={[
                    { value: '2025 Scheme', label: '2025 Scheme' },
                    { value: '2022 Scheme', label: '2022 CBCS Scheme' },
                    { value: '2021 Scheme', label: '2021 CBCS Scheme' },
                    { value: '2018 Scheme', label: '2018 Scheme' },
                  ]}
                  error={errors.scheme?.message}
                  required
                  {...register('scheme')}
                />
                <Select
                  label="Expected Graduation Year"
                  options={GRADUATION_YEARS.map((y) => ({ value: y, label: String(y) }))}
                  error={errors.graduationYear?.message}
                  required
                  {...register('graduationYear', { valueAsNumber: true })}
                />
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 animate-fade-in">
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                placeholder="Create a strong password"
                leftIcon={<Lock className="w-4 h-4" />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
                error={errors.password?.message}
                required
                {...register('password')}
              />

              {/* Password Strength Indicator */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Password Strength</span>
                  <span className="font-bold text-slate-700 dark:text-slate-300">{strengthMeta.label}</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${strengthMeta.color}`}
                    style={{ width: strengthMeta.width }}
                  />
                </div>
                <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-500 pt-1">
                  <span className={passwordChecks.length ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                    • 8+ characters
                  </span>
                  <span className={passwordChecks.upper ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                    • Uppercase letter
                  </span>
                  <span className={passwordChecks.lower ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                    • Lowercase letter
                  </span>
                  <span className={passwordChecks.number ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                    • Number (0-9)
                  </span>
                </div>
              </div>

              <Input
                label="Confirm Password"
                type={showConfirm ? 'text' : 'password'}
                placeholder="Re-enter your password"
                leftIcon={<Lock className="w-4 h-4" />}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowConfirm((p) => !p)}
                    aria-label="Toggle confirm password visibility"
                  >
                    {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
                error={errors.confirmPassword?.message}
                required
                {...register('confirmPassword')}
              />

              <div>
                <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5 rounded border-slate-300 text-primary-600 focus:ring-primary-500 w-4 h-4"
                    {...register('acceptTerms')}
                  />
                  <span>
                    I accept the{' '}
                    <Link to="/terms" className="text-primary-600 hover:underline font-semibold">
                      Terms and Conditions
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy" className="text-primary-600 hover:underline font-semibold">
                      Privacy Policy
                    </Link>
                    .
                  </span>
                </label>
                {errors.acceptTerms?.message && (
                  <p className="text-xs text-rose-600 mt-1">{errors.acceptTerms.message}</p>
                )}
              </div>
            </div>
          )}

          {/* Navigation Buttons */}
          <div className="flex items-center justify-between gap-3 pt-2">
            {step > 0 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                leftIcon={<ArrowLeft className="w-4 h-4" />}
              >
                Back
              </Button>
            ) : (
              <div />
            )}

            {step < 2 ? (
              <Button
                type="button"
                variant="primary"
                onClick={nextStep}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Continue
              </Button>
            ) : (
              <Button
                type="submit"
                variant="primary"
                isLoading={isSubmitting}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                {isSubmitting ? 'Creating Account...' : 'Create Account'}
              </Button>
            )}
          </div>
        </form>

        <p className="text-center text-xs sm:text-sm text-slate-600 dark:text-slate-400">
          Already have an account?{' '}
          <Link to="/login" className="text-primary-600 dark:text-cyan-400 font-bold hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
