import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Briefcase, Mail, Lock, ArrowRight, Sparkles } from 'lucide-react';
import { loginUser, clearAuthError } from '../store/slices/authSlice';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@clientpro.io', password: 'Password123!' },
  { label: 'Manager', email: 'manager@clientpro.io', password: 'Password123!' },
  { label: 'Sales Exec', email: 'liam@clientpro.io', password: 'Password123!' },
];

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error, token } = useSelector((state) => state.auth);

  useEffect(() => {
    if (token) navigate('/', { replace: true });
    return () => {
      dispatch(clearAuthError());
    };
  }, [token, navigate, dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await dispatch(loginUser({ email, password }));
    if (loginUser.fulfilled.match(res)) {
      navigate('/');
    }
  };

  const handleDemoFill = (acct) => {
    setEmail(acct.email);
    setPassword(acct.password);
  };

  return (
    <div className="min-h-screen flex bg-slate-900">
      {/* Left Brand Showcase */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 bg-gradient-to-br from-slate-900 via-brand-950 to-slate-900 text-white border-r border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-brand-600 flex items-center justify-center shadow-lg shadow-brand-600/30">
            <Briefcase className="w-5 h-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">ClientPro</span>
        </div>

        <div className="max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/15 border border-brand-400/25 text-brand-300 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            Revenue Operations &amp; Customer Intelligence
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight">
            Close deals faster with total pipeline clarity.
          </h1>
          <p className="text-slate-300 text-base leading-relaxed">
            Manage customer relationships, drag-and-drop sales pipelines, automated follow-ups,
            and executive sales analytics in one unified workspace.
          </p>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-800">
            <div>
              <p className="text-2xl font-bold text-white">7-Stage</p>
              <p className="text-xs text-slate-400 mt-0.5">Kanban Pipeline</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">RBAC</p>
              <p className="text-xs text-slate-400 mt-0.5">Role Permissions</p>
            </div>
            <div>
              <p className="text-2xl font-bold text-white">CSV</p>
              <p className="text-xs text-slate-400 mt-0.5">Instant Reports</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          ClientPro CRM &bull; Built with React, Redux Toolkit, Node.js &amp; MongoDB
        </p>
      </div>

      {/* Right Auth Card */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 bg-slate-50">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-xl border border-slate-200 p-8">
          <div className="mb-6">
            <h2 className="text-2xl font-bold text-slate-900">Sign in to ClientPro</h2>
            <p className="text-sm text-slate-500 mt-1">
              Enter your credentials to access your CRM dashboard.
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Work Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@company.com"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-brand-600 text-white text-sm font-semibold hover:bg-brand-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2.5">
              Quick Fill Seeded Demo Accounts
            </p>
            <div className="grid grid-cols-3 gap-2">
              {DEMO_ACCOUNTS.map((acct) => (
                <button
                  key={acct.email}
                  type="button"
                  onClick={() => handleDemoFill(acct)}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-brand-50 hover:border-brand-200 hover:text-brand-700 transition-colors"
                >
                  {acct.label}
                </button>
              ))}
            </div>
          </div>

          <p className="text-sm text-center text-slate-500 mt-6">
            New to ClientPro?{' '}
            <Link to="/register" className="font-semibold text-brand-600 hover:text-brand-700">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
