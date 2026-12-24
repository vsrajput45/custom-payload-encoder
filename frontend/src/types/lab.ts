export interface AuthUser {
  id: number;
  full_name: string;
  email: string;
  role: string;
}

export interface AuthStateResponse {
  authenticated: boolean;
  user: AuthUser | null;
}

export type NavSection =
  | 'overview'
  | 'input'
  | 'encoding'
  | 'obfuscation'
  | 'detection'
  | 'compare'
  | 'analytics'
  | 'reports';

export type DetectionState =
  | 'DETECTED'
  | 'NOT DETECTED'
  | 'PARTIALLY MATCHED'
  | 'UNABLE TO INSPECT';

export type ObfuscationTechnique =
  | 'char_split'
  | 'random_separator'
  | 'escape_sequence'
  | 'char_substitution';

export interface PredefinedSample {
  id: string;
  name: string;
  category: string;
  description: string;
  content: string;
}

export interface TestSignature {
  id: string;
  name: string;
  pattern: string;
  severity: string;
  category: string;
  description: string;
}

export interface SampleValidateResponse {
  valid: boolean;
  message: string;
  char_count: number;
  byte_count: number;
  line_count: number;
  sha256: string;
}

export interface TransformResponse {
  technique: string;
  operation: string;
  original_input: string;
  output_text: string;
  hex_representation?: string | null;
  reversed_preview?: string | null;
  reversibility_verified: boolean;
  input_length: number;
  output_length: number;
  input_bytes: number;
  output_bytes: number;
  processing_ms: number;
  metadata: Record<string, unknown>;
}

export interface ObfuscateResponse {
  technique: ObfuscationTechnique;
  technique_label: string;
  operation: string;
  original_input: string;
  output_text: string;
  reversed_preview?: string | null;
  reversibility_verified: boolean;
  is_display_only: boolean;
  input_length: number;
  output_length: number;
  input_bytes: number;
  output_bytes: number;
  processing_ms: number;
  metadata: Record<string, unknown>;
}

export interface SignatureMatchDetail {
  signature_id: string;
  signature_name: string;
  category: string;
  severity: string;
  detection_method: string;
  match_result: DetectionState;
  matched_fragment?: string | null;
}

export interface DetectionPathResult {
  path_name: string;
  inspection_status: string;
  overall_state: DetectionState;
  detection_method: string;
  recovered_text?: string | null;
  recovered_via?: string | null;
  matches: SignatureMatchDetail[];
}

export interface DetectionResponse {
  inspected_length: number;
  path1_direct: DetectionPathResult;
  path2_decoding_assisted: DetectionPathResult;
  representation_evasion_observed: boolean;
  analysis_explanation: string;
  disclaimer: string;
  processing_ms: number;
}

export interface ComparisonResult {
  original_length: number;
  transformed_length: number;
  length_delta: number;
  length_ratio: number;
  original_bytes: number;
  transformed_bytes: number;
  byte_delta: number;
  original_sha256: string;
  transformed_sha256: string;
  technique: string;
  path1_detection: DetectionState;
  path2_detection: DetectionState;
  original_detection: DetectionState;
  processing_ms: number;
  reversibility_verified: boolean;
  pipeline_stages: Array<{ stage: string; status: string; detail: string }>;
  detection_detail: DetectionResponse;
}

export interface ExperimentRecord {
  id: number;
  experiment_code: string;
  created_at: string;
  sample_name: string;
  original_text: string;
  technique: string;
  category: 'encoding' | 'obfuscation' | 'detection';
  transformed_text: string;
  reversed_text?: string | null;
  reversibility_verified: boolean;
  original_length: number;
  transformed_length: number;
  original_bytes: number;
  transformed_bytes: number;
  processing_ms: number;
  path1_status: DetectionState;
  path2_status: DetectionState;
  matched_signatures: string[];
  detection_method: string;
  analysis_explanation: string;
  metadata: Record<string, unknown>;
}

export interface AnalyticsResponse {
  summary: {
    total_samples: number;
    total_transformations: number;
    detected_samples: number;
    undetected_samples: number;
    partial_samples: number;
    unable_samples: number;
    reversibility_success_rate: number;
    path1_detection_rate: number;
    path2_detection_rate: number;
    avg_processing_ms: number;
  };
  by_technique: Array<{
    technique: string;
    total: number;
    detected: number;
    not_detected: number;
    partially_matched: number;
    unable: number;
    path2_detected: number;
    avg_ms: number;
    reversibility_pct: number;
  }>;
  detection_method_comparison: Array<{
    method: string;
    detected: number;
    partial: number;
    not_detected: number;
    unable: number;
  }>;
  transformation_frequency: Array<{
    technique: string;
    count: number;
    share_pct: number;
  }>;
  length_comparison: Array<{
    experiment_code: string;
    technique: string;
    original_length: number;
    transformed_length: number;
    original_bytes: number;
    transformed_bytes: number;
    processing_ms: number;
  }>;
  reversibility_breakdown: Array<{
    status: string;
    count: number;
  }>;
  recent_experiments: ExperimentRecord[];
  activity_log: Array<{
    id: number;
    experiment_code: string;
    timestamp: string;
    action: string;
    path1_status: DetectionState;
    path2_status: DetectionState;
    processing_ms: number;
  }>;
}
