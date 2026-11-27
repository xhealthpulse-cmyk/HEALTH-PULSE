import React, { useState } from 'react';
import {
  Activity,
  CheckCircle2,
  HeartPulse,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  User as UserIcon,
  Wind,
} from 'lucide-react';
import { useHealthBuddy } from '../context/HealthBuddyContext';

export const AuthScreen: React.FC = () => {
  const {
    user,
    needsVerification,
    registerWithEmail,
    loginWithEmail,
    loginWithGoogle,
    resendVerificationEmail,
    refreshVerificationStatus,
    logout,
  } = useHealthBuddy();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [favouriteFruit, setFavouriteFruit] = useState('Mango');
  const [favouriteSport, setFavouriteSport] = useState('Cricket');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  const mapAuthError = (err: unknown): string => {
    const code = (err as { code?: string })?.code || '';
    const raw = err instanceof Error ? err.message : String(err);
    if (code === 'auth/email-already-in-use') {
      return 'An account with this email already exists. Try signing in instead.';
    }
    if (code === 'auth/invalid-credential' || code === 'auth/wrong-password') {
      return 'Incorrect email or password. Please check and try again.';
    }
    if (code === 'auth/user-not-found') {
      return 'No account found for this email. Please register first.';
    }
    if (code === 'auth/weak-password') {
      return 'Password should be at least 6 characters long.';
    }
    if (code === 'auth/operation-not-allowed') {
      return 'Email/Password sign-in is not enabled in Firebase Console yet. Enable it under Authentication > Sign-in method > Email/Password, or use Google Sign-In below.';
    }
    if (code === 'auth/popup-closed-by-user') {
      return 'Google sign-in window was closed before completing.';
    }
    return raw || 'Unable to sign in right now.';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);

    if (!email.trim() || !password) {
      setErrorMsg('Please enter your email and password.');
      return;
    }

    if (mode === 'register') {
      if (!name.trim()) {
        setErrorMsg('Please enter your name.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Please choose a password of at least 6 characters.');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await registerWithEmail({
          name,
          email,
          password,
          studentClass: 'Class 8',
          favouriteFruit,
          favouriteSport,
        });
        setInfoMsg(
          'Account created! Please check your email inbox to verify your account.',
        );
      } else {
        await loginWithEmail(email, password);
      }
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setErrorMsg(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (needsVerification && user) {
    return (
      <div className="min-h-screen bg-[#0b1116] flex items-center justify-center p-4">
        <div className="w-full max-w-md rounded-2xl hb-card p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-teal-500/15 border border-teal-500/30 text-teal-400 flex items-center justify-center">
              <Mail className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-100">
                Verify your email
              </h1>
              <p className="text-xs text-slate-400">{user.email}</p>
            </div>
          </div>

          <p className="text-sm text-slate-300 leading-relaxed">
            We sent a verification link to your inbox so your habits, chat
            history, and badges stay private and secure. Click the link in your
            email, then tap the button below.
          </p>

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setSubmitting(true);
                await refreshVerificationStatus();
                setSubmitting(false);
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl hb-btn-primary py-2.5 px-4 text-sm cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              I&apos;ve Verified — Continue to Health Pulse
            </button>

            <button
              type="button"
              disabled={submitting}
              onClick={async () => {
                setSubmitting(true);
                await resendVerificationEmail();
                setSubmitting(false);
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl hb-btn-secondary py-2.5 px-4 text-sm cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className="w-4 h-4 text-sky-400" />
              Resend Verification Email
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl py-2 px-4 text-xs font-medium text-slate-400 hover:text-slate-100 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out / Use another account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b1116] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Intro Panel */}
        <div className="lg:col-span-5 rounded-2xl bg-[#101c24] border border-[#223442] text-slate-100 p-6 sm:p-8 flex flex-col justify-between">
          <div className="space-y-5">
            <div className="inline-flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-teal-600 flex items-center justify-center">
                <HeartPulse className="w-5 h-5 text-white" />
              </div>
              <div>
                <span className="text-xl font-extrabold tracking-tight block leading-none text-white">
                  Health Pulse
                </span>
                <span className="text-xs text-slate-400">
                  Daily Wellness · 3D AI Body · AI Doctor
                </span>
              </div>
            </div>

            <div className="space-y-2 pt-2">
              <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight text-white">
                Calm, practical daily care in one place.
              </h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Explore the interactive 3D AI Body, practice guided breathing,
                track hydration and sleep, and consult AI Doctor in English or
                Hindi.
              </p>
            </div>

            <ul className="space-y-3 pt-2 text-sm text-slate-300">
              <li className="flex items-start gap-2.5">
                <Activity className="w-4 h-4 mt-0.5 shrink-0 text-teal-400" />
                <span>Interactive 3D AI Body with clickable organ guides</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Wind className="w-4 h-4 mt-0.5 shrink-0 text-sky-400" />
                <span>Guided breathing studio (Box &amp; 4-7-8 exercises)</span>
              </li>
              <li className="flex items-start gap-2.5">
                <HeartPulse className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
                <span>AI Doctor chat with medical report &amp; photo analysis</span>
              </li>
            </ul>
          </div>

          <div className="mt-6 rounded-xl bg-[#15242e] border border-[#243746] p-3.5 text-xs text-slate-300 leading-relaxed flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5 text-teal-400" />
            <span>
              General wellness education only — never diagnoses illnesses or
              replaces qualified medical care.
            </span>
          </div>
        </div>

        {/* Right Auth Form Panel */}
        <div className="lg:col-span-7 rounded-2xl hb-card p-6 sm:p-8 flex flex-col justify-center">
          <div className="flex rounded-xl bg-[#0d151b] border border-[#22303c] p-1 mb-6">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setErrorMsg(null);
              }}
              className={`flex-1 rounded-lg py-2 text-sm font-semibold transition cursor-pointer ${
                mode === 'register'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              Create Account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    maxLength={80}
                    className="w-full rounded-xl border border-[#2a3b49] bg-[#0d151b] pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  autoComplete="email"
                  className="w-full rounded-xl border border-[#2a3b49] bg-[#0d151b] pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    mode === 'register'
                      ? 'Create a password (min 6 chars)'
                      : 'Enter your password'
                  }
                  autoComplete={
                    mode === 'register' ? 'new-password' : 'current-password'
                  }
                  className="w-full rounded-xl border border-[#2a3b49] bg-[#0d151b] pl-9 pr-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Favourite Fruit
                  </label>
                  <input
                    type="text"
                    value={favouriteFruit}
                    onChange={(e) => setFavouriteFruit(e.target.value)}
                    placeholder="Mango, Guava, Banana..."
                    maxLength={60}
                    className="w-full rounded-xl border border-[#2a3b49] bg-[#0d151b] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Favourite Sport
                  </label>
                  <input
                    type="text"
                    value={favouriteSport}
                    onChange={(e) => setFavouriteSport(e.target.value)}
                    placeholder="Cricket, Badminton, Football..."
                    maxLength={60}
                    className="w-full rounded-xl border border-[#2a3b49] bg-[#0d151b] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-teal-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {errorMsg && (
              <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300">
                {errorMsg}
              </div>
            )}

            {infoMsg && (
              <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-300">
                {infoMsg}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl hb-btn-primary py-2.5 px-4 text-sm cursor-pointer disabled:opacity-60"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Sign In to Health Pulse'}
            </button>
          </form>

          <div className="relative my-5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#22303c]" />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="bg-[#121b22] px-2.5 text-slate-500">or</span>
            </div>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={handleGoogleSignIn}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl hb-btn-secondary py-2.5 px-4 text-sm cursor-pointer disabled:opacity-60"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.37 24 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.37 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
              />
            </svg>
            Continue with Google
          </button>
        </div>
      </div>
    </div>
  );
};
