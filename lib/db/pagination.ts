export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/**
 * Clamps pagination inputs to safe bounds and computes the database skip offset.
 */
export function clampPagination(page?: number, limit?: number): PaginationParams {
  const safePage = Number.isFinite(page) && (page as number) >= 1
    ? Math.floor(page as number)
    : DEFAULT_PAGE;

  const safeLimit = Number.isFinite(limit) && (limit as number) >= 1
    ? Math.min(Math.floor(limit as number), MAX_LIMIT)
    : DEFAULT_LIMIT;

  return {
    page: safePage,
    limit: safeLimit,
    skip: (safePage - 1) * safeLimit,
  };
}
