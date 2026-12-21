import type { ReceiveComparisonRequest, ReceiveComparisonResponse } from '../types/api.types';
import { apiPost, type ApiRequestOptions } from './client';

export function fetchComparisonResult(
  payload: ReceiveComparisonRequest,
  options?: ApiRequestOptions,
): Promise<ReceiveComparisonResponse> {
  return apiPost<ReceiveComparisonResponse>(
    '/comparison/receive-comparison-result',
    payload,
    options,
  );
}
