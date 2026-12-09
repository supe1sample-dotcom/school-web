import React, { useState } from 'react';
import { Bus, Eye, EyeOff, KeyRound, Loader2, ShieldCheck } from 'lucide-react';
import { useTransit } from '../store/TransitContext';

export const LoginPage: React.FC = () => {
  const { login, navigate } = useTransit();
  const [schoolCode, setSchoolCode] = useState('SCH-OAK-2026');
  const [username, setUsername] = useState('admin@oakridge');
  const [password, setPassword] = useState('SkoolPath2026!');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    const res = login(schoolCode, username, password, rememberMe);
    if (!res.ok) {
      setIsSubmitting(false);
      setError(res.error || 'Authentication failed.');
    } else {
      setError('');
    }
  };

  return (
    <div className="bg-background text-on-surface font-body min-h-screen flex items-center justify-center p-gutter-md antialiased">
      <main className="page-enter fade-in w-full max-w-4xl bg-surface border border-outline-variant rounded-xl shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-2">
        {/* Left Branded Panel */}
        <section className="bg-primary-navy text-on-primary-navy p-gutter-xl flex flex-col justify-between gap-8">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary text-on-primary flex items-center justify-center">
              <Bus className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-headline text-headline-md text-on-primary-navy">SkoolPath</p>
              <p className="font-label text-label-md text-on-primary-navy/70">
                School Transport Control
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            <h1 className="font-headline text-headline-lg text-on-primary-navy">
              Centralized School Fleet &amp; Student Safety
            </h1>
            <p className="font-body text-body-sm text-on-primary-navy/80">
              Sign in to manage students, buses, conductors, live GPS tracking, and daily boarding
              attendance for your school.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-surface/10 border border-on-primary-navy/15 flex items-center gap-3">
            <ShieldCheck className="w-5 h-5 text-primary-container shrink-0" aria-hidden="true" />
            <p className="font-body text-body-sm text-on-primary-navy/90">
              School-scoped access · Demo: <span className="font-mono">SCH-OAK-2026</span> /{' '}
              <span className="font-mono">admin@oakridge</span>
            </p>
          </div>
        </section>

        {/* Right Login Form */}
        <section className="p-gutter-xl flex flex-col justify-center gap-6">
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">
              Administrator Sign In
            </h2>
            <p className="font-body text-body-sm text-on-surface-variant mt-1">
              Enter your school code and credentials to continue.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div>
              <label
                htmlFor="login-code"
                className="block font-label text-label-md text-on-surface mb-1"
              >
                School Code *
              </label>
              <input
                id="login-code"
                type="text"
                value={schoolCode}
                onChange={(e) => setSchoolCode(e.target.value)}
                placeholder="e.g. SCH-OAK-2026"
                className="w-full rounded-lg border border-outline-variant px-3 py-2.5 font-mono text-mono-sm transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>
            <div>
              <label
                htmlFor="login-user"
                className="block font-label text-label-md text-on-surface mb-1"
              >
                Username *
              </label>
              <input
                id="login-user"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="admin@oakridge"
                className="w-full rounded-lg border border-outline-variant px-3 py-2.5 text-body-md transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>
            <div>
              <label
                htmlFor="login-pass"
                className="block font-label text-label-md text-on-surface mb-1"
              >
                Password *
              </label>
              <div className="relative">
                <input
                  id="login-pass"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-outline-variant px-3 py-2.5 pr-12 sm:pr-10 text-body-md transition-colors focus:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Show or hide password"
                  aria-pressed={showPass}
                  className="min-h-11 min-w-11 sm:min-h-0 sm:min-w-0 inline-flex items-center justify-center absolute right-1 sm:right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-on-surface-variant hover:text-on-surface hover:bg-surface-container active:scale-[0.97] transition-[background-color,color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {showPass ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-body-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-outline text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
                <span className="text-on-surface-variant">Remember me</span>
              </label>
              <button
                type="button"
                onClick={() => navigate('forgot-password')}
                className="font-label text-label-md text-primary hover:underline rounded active:scale-[0.97] transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Forgot password?
              </button>
            </div>

            {error && (
              <p role="alert" className="p-2.5 rounded bg-error-container text-on-error-container text-body-sm">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-70"
            >
              {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              <span>{isSubmitting ? 'Signing in...' : 'Sign In to Dashboard'}</span>
            </button>
          </form>
        </section>
      </main>
    </div>
  );
};

export const ForgotPasswordPage: React.FC = () => {
  const { navigate } = useTransit();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting || !email.trim()) return;
    setIsSubmitting(true);
    setSent(true);
    window.setTimeout(() => setIsSubmitting(false), 300);
  };

  return (
    <div className="bg-background text-on-surface font-body min-h-screen flex items-center justify-center p-gutter-md antialiased">
      <main className="page-enter fade-in w-full max-w-md bg-surface border border-outline-variant rounded-xl shadow-sm p-gutter-xl flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary-navy text-on-primary-navy flex items-center justify-center">
            <Bus className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="font-headline text-headline-md text-on-surface">SkoolPath</span>
        </div>
        <div>
          <h1 className="font-headline text-headline-md text-on-surface">Forgot Password</h1>
          <p className="font-body text-body-sm text-on-surface-variant mt-1">
            Enter your registered administrator email to receive a password reset link.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="fp-email" className="block font-label text-label-md mb-1">
              Registered Email *
            </label>
            <input
              id="fp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@oakridge.edu"
              className="w-full rounded-lg border border-outline-variant px-3 py-2.5 text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          {sent && (
            <div role="status" className="p-3 rounded-lg bg-success-container text-on-success-container text-body-sm">
              Reset instructions sent! Check your inbox or{' '}
              <button
                type="button"
                onClick={() => navigate('reset-password')}
                className="underline font-label rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                proceed to Reset Password
              </button>
              .
            </div>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-70"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{isSubmitting ? 'Sending...' : 'Send Reset Link'}</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('login')}
            className="text-center font-label text-label-md text-on-surface-variant hover:text-primary rounded py-1 active:scale-[0.97] transition-[color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Back to Sign In
          </button>
        </form>
      </main>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const { navigate } = useTransit();
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (newPass.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (newPass !== confirmPass) {
      setError('Passwords do not match.');
      return;
    }
    setIsSubmitting(true);
    setError('');
    setDone(true);
    window.setTimeout(() => setIsSubmitting(false), 300);
  };

  return (
    <div className="bg-background text-on-surface font-body min-h-screen flex items-center justify-center p-gutter-md antialiased">
      <main className="page-enter fade-in w-full max-w-md bg-surface border border-outline-variant rounded-xl shadow-sm p-gutter-xl flex flex-col gap-6">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-primary-navy text-on-primary-navy flex items-center justify-center">
            <KeyRound className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="font-headline text-headline-md text-on-surface">Reset Password</span>
        </div>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="rp-new" className="block font-label text-label-md mb-1">
              New Password *
            </label>
            <input
              id="rp-new"
              type="password"
              required
              minLength={8}
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              className="w-full rounded-lg border border-outline-variant px-3 py-2.5 text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div>
            <label htmlFor="rp-confirm" className="block font-label text-label-md mb-1">
              Confirm Password *
            </label>
            <input
              id="rp-confirm"
              type="password"
              required
              minLength={8}
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              className="w-full rounded-lg border border-outline-variant px-3 py-2.5 text-body-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          {error && (
            <p role="alert" className="p-2.5 rounded bg-error-container text-on-error-container text-body-sm">
              {error}
            </p>
          )}
          {done && (
            <div role="status" className="p-3 rounded-lg bg-success-container text-on-success-container text-body-sm">
              Password updated!{' '}
              <button
                type="button"
                onClick={() => navigate('login')}
                className="underline font-label rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Sign in now
              </button>
              .
            </div>
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-primary text-on-primary font-label text-label-lg hover:bg-primary-navy active:scale-[0.97] transition-[background-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-70"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            <span>{isSubmitting ? 'Updating...' : 'Update Password'}</span>
          </button>
        </form>
      </main>
    </div>
  );
};
