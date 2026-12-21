import type { SakinorvaResult } from './api.types';

export type RouteId = 'home' | 'quiz' | 'result' | 'inner_world' | 'comparison';

export interface RouteState {
  flow: RouteId;
  comparisonRequestId: number | null;
}

export interface QuestionItem {
  key: string;
  text: string;
}

export interface CachedReport {
  report_text: string | null;
  sakinorva_result: SakinorvaResult | null;
}

export type AppErrorKind =
  | 'network'
  | 'timeout'
  | 'auth_expired'
  | 'not_found'
  | 'already_submitted'
  | 'rate_limited'
  | 'invalid_params'
  | 'server_error';
