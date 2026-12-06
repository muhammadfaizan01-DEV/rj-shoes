import React, { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { Logo } from '../../components/Logo';

export function AdminLoginPage() {
  const { user, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('admin@rjshoes.pk');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      showToast('Welcome back, Admin!');
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#070709] flex flex-col items-center justify-center p-4 overflow-hidden">
      <div
        aria-hidden="true"
        className="absolute w-[480px] h-[480px] rounded-full bg-amber-500/10 blur-3xl pointer-events-none"
      />
      <div className="relative z-10 w-full max-w-md bg-zinc-950/95 backdrop-blur-md border border-amber-500/35 border-t-2 border-t-amber-400 rounded-3xl p-7 sm:p-8 shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <Logo size="md" />
          </div>
          <div className="inline-flex items-center gap-1.5 bg-amber-400/15 text-amber-300 text-xs font-bold px-3 py-1 rounded-full mt-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            Admin Role Authentication
          </div>
          <h1 className="text-xl font-extrabold text-white pt-1">Admin Dashboard Sign In</h1>
          <p className="text-xs text-zinc-400">
            Manage products, inventory, orders, categories, and store settings.
          </p>
        </div>

        {error && (
          <div className="bg-red-950/80 border border-red-700 text-red-200 text-xs font-medium px-4 py-3 rounded-xl">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-zinc-300 mb-1.5">Admin Email</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-xl pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-zinc-300 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full bg-zinc-900 border border-zinc-700 text-white rounded-xl pl-10 pr-10 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label="Toggle password visibility"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-gradient-to-r from-amber-500 to-yellow-400 hover:from-amber-400 hover:to-yellow-300 text-zinc-950 font-extrabold py-3 rounded-xl shadow-lg text-sm cursor-pointer"
          >
            {submitting ? 'Signing In...' : 'Login to Dashboard →'}
          </button>
        </form>

        <div className="bg-zinc-900/90 border border-zinc-800 rounded-xl p-3 text-[11px] text-zinc-400 space-y-1">
          <p className="font-bold text-amber-300">Default Admin Credentials:</p>
          <p>Email: <code className="text-white">admin@rjshoes.pk</code></p>
          <p>Password: <code className="text-white">Admin@123</code></p>
        </div>

        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-amber-300">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to RJ Shoes Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
