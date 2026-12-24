import { useId, useRef, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Terminal } from 'lucide-react';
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
        setErrorMsg('Sign in failed. Check your details and try again.');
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
    <div className="flex min-h-screen flex-col bg-[#0D1117] text-[#E6EDF3]">
      <main className="flex flex-1 items-center justify-center px-4 py-8">
        <section className="workbench-panel w-full max-w-[360px] p-5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#30363D] bg-[#0D1117] text-[#2F81F7]">
                <Terminal className="h-4 w-4" aria-hidden="true" />
              </div>
              <h1 className="text-[15px] font-semibold text-[#E6EDF3]">Custom Payload Encoder</h1>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#8B949E]">
              <span
                className={`h-2 w-2 rounded-full ${backendOnline ? 'bg-[#3FB950]' : 'bg-[#D29922]'}`}
                aria-hidden="true"
              />
              {backendOnline ? 'READY' : 'OFFLINE'}
            </span>
          </div>

          <p className="mt-1.5 text-[13px] text-[#8B949E]">Sign in to your lab workspace</p>

          <div
            role="tablist"
            aria-label="Authentication mode"
            className="mt-4 grid grid-cols-2 gap-1 rounded-[6px] border border-[#30363D] bg-[#0D1117] p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'login'}
              onClick={() => {
                setMode('login');
                setErrorMsg('');
              }}
              className={`h-7 rounded-[4px] text-[12px] font-medium ${
                mode === 'login' ? 'bg-[#21262D] text-[#E6EDF3]' : 'text-[#8B949E] hover:text-[#E6EDF3]'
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
              className={`h-7 rounded-[4px] text-[12px] font-medium ${
                mode === 'register'
                  ? 'bg-[#21262D] text-[#E6EDF3]'
                  : 'text-[#8B949E] hover:text-[#E6EDF3]'
              }`}
            >
              Create Account
            </button>
          </div>

          <form method="post" onSubmit={handleSubmit} className="mt-4 space-y-3">
            {errorMsg && (
              <div
                id={errorId}
                role="alert"
                className="rounded-[6px] border border-[#F85149]/50 bg-[#F85149]/10 px-3 py-2 text-[12px] text-[#F85149]"
              >
                {errorMsg}
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label htmlFor="auth-fullname" className="block text-[12px] font-medium text-[#E6EDF3]">
                  Full Name
                </label>
                <input
                  id="auth-fullname"
                  name="fullname"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Vivek Kumar"
                  className="mt-1 h-9 w-full rounded-[6px] border border-[#30363D] bg-[#010409] px-3 text-[13px] text-[#E6EDF3] placeholder-[#8B949E]/55"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block text-[12px] font-medium text-[#E6EDF3]">
                Email
              </label>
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
                className="mt-1 h-9 w-full rounded-[6px] border border-[#30363D] bg-[#010409] px-3 font-mono text-[13px] text-[#E6EDF3] placeholder-[#8B949E]/55"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="auth-password" className="block text-[12px] font-medium text-[#E6EDF3]">
                  Password
                </label>
                {mode === 'register' && (
                  <span id={passwordHintId} className="font-mono text-[11px] text-[#8B949E]">
                    Min 8 chars
                  </span>
                )}
              </div>
              <div className="relative mt-1">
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
                  className="h-9 w-full rounded-[6px] border border-[#30363D] bg-[#010409] pl-3 pr-9 font-mono text-[13px] text-[#E6EDF3] placeholder-[#8B949E]/55"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-pressed={showPassword}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-[4px] text-[#8B949E] hover:bg-[#21262D] hover:text-[#E6EDF3]"
                >
                  {showPassword ? (
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex h-8 w-full items-center justify-center rounded-[6px] bg-[#2F81F7] px-3 text-[13px] font-medium text-white hover:bg-[#388BFD] disabled:opacity-60"
            >
              {mode === 'login'
                ? submitting
                  ? 'Signing in...'
                  : 'Sign In'
                : submitting
                  ? 'Creating account...'
                  : 'Create Account'}
            </button>
          </form>

          <div className="mt-4 flex items-center justify-between gap-2 rounded-[6px] border border-[#30363D] bg-[#0D1117] px-3 py-2 text-[12px]">
            <div className="min-w-0">
              <p className="font-medium text-[#E6EDF3]">Demo Account</p>
              <p className="truncate font-mono text-[11px] text-[#8B949E]">
                researcher@lab.local · LabUser#2026
              </p>
            </div>
            <button
              type="button"
              onClick={fillDemoCredentials}
              className="inline-flex h-8 shrink-0 items-center rounded-[6px] border border-[#30363D] bg-[#21262D] px-2.5 text-[12px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
            >
              Fill
            </button>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#30363D] bg-[#161B22] px-4 py-2.5 text-center text-[12px] text-[#8B949E]">
        Custom Payload Encoder · Unified Mentor cybersecurity internship project by Vivek Kumar, BCA (Cybersecurity), Noida International University.
      </footer>
    </div>
  );
}
