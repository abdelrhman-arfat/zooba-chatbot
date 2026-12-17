import type { ApiEnvelope } from "./api.hook";

export interface PaginationMeta {
  total_items: number;
  count_items: number;
  per_page: number;
  total_pages: number;
  current_page: number;
  next_page_url: string | null;
  /** Note: backend envelope uses 'perv_page_url' */
  perv_page_url: string | null;
}

export interface PaginatedData<T> {
  items: T[];
  pagination: PaginationMeta;
}

export type PaginatedResponse<T> = ApiEnvelope<PaginatedData<T>>;

export interface PaginationParams {
  page?: number;
  per_page?: number;
  search?: string;
}
