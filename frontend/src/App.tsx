import { useCallback, useEffect, useState } from 'react';
import { LogOut, Menu, RotateCcw, ShieldCheck } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Sidebar } from './components/Sidebar';
import { ToastCenter, type ToastItem, type ToastType } from './components/ToastCenter';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ComparativePage } from './pages/ComparativePage';
import { DetectionLabPage } from './pages/DetectionLabPage';
import { EncodingLabPage } from './pages/EncodingLabPage';
import { InputWorkspacePage } from './pages/InputWorkspacePage';
import { LoginPage } from './pages/LoginPage';
import { ObfuscationLabPage } from './pages/ObfuscationLabPage';
import { OverviewPage } from './pages/OverviewPage';
import { ReportsPage } from './pages/ReportsPage';
import { labApi } from './services/api';
import type {
  AnalyticsResponse,
  AuthUser,
  NavSection,
  PredefinedSample,
  TestSignature,
} from './types/lab';

const PAGE_META: Record<NavSection, { title: string; subtitle: string }> = {
  overview: {
    title: 'Research Overview',
    subtitle: 'Encoding · Obfuscation · Detection Analysis',
  },
  input: {
    title: 'Payload Input Workspace',
    subtitle: 'Text-only validation, .txt upload, and predefined harmless samples',
  },
  encoding: {
    title: 'Encoding Laboratory',
    subtitle: 'Base64, keyed XOR hexadecimal, and ROT13 reversible engines',
  },
  obfuscation: {
    title: 'String Obfuscation Laboratory',
    subtitle: 'Display-only non-executable text representations with verified reversal',
  },
  detection: {
    title: 'Detection Simulation Laboratory',
    subtitle: 'Path 1 static inspection vs. Path 2 normalization & decoding-assisted recovery',
  },
  compare: {
    title: 'Comparative Analysis Workspace',
    subtitle: 'Side-by-side metrics, SHA-256 verification, and pipeline trace',
  },
  analytics: {
    title: 'Analytics & Insights',
    subtitle: 'Interactive charts computed strictly from SQLite experiment records',
  },
  reports: {
    title: 'Reports & Exports',
    subtitle: 'Searchable SQLite history, CSV export, and ReportLab PDF generation',
  },
};

const DEFAULT_SAMPLE =
  'LAB_TEST_MARKER: Authorized academic telemetry verification string [SESSION-001].';

