import { useId, useRef, useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, User, UserPlus } from 'lucide-react';
import { motion } from 'framer-motion';
import { labApi } from '../services/api';
import type { AuthUser } from '../types/lab';

interface LoginPageProps {
  backendOnline: boolean;
  onAuthenticated: (user: AuthUser) => void;
}

export function LoginPage({ backendOnline, onAuthenticated }: LoginPageProps) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const emailRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const passwordHintId = useId();

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      const res =
        mode === 'login'
          ? await labApi.login(email, password)
          : await labApi.register(fullName, email, password);

      if (res.authenticated && res.user) {
        onAuthenticated(res.user);
      } else {
        setErrorMsg('Authentication failed. Please try again.');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in right now.');
      emailRef.current?.focus();
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = () => {
    setMode('login');
    setEmail('researcher@lab.local');
    setPassword('LabUser#2026');
    setErrorMsg('');
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#080D18] px-4 py-10 text-[#EAF2FF]">
      <div className="cyber-grid-bg pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-24 top-10 z-0 h-96 w-96 rounded-full bg-[#3978FF]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-10 right-0 z-0 h-96 w-96 rounded-full bg-[#00C8FF]/12 blur-3xl"
      />

      <main className="relative z-10 w-full max-w-md">
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="glass-panel rounded-2xl p-6 sm:p-8"
        >
          {/* Brand Header */}
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#00C8FF]/45 bg-gradient-to-br from-[#00C8FF]/20 to-[#3978FF]/20 shadow-lg shadow-[#00C8FF]/15">
              <ShieldCheck className="h-6 w-6 text-[#00C8FF]" aria-hidden="true" />
            </div>
            <div>
              <h1 className="font-display text-xl font-bold tracking-tight text-[#EAF2FF]">
                CUSTOM PAYLOAD ENCODER
              </h1>
              <p className="text-xs text-[#8293AA]">
                Cybersecurity Research &amp; Obfuscation Analysis Laboratory
              </p>
            </div>
          </div>

          <div className="mt-4 flex items-center justify-between rounded-xl border border-white/10 bg-[#080D18]/70 px-3 py-2 font-mono text-[11px]">
            <span className={backendOnline ? 'text-[#18C98B]' : 'text-[#FFB547]'}>
              {backendOnline ? '● LAB API ONLINE' : '● CONNECTING TO LAB API'}
            </span>
            <span className="text-[#8293AA]">SESSION AUTH</span>
          </div>

          {/* Mode Tabs */}
          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mt-5 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-[#080D18]/70 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'login'
                  ? 'bg-gradient-to-r from-[#00C8FF]/20 to-[#3978FF]/20 text-[#00C8FF] border border-[#00C8FF]/40'
                  : 'text-[#8293AA] hover:text-[#EAF2FF]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'register'}
              onClick={() => {
                setMode('register');
                setErrorMsg('');
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition ${
                mode === 'register'
                  ? 'bg-gradient-to-r from-[#00C8FF]/20 to-[#3978FF]/20 text-[#00C8FF] border border-[#00C8FF]/40'
                  : 'text-[#8293AA] hover:text-[#EAF2FF]'
              }`}
            >
              Create Account
            </button>
          </div>

          {/* Semantic Auth Form (Modern Web Guidance compliant) */}
          <form method="post" onSubmit={handleSubmit} className="mt-5 space-y-4">
            {errorMsg && (
              <div
                id={errorId}
                role="alert"
                className="rounded-xl border border-[#FF5263]/45 bg-[#FF5263]/10 px-3.5 py-2.5 text-xs text-[#FF5263]"
              >
                {errorMsg}
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-fullname" className="block text-xs font-medium text-[#EAF2FF]">
                  Full Name
                </label>
                <div className="relative mt-1.5">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8293AA]"
                    aria-hidden="true"
                  />
                  <input
                    id="auth-fullname"
                    name="fullname"
                    type="text"
                    autoComplete="name"
                    enterKeyHint="next"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Enter your full name"
                    className="min-h-11 w-full rounded-xl border border-white/15 bg-[#080D18]/90 py-2.5 pl-9 pr-3 text-sm text-[#EAF2FF] placeholder-[#8293AA]/55 focus:border-[#00C8FF] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-xs font-medium text-[#EAF2FF]">
                Email Address
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8293AA]"
                  aria-hidden="true"
                />
                <input
                  ref={emailRef}
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  spellCheck={false}
                  autoCapitalize="none"
                  autoCorrect="off"
                  enterKeyHint="next"
                  required
                  aria-invalid={errorMsg ? 'true' : undefined}
                  aria-describedby={errorMsg ? errorId : undefined}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="researcher@lab.local"
                  className="min-h-11 w-full rounded-xl border border-white/15 bg-[#080D18]/90 py-2.5 pl-9 pr-3 text-sm text-[#EAF2FF] placeholder-[#8293AA]/55 focus:border-[#00C8FF] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#EAF2FF]">
                  Password
                </label>
                {mode === 'register' && (
                  <span id={passwordHintId} className="font-mono text-[11px] text-[#8293AA]">
                    Min 8 characters
                  </span>
                )}
              </div>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8293AA]"
                  aria-hidden="true"
                />
                <input
                  id="auth-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  enterKeyHint="done"
                  minLength={mode === 'register' ? 8 : 1}
                  required
                  aria-describedby={mode === 'register' ? passwordHintId : undefined}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="Enter password"
                  className="min-h-11 w-full rounded-xl border border-white/15 bg-[#080D18]/90 py-2.5 pl-9 pr-11 text-sm text-[#EAF2FF] placeholder-[#8293AA]/55 focus:border-[#00C8FF] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 inline-flex min-h-8 min-w-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#8293AA] transition hover:bg-white/10 hover:text-[#EAF2FF]"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00C8FF] to-[#3978FF] px-4 py-2.5 text-sm font-semibold text-[#080D18] shadow-lg shadow-[#00C8FF]/20 transition hover:brightness-110 disabled:opacity-60"
            >
              {mode === 'login' ? (
                <>
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  <span>{submitting ? 'Signing In...' : 'Sign In'}</span>
                </>
              ) : (
                <>
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  <span>{submitting ? 'Creating Account...' : 'Create Account'}</span>
                </>
              )}
            </button>
          </form>

          {/* Seeded Lab Demo Account Helper */}
          <div className="mt-5 rounded-xl border border-[#3978FF]/25 bg-[#101827]/80 p-3.5 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="font-semibold text-[#EAF2FF]">Demo Lab Account</p>
                <p className="mt-0.5 font-mono text-[11px] text-[#8293AA]">
                  researcher@lab.local · LabUser#2026
                </p>
              </div>
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="rounded-lg border border-[#00C8FF]/40 bg-[#00C8FF]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#00C8FF] transition hover:bg-[#00C8FF]/20"
              >
                Fill Credentials
              </button>
            </div>
          </div>
        </motion.section>
      </main>
    </div>
  );
}
