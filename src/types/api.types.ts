export interface ReceiveDataRequest {
  init_data: string;
  answers: Record<string, number>;
  timestamp: string;
}

export interface ReceiveDataResponse {
  status: number;
  redis_message_id: string;
}

export type CognitiveFunctionKey = 'Ne' | 'Ni' | 'Se' | 'Si' | 'Te' | 'Ti' | 'Fe' | 'Fi';

export type CognitiveScoreMap = Record<CognitiveFunctionKey, number>;

export interface SakinorvaResult {
  grant_type?: string | null;
  axis_type?: string | null;
  myers_type?: string | null;
  cognitive_functions?: Partial<CognitiveScoreMap>;
  scores?: Partial<CognitiveScoreMap>;
  [key: string]: unknown;
}

export interface ReceiveResultRequest {
  init_data: string;
}

export interface ReceiveResultResponse {
  report_text: string | null;
  sakinorva_result: SakinorvaResult | null;
}

export type InnerWorldSectionType =
  | 'discover'
  | 'recognize'
  | 'scene'
  | 'respond'
  | 'test'
  | 'reflect'
  | 'contextualize'
  | 'translate'
  | 'mirror'
  | 'remember'
  | 'question'
  | 'integrate';

export interface InnerWorldSection {
  id: string;
  type: InnerWorldSectionType | (string & {});
  title: string;
  icon?: string;
  content: string;
}

export interface InnerWorldAnalysis {
  version: number;
  sections: InnerWorldSection[];
}

export interface ReceiveSubAnalysisRequest {
  init_data: string;
}

export interface ReceiveSubAnalysisResponse {
  inner_world_analysis: InnerWorldAnalysis;
}

export interface ReceiveComparisonRequest {
  init_data: string;
  comparison_request_id: number;
}

export interface ReceiveComparisonResponse {
  comparison_result: string;
}

export interface CreateOrderRequest {
  init_data: string;
}

export interface CreateOrderResponse {
  success: boolean;
  message: string;
}

export interface BackendErrorBody {
  detail?: string;
  message?: string;
}
