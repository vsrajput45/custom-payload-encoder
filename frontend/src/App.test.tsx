import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';

const mockAnalytics = {
  summary: {
    total_samples: 1,
    total_transformations: 1,
    detected_samples: 0,
    undetected_samples: 1,
    partial_samples: 0,
    unable_samples: 0,
    reversibility_success_rate: 100,
    path1_detection_rate: 0,
    path2_detection_rate: 100,
    avg_processing_ms: 0.42,
  },
  by_technique: [
    {
      technique: 'Base64',
      total: 1,
      detected: 0,
      not_detected: 1,
      partially_matched: 0,
      unable: 0,
      path2_detected: 1,
      avg_ms: 0.42,
      reversibility_pct: 100,
    },
  ],
  detection_method_comparison: [
    { method: 'Path 1: Direct Matching', detected: 0, partial: 0, not_detected: 1, unable: 0 },
    { method: 'Path 2: Decoding-Assisted', detected: 1, partial: 0, not_detected: 0, unable: 0 },
  ],
  transformation_frequency: [{ technique: 'Base64', count: 1, share_pct: 100 }],
  length_comparison: [
    {
      experiment_code: 'EXP-20261223-TEST01',
      technique: 'Base64',
      original_length: 15,
      transformed_length: 20,
      original_bytes: 15,
      transformed_bytes: 20,
      processing_ms: 0.42,
    },
  ],
  reversibility_breakdown: [
    { status: 'Verified Reversible', count: 1 },
    { status: 'Not Verified', count: 0 },
  ],
  recent_experiments: [],
  activity_log: [],
};

describe('Custom Payload Encoder UI & Auth', () => {
  beforeEach(() => {
    let signedIn = false;
    vi.stubGlobal(
      'ResizeObserver',
      class ResizeObserver {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url.endsWith('/api/health')) {
          return new Response(JSON.stringify({ status: 'online', app: 'Custom Payload Encoder', version: '1.0.0' }));
        }
        if (url.endsWith('/api/auth/me')) {
          return new Response(
            JSON.stringify(
              signedIn
                ? {
                    authenticated: true,
                    user: { id: 1, full_name: 'Lab Researcher', email: 'researcher@lab.local', role: 'Student' },
                  }
                : { authenticated: false, user: null },
            ),
          );
        }
        if (url.endsWith('/api/auth/login')) {
          signedIn = true;
          return new Response(
            JSON.stringify({
              authenticated: true,
              user: { id: 1, full_name: 'Lab Researcher', email: 'researcher@lab.local', role: 'Student' },
            }),
          );
        }
        if (url.endsWith('/api/auth/logout')) {
          signedIn = false;
          return new Response(JSON.stringify({ authenticated: false, user: null }));
        }
        if (url.endsWith('/api/samples')) {
          return new Response(
            JSON.stringify({
              samples: [
                {
                  id: 'lab_marker_basic',
                  name: 'Standard Lab Marker',
                  category: 'Signature Baseline',
                  description: 'Harmless test sample',
                  content: 'LAB_TEST_MARKER: Test',
                },
              ],
            }),
          );
        }
        if (url.endsWith('/api/signatures')) {
          return new Response(
            JSON.stringify({
              signatures: [
                {
                  id: 'SIG-001',
                  name: 'LAB_TEST_MARKER',
                  pattern: 'LAB_TEST_MARKER',
                  severity: 'MEDIUM',
                  category: 'Lab Baseline',
                  description: 'Primary test marker',
                },
              ],
            }),
          );
        }
        if (url.endsWith('/api/analytics')) {
          return new Response(JSON.stringify(mockAnalytics));
        }
        if (url.endsWith('/api/encode/base64')) {
          return new Response(
            JSON.stringify({
              technique: 'Base64',
              operation: 'encode',
              original_input: 'LAB_TEST_MARKER: Test',
              output_text: 'TEFCX1RFU1RfTUFSS0VSOiBUZXN0',
              reversed_preview: 'LAB_TEST_MARKER: Test',
              reversibility_verified: true,
              input_length: 21,
              output_length: 28,
              input_bytes: 21,
              output_bytes: 28,
              processing_ms: 0.25,
              metadata: {},
            }),
          );
        }
        return new Response(JSON.stringify({ total: 0, items: [] }));
      }),
    );
  });

  it('signs in, opens Encoding Lab directly, encodes Base64, switches to Detection Simulator, and signs out', async () => {
    render(<App />);
    expect(await screen.findByText('Sign in to your lab workspace')).toBeInTheDocument();

    const fillBtn = await screen.findByRole('button', { name: 'Fill' });
    fireEvent.click(fillBtn);

    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }));

    expect(await screen.findByRole('heading', { name: 'Encoding Lab' })).toBeInTheDocument();
    expect(await screen.findByText('READY')).toBeInTheDocument();

    const encodeBtn = await screen.findByRole('button', { name: /^Encode/i });
    fireEvent.click(encodeBtn);
    await waitFor(() => {
      expect(screen.getByText('TEFCX1RFU1RfTUFSS0VSOiBUZXN0')).toBeInTheDocument();
    });

    const detectionNavBtns = screen.getAllByRole('button', { name: /Detection Simulator/i });
    fireEvent.click(detectionNavBtns[0]);
    expect(await screen.findByRole('heading', { name: 'Detection Simulator' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sign Out/i }));
    expect(await screen.findByText('Sign in to your lab workspace')).toBeInTheDocument();
  });
});
