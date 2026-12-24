import type {
  AnalyticsResponse,
  AuthStateResponse,
  ComparisonResult,
  DetectionResponse,
  ExperimentRecord,
  ObfuscateResponse,
  ObfuscationTechnique,
  PredefinedSample,
  SampleValidateResponse,
  TestSignature,
  TransformResponse,
} from '../types/lab';

const API_BASE = '/api';

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (typeof errBody?.detail === 'string') {
        detail = errBody.detail;
      }
    } catch {
      // ignore json parse failure
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

export const labApi = {
  health: () => requestJson<{ status: string; app: string; version: string }>('/health'),

  me: () => requestJson<AuthStateResponse>('/auth/me'),

  login: (email: string, password: string) =>
    requestJson<AuthStateResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (full_name: string, email: string, password: string) =>
    requestJson<AuthStateResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ full_name, email, password }),
    }),

  logout: () =>
    requestJson<AuthStateResponse>('/auth/logout', {
      method: 'POST',
    }),

  getSamples: () => requestJson<{ samples: PredefinedSample[] }>('/samples'),

  getSignatures: () => requestJson<{ signatures: TestSignature[] }>('/signatures'),

  validateSample: (text: string) =>
    requestJson<SampleValidateResponse>('/samples/validate', {
      method: 'POST',
      body: JSON.stringify({ text }),
    }),

  uploadSampleFile: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`${API_BASE}/samples/upload`, {
      method: 'POST',
      credentials: 'include',
      body: formData,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.detail || 'File upload validation failed');
    }
    return (await res.json()) as {
      valid: boolean;
      filename: string;
      content: string;
      char_count: number;
      byte_count: number;
      line_count: number;
      sha256: string;
    };
  },

  base64: (text: string, operation: 'encode' | 'decode') =>
    requestJson<TransformResponse>('/encode/base64', {
      method: 'POST',
      body: JSON.stringify({ text, operation }),
    }),

  xor: (text: string, key: string, operation: 'encode' | 'decode') =>
    requestJson<TransformResponse>('/encode/xor', {
      method: 'POST',
      body: JSON.stringify({ text, key, operation }),
    }),

  rot13: (text: string, operation: 'encode' | 'decode') =>
    requestJson<TransformResponse>('/encode/rot13', {
      method: 'POST',
      body: JSON.stringify({ text, operation }),
    }),

  obfuscate: (
    text: string,
    technique: ObfuscationTechnique,
    operation: 'obfuscate' | 'reverse',
    seed?: number,
  ) =>
    requestJson<ObfuscateResponse>('/obfuscate', {
      method: 'POST',
      body: JSON.stringify({ text, technique, operation, seed }),
    }),

  detect: (payload: {
    content: string;
    original_text?: string;
    technique_hint?: string;
    xor_key?: string;
  }) =>
    requestJson<DetectionResponse>('/detect', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  compare: (payload: {
    original_text: string;
    transformed_text: string;
    technique: string;
    xor_key?: string;
    processing_ms?: number;
    reversibility_verified?: boolean;
  }) =>
    requestJson<ComparisonResult>('/compare', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  saveExperiment: (payload: {
    sample_name: string;
    original_text: string;
    technique: string;
    category: 'encoding' | 'obfuscation' | 'detection';
    transformed_text: string;
    reversed_text?: string | null;
    reversibility_verified: boolean;
    processing_ms: number;
    xor_key_used?: boolean;
    metadata?: Record<string, unknown>;
  }) =>
    requestJson<ExperimentRecord>('/experiments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  listExperiments: (params?: {
    search?: string;
    technique?: string;
    status?: string;
    sort_by?: string;
    sort_order?: string;
  }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.technique && params.technique !== 'all') q.set('technique', params.technique);
    if (params?.status && params.status !== 'all') q.set('status', params.status);
    if (params?.sort_by) q.set('sort_by', params.sort_by);
    if (params?.sort_order) q.set('sort_order', params.sort_order);
    const qs = q.toString();
    return requestJson<{ total: number; items: ExperimentRecord[] }>(
      `/experiments${qs ? `?${qs}` : ''}`,
    );
  },

  deleteExperiment: (id: number) =>
    requestJson<{ deleted: boolean; id: number }>(`/experiments/${id}`, {
      method: 'DELETE',
    }),

  clearExperiments: () =>
    requestJson<{ cleared: boolean; deleted_count: number }>('/experiments', {
      method: 'DELETE',
    }),

  getAnalytics: () => requestJson<AnalyticsResponse>('/analytics'),

  getCsvDownloadUrl: (params?: { search?: string; technique?: string; status?: string }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set('search', params.search);
    if (params?.technique && params.technique !== 'all') q.set('technique', params.technique);
    if (params?.status && params.status !== 'all') q.set('status', params.status);
    const qs = q.toString();
    return `${API_BASE}/reports/csv${qs ? `?${qs}` : ''}`;
  },

  getPdfDownloadUrl: (experimentId: number) => `${API_BASE}/reports/pdf/${experimentId}`,
};
