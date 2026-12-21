import type {
  ReceiveDataRequest,
  ReceiveDataResponse,
  ReceiveResultRequest,
  ReceiveResultResponse,
} from '../types/api.types';
import { apiPost, type ApiRequestOptions } from './client';

export function submitAssessment(
  payload: ReceiveDataRequest,
  options?: ApiRequestOptions,
): Promise<ReceiveDataResponse> {
  return apiPost<ReceiveDataResponse>('/assessment/receive-data', payload, options);
}

export function fetchBasicResult(
  payload: ReceiveResultRequest,
  options?: ApiRequestOptions,
): Promise<ReceiveResultResponse> {
  return apiPost<ReceiveResultResponse>('/assessment/receive-result', payload, options);
}
