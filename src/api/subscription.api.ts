import type { ReceiveSubAnalysisRequest, ReceiveSubAnalysisResponse } from '../types/api.types';
import { apiPost, type ApiRequestOptions } from './client';

export function fetchInnerWorldAnalysis(
  payload: ReceiveSubAnalysisRequest,
  options?: ApiRequestOptions,
): Promise<ReceiveSubAnalysisResponse> {
  return apiPost<ReceiveSubAnalysisResponse>(
    '/subscription/receive-sub-analysis',
    payload,
    options,
  );
}
