import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldAlert, Lock, ArrowRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { EduPathLogo } from '../../components/brand/EduPathLogo';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { getApiError } from '../../lib/utils';
import toast from 'react-hot-toast';

export default function AdminLoginPage() {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { adminLogin, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (isAuthenticated && user?.role === 'admin') {
      navigate('/admin/dashboard', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password) return;
    setLoading(true);
    try {
      await adminLogin('', password);
      toast.success('Administrator authenticated.');
      navigate('/admin/dashboard');
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-2xl text-white space-y-6">
        <div className="flex items-center justify-between gap-3">
          <EduPathLogo size="md" showTagline inverted />
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-rose-600 to-amber-500 flex items-center justify-center shrink-0">
            <ShieldAlert className="w-5 h-5 text-white" />
          </div>
        </div>

        <div>
          <h1 className="text-xl font-black">EduPath Admin Portal</h1>
          <p className="text-xs text-slate-400">Restricted server-verified administrator access</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Administrator Password"
            type="password"
            required
            placeholder="Enter admin password"
            leftIcon={<Lock className="w-4 h-4" />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="bg-slate-800 border-slate-700 text-white"
          />
          <Button type="submit" variant="primary" isLoading={loading} className="w-full" rightIcon={<ArrowRight className="w-4 h-4" />}>
            Sign In to Admin Console
          </Button>
        </form>
      </div>
    </div>
  );
}