export function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [section, setSection] = useState<NavSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [backendOnline, setBackendOnline] = useState(false);
  const [samples, setSamples] = useState<PredefinedSample[]>([]);
  const [signatures, setSignatures] = useState<TestSignature[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);

  const [sampleText, setSampleText] = useState(DEFAULT_SAMPLE);
  const [sampleName, setSampleName] = useState('Standard Lab Marker');
  const [lastTransformed, setLastTransformed] = useState('');
  const [lastTechnique, setLastTechnique] = useState('');
  const [lastXorKey, setLastXorKey] = useState<string | undefined>(undefined);
  const [lastMs, setLastMs] = useState<number | undefined>(undefined);
  const [lastVerified, setLastVerified] = useState<boolean | undefined>(undefined);

  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [resetWorkspaceOpen, setResetWorkspaceOpen] = useState(false);

  const notify = useCallback((type: ToastType, title: string, message?: string) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const refreshAnalytics = useCallback(async () => {
    setLoadingAnalytics(true);
    try {
      const data = await labApi.getAnalytics();
      setAnalytics(data);
      setBackendOnline(true);
    } catch {
      setBackendOnline(false);
    } finally {
      setLoadingAnalytics(false);
    }
  }, []);

  const loadLabWorkspace = useCallback(async () => {
    try {
      const [sRes, sigRes] = await Promise.all([labApi.getSamples(), labApi.getSignatures()]);
      setSamples(sRes.samples);
      setSignatures(sigRes.signatures);
    } catch {
      // handled by analytics refresh / auth state
    }
    await refreshAnalytics();
  }, [refreshAnalytics]);

  useEffect(() => {
    const init = async () => {
      try {
        await labApi.health();
        setBackendOnline(true);
        const authRes = await labApi.me();
        if (authRes.authenticated && authRes.user) {
          setUser(authRes.user);
          await loadLabWorkspace();
        }
      } catch {
        setBackendOnline(false);
      } finally {
        setAuthChecked(true);
      }
    };
    init();
  }, [loadLabWorkspace]);

  useEffect(() => {
    document.title = user
      ? `${PAGE_META[section].title} | CUSTOM PAYLOAD ENCODER`
      : 'Sign In | CUSTOM PAYLOAD ENCODER';
  }, [section, user]);

  const handleAuthenticated = async (authedUser: AuthUser) => {
    setUser(authedUser);
    setBackendOnline(true);
    await loadLabWorkspace();
    notify('success', 'Signed In', `Welcome, ${authedUser.full_name}.`);
  };

  const handleLogout = async () => {
    try {
      await labApi.logout();
    } catch {
      // clear client session even if network call fails
    }
    setUser(null);
    setAnalytics(null);
    setSection('overview');
  };

  const handleRunQuickBaseline = async () => {
    try {
      const encoded = await labApi.base64(sampleText || DEFAULT_SAMPLE, 'encode');
      await labApi.saveExperiment({
        sample_name: sampleName || 'Standard Lab Marker',
        original_text: sampleText || DEFAULT_SAMPLE,
        technique: 'Base64',
        category: 'encoding',
        transformed_text: encoded.output_text,
        reversed_text: encoded.reversed_preview,
        reversibility_verified: encoded.reversibility_verified,
        processing_ms: encoded.processing_ms,
        metadata: encoded.metadata,
      });
      setLastTransformed(encoded.output_text);
      setLastTechnique('Base64');
      setLastMs(encoded.processing_ms);
      setLastVerified(encoded.reversibility_verified);
      await refreshAnalytics();
      notify(
        'success',
        'Guided Baseline Complete',
        'Saved Base64 experiment and updated SQLite analytics.',
      );
    } catch (err) {
      notify('error', 'Baseline Demo Failed', err instanceof Error ? err.message : 'Backend offline');
    }
  };

  const handleResetWorkspace = () => {
    setSampleText(DEFAULT_SAMPLE);
    setSampleName('Standard Lab Marker');
    setLastTransformed('');
    setLastTechnique('');
    setLastXorKey(undefined);
    setLastMs(undefined);
    setLastVerified(undefined);
    setResetWorkspaceOpen(false);
    notify('info', 'Workspace Reset', 'Active editor & transform buffers restored to default.');
  };

  const meta = PAGE_META[section];

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080D18] text-[#EAF2FF]">
        <div className="glass-panel rounded-2xl px-6 py-4 font-mono text-xs text-[#00C8FF]">
          Initializing laboratory session...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LoginPage backendOnline={backendOnline} onAuthenticated={handleAuthenticated} />
        <ToastCenter toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  return (
    <div className="relative min-h-screen bg-[#080D18] text-[#EAF2FF]">
      <div className="cyber-grid-bg pointer-events-none fixed inset-0 z-0" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed -left-24 top-0 z-0 h-96 w-96 rounded-full bg-[#3978FF]/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed bottom-0 right-0 z-0 h-96 w-96 rounded-full bg-[#00C8FF]/8 blur-3xl"
      />

      <a
        href="#main-workspace"
        className="skip-link visually-hidden fixed left-3 top-3 z-50 rounded-lg bg-[#00C8FF] px-3 py-2 text-xs font-semibold text-[#080D18]"
      >
        Skip to main content
      </a>

      <div className="relative z-10 flex min-h-screen">
        <Sidebar
          activeSection={section}
          onSelect={setSection}
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
          mobileOpen={mobileMenuOpen}
          onCloseMobile={() => setMobileMenuOpen(false)}
          backendOnline={backendOnline}
          experimentCount={analytics?.summary.total_transformations ?? 0}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 border-b border-white/10 bg-[#080D18]/80 px-4 py-3.5 backdrop-blur-xl md:px-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation menu"
                  className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-xl border border-white/15 bg-white/5 text-[#EAF2FF] lg:hidden"
                >
                  <Menu className="h-4 w-4" aria-hidden="true" />
                </button>
                <div>
                  <h1 className="font-display text-lg font-bold tracking-tight text-[#EAF2FF] md:text-xl">
                    {meta.title}
                  </h1>
                  <p className="text-xs text-[#8293AA]">{meta.subtitle}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-[#101827] px-3 py-1.5 font-mono text-[11px] text-[#8293AA] sm:flex">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#18C98B]" aria-hidden="true" />
                  <span>{user.full_name} · {sampleName}</span>
                </div>

                <button
                  type="button"
                  onClick={() => setResetWorkspaceOpen(true)}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#EAF2FF] transition hover:border-[#00C8FF]/45 hover:text-[#00C8FF]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Reset Workspace
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#FF5263]/35 bg-[#FF5263]/10 px-3 py-1.5 text-xs font-medium text-[#FF5263] transition hover:bg-[#FF5263]/20"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            </div>
          </header>

          <main id="main-workspace" tabIndex={-1} className="flex-1 px-4 py-6 md:px-7">
            <AnimatePresence mode="wait">
              <motion.div
                key={section}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -4 }}
                transition={{ duration: 0.16 }}
              >
                {section === 'overview' && (
                  <OverviewPage
                    analytics={analytics}
                    loading={loadingAnalytics}
                    onNavigate={setSection}
                    onRunQuickBaseline={handleRunQuickBaseline}
                  />
                )}

                {section === 'input' && (
                  <InputWorkspacePage
                    sampleText={sampleText}
                    sampleName={sampleName}
                    predefinedSamples={samples}
                    onChangeSample={(text, name) => {
                      setSampleText(text);
                      if (name !== undefined) setSampleName(name);
                    }}
                    onNotify={notify}
                    onNavigate={setSection}
                  />
                )}

                {section === 'encoding' && (
                  <EncodingLabPage
                    sampleText={sampleText}
                    sampleName={sampleName}
                    onResultReady={(res) => {
                      setLastTransformed(res.transformedText);
                      setLastTechnique(res.technique);
                      setLastXorKey(res.xorKey);
                      setLastMs(res.processingMs);
                      setLastVerified(res.reversibilityVerified);
                    }}
                    onExperimentSaved={refreshAnalytics}
                    onNavigate={setSection}
                    onNotify={notify}
                  />
                )}

                {section === 'obfuscation' && (
                  <ObfuscationLabPage
                    sampleText={sampleText}
                    sampleName={sampleName}
                    onResultReady={(res) => {
                      setLastTransformed(res.transformedText);
                      setLastTechnique(res.technique);
                      setLastXorKey(undefined);
                      setLastMs(res.processingMs);
                      setLastVerified(res.reversibilityVerified);
                    }}
                    onExperimentSaved={refreshAnalytics}
                    onNavigate={setSection}
                    onNotify={notify}
                  />
                )}

                {section === 'detection' && (
                  <DetectionLabPage
                    sampleText={sampleText}
                    lastTransformedText={lastTransformed}
                    lastTechnique={lastTechnique}
                    lastXorKey={lastXorKey}
                    signatures={signatures}
                    onNotify={notify}
                  />
                )}

                {section === 'compare' && (
                  <ComparativePage
                    originalText={sampleText}
                    transformedText={lastTransformed}
                    technique={lastTechnique}
                    sampleName={sampleName}
                    xorKey={lastXorKey}
                    processingMs={lastMs}
                    reversibilityVerified={lastVerified}
                    onExperimentSaved={refreshAnalytics}
                    onNotify={notify}
                  />
                )}

                {section === 'analytics' && (
                  <AnalyticsPage analytics={analytics} onRefresh={refreshAnalytics} />
                )}

                {section === 'reports' && (
                  <ReportsPage onExperimentsChanged={refreshAnalytics} onNotify={notify} />
                )}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      </div>

      <ConfirmDialog
        open={resetWorkspaceOpen}
        title="Reset Active Workspace?"
        description="This restores the active editor sample to the default marker and clears current session transform buffers. Stored SQLite history is preserved."
        confirmLabel="Reset Workspace"
        cancelLabel="Cancel"
        destructive={false}
        onConfirm={handleResetWorkspace}
        onCancel={() => setResetWorkspaceOpen(false)}
      />

      <ToastCenter
        toasts={toasts}
        onDismiss={dismissToast}
        suppressAnnouncements={resetWorkspaceOpen}
      />
    </div>
  );
}

export default App;
