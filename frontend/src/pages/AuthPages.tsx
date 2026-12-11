import { ShieldCheck } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { api } from '../services/api';

export function LoginPage() {
  const { user, login, clearSession, claimAdmin, authLoading, notify } = useStore();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [showAdminLoginForm, setShowAdminLoginForm] = useState(false);
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  const [adminStatus, setAdminStatus] = useState<{
    envConfigured: boolean;
    claimed: boolean;
    dbConnected?: boolean;
  } | null>(null);
  const [showClaimForm, setShowClaimForm] = useState(false);
  const [claimName, setClaimName] = useState('Store Owner');
  const [claimEmail, setClaimEmail] = useState('');
  const [claimPhone, setClaimPhone] = useState('+92 300 0000000');
  const [claimPassword, setClaimPassword] = useState('');

  useEffect(() => {
    document.title = 'Sign In | Rilli.com';
    api
      .get<{ envConfigured: boolean; claimed: boolean; dbConnected?: boolean }>('/api/auth/admin-status')
      .then((res) => setAdminStatus(res))
      .catch(() => {});
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const u = await login(email, password);
      notify(`Welcome back, ${u.name}`, 'success');
      navigate(u.role === 'admin' ? '/admin' : '/account');
    } catch (err: any) {
      notify(err.message || 'Sign in failed', 'error');
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const u = await login(adminEmail, adminPassword);
      if (u.role !== 'admin') {
        clearSession();
        notify('This account does not have administrator privileges.', 'error');
        return;
      }
      notify(`Welcome back, ${u.name}`, 'success');
      navigate('/admin');
    } catch (err: any) {
      notify(err.message || 'Administrator sign in failed', 'error');
    }
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const u = await claimAdmin(claimName, claimEmail, claimPhone, claimPassword);
      notify('Store administrator account claimed and secured.', 'success');
      navigate(u.role === 'admin' ? '/admin' : '/');
    } catch (err: any) {
      notify(err.message || 'Could not claim admin account', 'error');
    }
  };

  const canShowFirstRunClaim = Boolean(
    adminStatus &&
      adminStatus.dbConnected !== false &&
      !adminStatus.envConfigured &&
      !adminStatus.claimed
  );

  return (
    <main className="max-w-md mx-auto px-4 py-14 space-y-6">
      <div className="bg-white border border-[#E9DAC9] rounded-2xl p-8 space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#800B18]">Rilli.com Account</p>
          <h1 className="font-display text-3xl font-bold text-[#241B19]">Welcome Back</h1>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Email Address</label>
            <input
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
            />
          </div>

          <div className="flex justify-end">
            <Link to="/forgot-password" className="text-xs font-semibold text-[#800B18] hover:underline">
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={authLoading}
            className="w-full py-3 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812] disabled:opacity-50"
          >
            {authLoading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="text-center text-xs text-[#5C4B46]">
          New to Rilli.com?{' '}
          <Link to="/register" className="font-semibold text-[#800B18] hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      {/* Store Administrator Login (consistently visible across all devices and states; backed by strict server auth) */}
      <div className="bg-[#FFF7ED] border border-[#C99A45] rounded-2xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#800B18] shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-lg font-bold text-[#241B19]">Store Administrator Login</h2>
            <p className="text-xs text-[#5C4B46] mt-0.5">
              Authorized store owners and administrators can sign in below to access the Rilli Admin Panel.
            </p>
          </div>
        </div>

        {user?.role === 'admin' ? (
          <Link
            to="/admin"
            className="block w-full text-center py-2.5 rounded-lg bg-[#570812] text-[#FFF7ED] text-xs font-semibold hover:bg-[#800B18] transition-colors"
          >
            Open Admin Dashboard
          </Link>
        ) : !showAdminLoginForm ? (
          <button
            type="button"
            onClick={() => setShowAdminLoginForm(true)}
            className="w-full py-2.5 rounded-lg border border-[#800B18] text-[#800B18] text-xs font-semibold hover:bg-[#800B18] hover:text-[#FFF7ED] transition-colors"
          >
            Admin Login
          </button>
        ) : (
          <form onSubmit={handleAdminLogin} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Admin Email or Username</label>
              <input
                type="text"
                required
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@rilli.com"
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Admin Password</label>
              <input
                type="password"
                required
                value={adminPassword}
                onChange={(e) => setAdminPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm bg-white"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={authLoading}
                className="flex-1 py-2.5 rounded-lg bg-[#570812] text-[#FFF7ED] text-xs font-semibold hover:bg-[#800B18] disabled:opacity-50"
              >
                {authLoading ? 'Verifying...' : 'Sign In as Admin'}
              </button>
              <button
                type="button"
                onClick={() => setShowAdminLoginForm(false)}
                className="px-3 py-2.5 rounded-lg border border-[#DCC7B1] text-xs font-semibold text-[#5C4B46] bg-white hover:bg-[#F5E6D5]"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* First-Run Admin Claim Setup (only visible when DB is connected and no admin is claimed or configured via env) */}
        {canShowFirstRunClaim && (
          <div className="pt-4 border-t border-[#E6CFA7] space-y-3">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#570812]">First-Run Admin Setup</h3>
              <p className="text-xs text-[#5C4B46] mt-0.5">
                No store administrator has been claimed yet. Claim the primary admin account below (one-time setup).
              </p>
            </div>

            {!showClaimForm ? (
              <button
                type="button"
                onClick={() => setShowClaimForm(true)}
                className="w-full py-2.5 rounded-lg border border-[#570812] text-[#570812] text-xs font-semibold hover:bg-[#570812] hover:text-[#FFF7ED] transition-colors"
              >
                Claim Store Administrator Account
              </button>
            ) : (
              <form onSubmit={handleClaimAdmin} className="space-y-3">
                <input
                  type="text"
                  required
                  value={claimName}
                  onChange={(e) => setClaimName(e.target.value)}
                  placeholder="Administrator Full Name"
                  className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm bg-white"
                />
                <input
                  type="email"
                  required
                  value={claimEmail}
                  onChange={(e) => setClaimEmail(e.target.value)}
                  placeholder="Admin Email Address"
                  className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm bg-white"
                />
                <input
                  type="tel"
                  value={claimPhone}
                  onChange={(e) => setClaimPhone(e.target.value)}
                  placeholder="Mobile Number"
                  className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm bg-white"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  value={claimPassword}
                  onChange={(e) => setClaimPassword(e.target.value)}
                  placeholder="Choose Strong Admin Password (8+ chars)"
                  className="w-full px-3 py-2 rounded-lg border border-[#DCC7B1] text-sm bg-white"
                />
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-2.5 rounded-lg bg-[#570812] text-[#FFF7ED] text-xs font-semibold hover:bg-[#800B18] disabled:opacity-50"
                >
                  Create & Lock Admin Account
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

export function RegisterPage() {
  const { register, authLoading, notify } = useStore();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    document.title = 'Create Account | Rilli.com';
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await register(name, email, phone, password);
      notify('Account created! Welcome to Rilli.com.', 'success');
      navigate('/account');
    } catch (err: any) {
      notify(err.message || 'Registration failed', 'error');
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#E9DAC9] rounded-2xl p-8 space-y-6">
        <div className="text-center space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#800B18]">Join Rilli.com</p>
          <h1 className="font-display text-3xl font-bold text-[#241B19]">Create Account</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Full Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Mobile Number</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0300-1234567"
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#5C4B46] mb-1">Password (6+ chars)</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={authLoading}
            className="w-full py-3 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812] disabled:opacity-50"
          >
            {authLoading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-[#5C4B46]">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-[#800B18] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}

export function ForgotPasswordPage() {
  const { notify } = useStore();
  const [email, setEmail] = useState('');
  const [previewToken, setPreviewToken] = useState<string | null>(null);
  const [sentMsg, setSentMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post<{ message: string; previewResetToken?: string }>(
        '/api/auth/forgot-password',
        { email }
      );
      setSentMsg(res.message);
      if (res.previewResetToken) setPreviewToken(res.previewResetToken);
      notify('Reset instructions processed', 'info');
    } catch (err: any) {
      notify(err.message || 'Could not process request', 'error');
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#E9DAC9] rounded-2xl p-8 space-y-5">
        <h1 className="font-display text-2xl font-bold text-[#241B19]">Reset Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Registered email address"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812]"
          >
            Send Reset Instructions
          </button>
        </form>

        {sentMsg && <p className="text-xs text-[#5C4B46] bg-[#FFF7ED] p-3 rounded-lg">{sentMsg}</p>}
        {previewToken && (
          <div className="text-xs bg-[#F5E6D5] p-3 rounded-lg space-y-2">
            <p className="font-semibold text-[#570812]">Local Preview Reset Link:</p>
            <Link
              to={`/reset-password?email=${encodeURIComponent(email)}&token=${previewToken}`}
              className="text-[#800B18] underline break-all"
            >
              Proceed to Reset Password
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { notify } = useStore();
  const [email, setEmail] = useState(searchParams.get('email') || '');
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/auth/reset-password', { email, token, newPassword });
      notify('Password updated! Please sign in.', 'success');
      navigate('/login');
    } catch (err: any) {
      notify(err.message || 'Reset failed', 'error');
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white border border-[#E9DAC9] rounded-2xl p-8 space-y-5">
        <h1 className="font-display text-2xl font-bold text-[#241B19]">Set New Password</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
          />
          <input
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Reset token"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm font-mono"
          />
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="New password (6+ chars)"
            className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCC7B1] text-sm"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#800B18] text-[#FFF7ED] text-sm font-semibold hover:bg-[#570812]"
          >
            Update Password
          </button>
        </form>
      </div>
    </main>
  );
}
