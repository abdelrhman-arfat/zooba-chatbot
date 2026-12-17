export interface PaginationProps {
  currentPage?: number;
  current_page?: number;
  totalPages?: number;
  latest_page?: number;
  last_page?: number;
  onPageChange?: (page: number) => void;
  onChange?: (page: number) => void;
  totalItems?: number;
  total_items?: number;
  itemsPerPage?: number;
  per_page?: number;
  siblingCount?: number;
  showSummary?: boolean;
  showFirstLast?: boolean;
  className?: string;
}

