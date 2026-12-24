import { useCallback, useEffect, useState } from 'react';
import { LogOut, RotateCcw, Terminal } from 'lucide-react';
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

const DEFAULT_SAMPLE =
  'LAB_TEST_MARKER: Controlled test string for encoding lab [SESSION-001].';

export function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [section, setSection] = useState<NavSection>('encoding');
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
      // handled via auth/analytics state
    }
    await refreshAnalytics();
  }, [refreshAnalytics]);

  useEffect(() => {
    document.title = 'Custom Payload Encoder — Unified Mentor Lab Project';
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

  const handleAuthenticated = async (authedUser: AuthUser) => {
    setUser(authedUser);
    setBackendOnline(true);
    await loadLabWorkspace();
    notify('success', 'Signed in', `Signed in as ${authedUser.full_name}.`);
  };

  const handleLogout = async () => {
    try {
      await labApi.logout();
    } catch {
      // ignore network error on logout
    }
    setUser(null);
    setAnalytics(null);
    setSection('encoding');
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
      notify('success', 'Baseline saved', 'Base64 run stored in saved experiments.');
    } catch (err) {
      notify('error', 'Run failed', err instanceof Error ? err.message : 'Backend unavailable');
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
    notify('info', 'Workspace reset', 'Restored default test string and cleared outputs.');
  };

  if (!authChecked) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0D1117] text-[#E6EDF3]">
        <div className="workbench-panel px-4 py-3 font-mono text-[12px] text-[#8B949E]">
          Loading workspace...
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
    <div className="flex min-h-screen flex-col bg-[#0D1117] text-[#E6EDF3]">
      <a
        href="#main-workspace"
        className="skip-link visually-hidden fixed left-3 top-2 z-50 rounded-[6px] bg-[#2F81F7] px-3 py-1.5 text-[12px] font-medium text-white"
      >
        Skip to workspace
      </a>

      <header className="flex h-12 shrink-0 items-center justify-between border-b border-[#30363D] bg-[#161B22] px-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-[6px] border border-[#30363D] bg-[#0D1117] text-[#2F81F7]">
            <Terminal className="h-4 w-4" aria-hidden="true" />
          </div>
          <span className="text-[15px] font-semibold tracking-tight text-[#E6EDF3]">
            Custom Payload Encoder
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden text-[12px] text-[#8B949E] md:inline">
            Unified Mentor Lab Project
          </span>
          <span className="hidden font-mono text-[12px] text-[#8B949E] sm:inline">
            {user.full_name}
          </span>
          <button
            type="button"
            onClick={() => setResetWorkspaceOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-2.5 text-[12px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#8B949E]" aria-hidden="true" />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-2.5 text-[12px] font-medium text-[#F85149] hover:bg-[#30363D]/70"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <Sidebar
          activeSection={section}
          onSelect={setSection}
          backendOnline={backendOnline}
          experimentCount={analytics?.summary.total_transformations ?? 0}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <main id="main-workspace" tabIndex={-1} className="flex-1 p-4 md:p-5">
            {section === 'encoding' && (
              <EncodingLabPage
                sampleText={sampleText}
                sampleName={sampleName}
                predefinedSamples={samples}
                onChangeSample={(text, name) => {
                  setSampleText(text);
                  if (name !== undefined) setSampleName(name);
                }}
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
                onChangeSample={(text, name) => {
                  setSampleText(text);
                  if (name !== undefined) setSampleName(name);
                }}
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

            {section === 'reports' && (
              <ReportsPage onExperimentsChanged={refreshAnalytics} onNotify={notify} />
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

            {section === 'analytics' && (
              <AnalyticsPage analytics={analytics} onRefresh={refreshAnalytics} />
            )}

            {section === 'overview' && (
              <OverviewPage
                analytics={analytics}
                loading={loadingAnalytics}
                onNavigate={setSection}
                onRunQuickBaseline={handleRunQuickBaseline}
              />
            )}
          </main>

          <footer className="border-t border-[#30363D] bg-[#161B22] px-4 py-2.5 text-[12px] text-[#8B949E]">
            <p className="text-[#E6EDF3]">
              Custom Payload Encoder · Unified Mentor cybersecurity internship project by Vivek Kumar, BCA (Cybersecurity), Noida International University.
            </p>
            <p className="mt-0.5">
              Educational lab tool. Works only on harmless test strings with a simulated signature detector. No real malware, shellcode or antivirus testing.
            </p>
          </footer>
        </div>
      </div>

      <ConfirmDialog
        open={resetWorkspaceOpen}
        title="Reset Workspace?"
        description="This resets the input editor to the default test string and clears your current output. Saved experiments are kept."
        confirmLabel="Reset"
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
