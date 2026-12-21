import type { CreateOrderRequest, CreateOrderResponse } from '../types/api.types';
import { apiPost, type ApiRequestOptions } from './client';

export function createTelegramOrder(
  payload: CreateOrderRequest,
  options?: ApiRequestOptions,
): Promise<CreateOrderResponse> {
  return apiPost<CreateOrderResponse>('/orders/create-telegram-order', payload, options);
}
