import { useRef, useState, type KeyboardEvent } from 'react';
import { Eraser, ShieldCheck, Upload } from 'lucide-react';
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
        onNotify('success', 'Input valid', res.message);
      } else {
        onNotify('warning', 'Validation warning', res.message);
      }
    } catch (err) {
      onNotify('error', 'Validation failed', err instanceof Error ? err.message : 'Unknown error');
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
        message: `Loaded '${res.filename}' (${res.byte_count} bytes).`,
        char_count: res.char_count,
        byte_count: res.byte_count,
        line_count: res.line_count,
        sha256: res.sha256,
      });
      onNotify('success', 'File loaded', `${res.filename} passed text check.`);
    } catch (err) {
      onNotify('error', 'Upload rejected', err instanceof Error ? err.message : 'Invalid file');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleValidate();
    }
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <section className="workbench-panel lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#30363D] px-4 py-2.5">
            <div>
              <h1 className="text-[15px] font-semibold text-[#E6EDF3]">Payload Input</h1>
              <p className="text-[12px] text-[#8B949E]">
                Accepts UTF-8 plain text (.txt up to 100 KB) only. Binary files are rejected.
              </p>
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
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[12px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
              >
                <Upload className="h-3.5 w-3.5 text-[#8B949E]" aria-hidden="true" />
                <span>Upload .txt</span>
              </button>
              <button
                type="button"
                onClick={handleValidate}
                disabled={validating}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-[#2F81F7] px-3 text-[12px] font-medium text-white hover:bg-[#388BFD] disabled:opacity-60"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{validating ? 'Checking...' : 'Validate'}</span>
                <kbd className="ml-1 rounded bg-black/25 px-1 font-mono text-[10px]">Ctrl+Enter</kbd>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (sampleText.trim()) setConfirmClearOpen(true);
                }}
                className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#30363D] bg-[#21262D] px-3 text-[12px] font-medium text-[#E6EDF3] hover:bg-[#30363D]/70"
              >
                <Eraser className="h-3.5 w-3.5 text-[#8B949E]" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>
          </div>

          <div className="space-y-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <label htmlFor="payload-sample-name" className="text-[12px] text-[#8B949E]">
                  Label:
                </label>
                <input
                  id="payload-sample-name"
                  type="text"
                  value={sampleName}
                  onChange={(e) => onChangeSample(sampleText, e.target.value)}
                  className="h-8 rounded-[6px] border border-[#30363D] bg-[#010409] px-2.5 text-[13px] text-[#E6EDF3]"
                />
              </div>
              <span className="font-mono text-[11px] text-[#8B949E]">
                {charCount} chars · {byteCount} B · {lineCount} lines
              </span>
            </div>

            <textarea
              id="payload-editor"
              aria-label="Plain-text sample editor"
              rows={8}
              value={sampleText}
              onKeyDown={handleKeyDown}
              onChange={(e) => {
                onChangeSample(e.target.value, sampleName);
                setValidation(null);
              }}
              placeholder="Enter a harmless test string (for example: LAB_TEST_MARKER)..."
              className="w-full rounded-[6px] border border-[#30363D] bg-[#010409] p-3 font-mono text-[13px] leading-relaxed text-[#E6EDF3] placeholder-[#8B949E]/60"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px]">
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('encoding')}
                  className="text-[#2F81F7] hover:underline"
                >
                  Open in Encoding Lab →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('obfuscation')}
                  className="text-[#2F81F7] hover:underline"
                >
                  Open in Obfuscation Lab →
                </button>
              </div>
            </div>

            {validation && (
              <div className="rounded-[6px] border border-[#30363D] bg-[#010409] px-3 py-2 font-mono text-[12px]">
                <p className={validation.valid ? 'text-[#3FB950]' : 'text-[#F85149]'}>
                  {validation.message}
                </p>
                <p className="mt-0.5 truncate text-[#8B949E]">SHA-256: {validation.sha256}</p>
              </div>
            )}
          </div>
        </section>

        <section className="workbench-panel p-4">
          <h2 className="text-[14px] font-semibold text-[#E6EDF3]">Harmless Test Samples</h2>
          <p className="mt-0.5 text-[12px] text-[#8B949E]">
            Click a sample to load it into the editor.
          </p>

          <ul className="mt-3 space-y-2">
            {predefinedSamples.map((s) => {
              const selected = sampleText === s.content;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onChangeSample(s.content, s.name);
                      setValidation(null);
                      onNotify('info', 'Sample loaded', s.name);
                    }}
                    className={`w-full rounded-[6px] border p-2.5 text-left ${
                      selected
                        ? 'border-[#2F81F7] bg-[#21262D]'
                        : 'border-[#30363D] bg-[#0D1117] hover:bg-[#1C2128]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[13px] font-medium text-[#E6EDF3]">{s.name}</span>
                      <span className="font-mono text-[11px] text-[#8B949E]">{s.category}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#8B949E]">{s.description}</p>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <CodePanel
        title="Input Preview"
        code={sampleText}
        downloadName="original_sample.txt"
        onCopySuccess={() => onNotify('success', 'Copied', 'Input copied to clipboard.')}
      />

      <ConfirmDialog
        open={confirmClearOpen}
        title="Clear Input?"
        description="This clears the sample editor text. Saved experiments are not affected."
        confirmLabel="Clear"
        cancelLabel="Cancel"
        onConfirm={() => {
          onChangeSample('', 'Custom Sample');
          setValidation(null);
          setConfirmClearOpen(false);
          onNotify('info', 'Cleared', 'Input editor cleared.');
        }}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
