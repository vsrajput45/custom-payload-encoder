import { useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eraser,
  FileText,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { CodePanel } from '../components/CodePanel';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { labApi } from '../services/api';
import type { NavSection, PredefinedSample, SampleValidateResponse } from '../types/lab';

interface InputWorkspacePageProps {
  sampleText: string;
  sampleName: string;
  predefinedSamples: PredefinedSample[];
  onChangeSample: (text: string, name?: string) => void;
  onNotify: (type: 'success' | 'error' | 'warning' | 'info', title: string, message?: string) => void;
  onNavigate: (section: NavSection) => void;
}

export function InputWorkspacePage({
  sampleText,
  sampleName,
  predefinedSamples,
  onChangeSample,
  onNotify,
  onNavigate,
}: InputWorkspacePageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [validation, setValidation] = useState<SampleValidateResponse | null>(null);
  const [validating, setValidating] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const charCount = sampleText.length;
  const byteCount = new TextEncoder().encode(sampleText).length;
  const lineCount = sampleText ? sampleText.split('\n').length : 0;

  const handleValidate = async () => {
    setValidating(true);
    try {
      const res = await labApi.validateSample(sampleText);
      setValidation(res);
      if (res.valid) {
        onNotify('success', 'Sample Validated', res.message);
      } else {
        onNotify('warning', 'Validation Warning', res.message);
      }
    } catch (err) {
      onNotify('error', 'Validation Failed', err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setValidating(false);
    }
  };

  const handleFileUpload = async (file: File | undefined) => {
    if (!file) return;
    try {
      const res = await labApi.uploadSampleFile(file);
      onChangeSample(res.content, res.filename);
      setValidation({
        valid: true,
        message: `Uploaded '${res.filename}' (${res.byte_count} bytes) passed text-only safety check.`,
        char_count: res.char_count,
        byte_count: res.byte_count,
        line_count: res.line_count,
        sha256: res.sha256,
      });
      onNotify('success', 'Text Sample Loaded', `Loaded ${res.filename} safely.`);
    } catch (err) {
      onNotify('error', 'Upload Rejected', err instanceof Error ? err.message : 'Invalid file');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start gap-3 rounded-2xl border border-[#FFB547]/35 bg-[#FFB547]/10 p-4">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#FFB547]" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-[#EAF2FF]">
            Harmless Plain-Text Academic Samples Only
          </p>
          <p className="mt-0.5 text-xs leading-relaxed text-[#EAF2FF]/80">
            This workspace strictly accepts UTF-8 plain text (`.txt` up to 100 KB). Binary headers,
            executables, shellcode dumps, and operational malware are automatically rejected.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="glass-panel rounded-2xl p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <label htmlFor="payload-sample-name" className="block text-xs font-medium text-[#8293AA]">
                Active Sample Label
              </label>
              <input
                id="payload-sample-name"
                type="text"
                value={sampleName}
                onChange={(e) => onChangeSample(sampleText, e.target.value)}
                className="mt-1 rounded-lg border border-white/15 bg-[#080D18] px-3 py-1.5 text-sm font-medium text-[#EAF2FF] focus:border-[#00C8FF] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,text/plain"
                className="sr-only"
                id="upload-txt-input"
                onChange={(e) => handleFileUpload(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-[#EAF2FF] transition hover:border-[#00C8FF]/45 hover:text-[#00C8FF]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                Upload .TXT
              </button>

              <button
                type="button"
                onClick={handleValidate}
                disabled={validating}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#18C98B]/40 bg-[#18C98B]/15 px-3 py-1.5 text-xs font-semibold text-[#18C98B] transition hover:bg-[#18C98B]/25 disabled:opacity-60"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                {validating ? 'Validating...' : 'Validate Input'}
              </button>

              <button
                type="button"
                onClick={() => {
                  if (sampleText.trim()) setConfirmClearOpen(true);
                }}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-[#FF5263]/35 bg-[#FF5263]/10 px-3 py-1.5 text-xs font-medium text-[#FF5263] transition hover:bg-[#FF5263]/20"
              >
                <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                Clear Input
              </button>
            </div>
          </div>

          <div className="mt-4">
            <label htmlFor="payload-editor" className="mb-1.5 block text-xs font-medium text-[#8293AA]">
              Plain-Text Research Sample Editor
            </label>
            <textarea
              id="payload-editor"
              rows={9}
              value={sampleText}
              onChange={(e) => {
                onChangeSample(e.target.value, sampleName);
                setValidation(null);
              }}
              placeholder="Enter harmless plain-text sample (e.g., LAB_TEST_MARKER: Controlled verification string)..."
              className="w-full rounded-xl border border-white/15 bg-[#080D18]/95 p-4 font-mono text-sm leading-relaxed text-[#EAF2FF] placeholder-[#8293AA]/50 focus:border-[#00C8FF] focus:outline-none"
            />
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#101827]/70 px-4 py-2.5 font-mono text-xs">
            <div className="flex flex-wrap gap-5">
              <span>
                Characters: <strong className="text-[#00C8FF]">{charCount.toLocaleString()}</strong>
              </span>
              <span>
                UTF-8 Bytes: <strong className="text-[#3978FF]">{byteCount.toLocaleString()}</strong>
              </span>
              <span>
                Lines: <strong className="text-[#8B5CF6]">{lineCount}</strong>
              </span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => onNavigate('encoding')}
                className="text-[#00C8FF] hover:underline"
              >
                Send to Encoding →
              </button>
              <button
                type="button"
                onClick={() => onNavigate('obfuscation')}
                className="text-[#8B5CF6] hover:underline"
              >
                Send to Obfuscation →
              </button>
            </div>
          </div>

          {validation && (
            <div
              className={`mt-3 flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
                validation.valid
                  ? 'border-[#18C98B]/40 bg-[#18C98B]/10 text-[#18C98B]'
                  : 'border-[#FF5263]/40 bg-[#FF5263]/10 text-[#FF5263]'
              }`}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{validation.message}</p>
                <p className="mt-0.5 truncate font-mono text-[11px] text-[#EAF2FF]/75">
                  SHA-256: {validation.sha256}
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-5">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#00C8FF]" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-[#EAF2FF]">
              Predefined Harmless Samples
            </h2>
          </div>
          <p className="mt-1 text-xs text-[#8293AA]">
            Select an academic test sample to load it into the laboratory workspace.
          </p>

          <ul className="mt-4 space-y-2.5">
            {predefinedSamples.map((s) => {
              const selected = sampleText === s.content;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeSample(s.content, s.name);
                      setValidation(null);
                      onNotify('info', 'Sample Loaded', `Active sample: ${s.name}`);
                    }}
                    className={`w-full rounded-xl border p-3 text-left transition ${
                      selected
                        ? 'border-[#00C8FF]/55 bg-[#00C8FF]/10'
                        : 'border-white/10 bg-[#080D18]/60 hover:border-[#3978FF]/40 hover:bg-[#101827]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[#EAF2FF]">{s.name}</span>
                      <span className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-[#00C8FF]">
                        {s.category}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] leading-relaxed text-[#8293AA]">
                      {s.description}
                    </p>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      <CodePanel
        title="Original Content Preview"
        badge="PLAIN-TEXT INPUT"
        code={sampleText}
        downloadName="original_sample.txt"
        showCursor
        onCopySuccess={() => onNotify('success', 'Copied', 'Original sample copied to clipboard.')}
      />

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear Payload Input?"
        description="This will remove the current text from the sample editor. Saved experiments in SQLite will not be affected."
        confirmLabel="Clear Sample"
        cancelLabel="Keep Text"
        onConfirm={() => {
          onChangeSample('', 'Custom Sample');
          setValidation(null);
          setConfirmClearOpen(false);
          onNotify('info', 'Input Cleared', 'Editor is ready for a new harmless sample.');
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
