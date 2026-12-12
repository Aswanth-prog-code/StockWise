import type {
  DashboardSummary,
  HealthResponse,
  Item,
  ItemRequest,
  PurchaseLot,
  PurchaseLotRequest,
  StockIssue,
  StockIssueRequest,
  TransactionRecord,
  ValuationComparison,
  ValuationResult,
} from '../types/inventory';

export class ApiError extends Error {
  public readonly status: number;
  public readonly isNetworkError: boolean;

  constructor(message: string, status = 0, isNetworkError = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

function requireApiBaseUrl(baseUrl: string): string {
  const normalized = baseUrl.trim().replace(/\/+$/, '');
  if (!normalized) {
    throw new ApiError(
      'API base URL is not configured. Set VITE_API_BASE_URL or enter the backend URL in Settings.'
    );
  }
  return normalized;
}

export function normalizeApiBaseUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  const parsed = new URL(trimmed);
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('API URL must use http:// or https://');
  }
  return parsed.toString().replace(/\/+$/, '');
}

async function requestJson<T>(baseUrl: string, path: string, init?: RequestInit): Promise<T> {
  const url = `${requireApiBaseUrl(baseUrl)}${path}`;
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
  } catch {
    throw new ApiError(
      `Unable to reach Java Spring Boot API at ${baseUrl}. Ensure the Spring Boot backend and MySQL server are running.`,
      0,
      true
    );
  }

  if (!response.ok) {
    let errorMessage = `HTTP ${response.status} ${response.statusText}`;
    try {
      const payload = (await response.json()) as { message?: string; error?: string };
      if (payload.message) {
        errorMessage = payload.message;
      } else if (payload.error) {
        errorMessage = payload.error;
      }
    } catch {
      // Ignore JSON parse error on non-JSON error body
    }
    throw new ApiError(errorMessage, response.status, false);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const stockwiseApi = {
  checkHealth(baseUrl: string): Promise<HealthResponse> {
    return requestJson<HealthResponse>(baseUrl, '/health');
  },

  getDashboard(baseUrl: string): Promise<DashboardSummary> {
    return requestJson<DashboardSummary>(baseUrl, '/dashboard');
  },

  listItems(baseUrl: string, search = '', category = 'ALL'): Promise<Item[]> {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (category && category !== 'ALL') params.set('category', category);
    const qs = params.toString();
    return requestJson<Item[]>(baseUrl, `/items${qs ? `?${qs}` : ''}`);
  },

  listCategories(baseUrl: string): Promise<string[]> {
    return requestJson<string[]>(baseUrl, '/items/categories');
  },

  createItem(baseUrl: string, payload: ItemRequest): Promise<Item> {
    return requestJson<Item>(baseUrl, '/items', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateItem(baseUrl: string, itemId: number, payload: ItemRequest): Promise<Item> {
    return requestJson<Item>(baseUrl, `/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteItem(baseUrl: string, itemId: number): Promise<void> {
    return requestJson<void>(baseUrl, `/items/${itemId}`, {
      method: 'DELETE',
    });
  },

  listLots(baseUrl: string, itemId?: number, search = ''): Promise<PurchaseLot[]> {
    const params = new URLSearchParams();
    if (itemId !== undefined) params.set('itemId', String(itemId));
    if (search.trim()) params.set('search', search.trim());
    const qs = params.toString();
    return requestJson<PurchaseLot[]>(baseUrl, `/lots${qs ? `?${qs}` : ''}`);
  },

  createLot(baseUrl: string, payload: PurchaseLotRequest): Promise<PurchaseLot> {
    return requestJson<PurchaseLot>(baseUrl, '/lots', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  listIssues(baseUrl: string, itemId?: number): Promise<StockIssue[]> {
    const qs = itemId !== undefined ? `?itemId=${itemId}` : '';
    return requestJson<StockIssue[]>(baseUrl, `/issues${qs}`);
  },

  createIssue(baseUrl: string, payload: StockIssueRequest): Promise<StockIssue> {
    return requestJson<StockIssue>(baseUrl, '/issues', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  evaluateFifo(
    baseUrl: string,
    itemId: number,
    quantity: number,
    useRemaining = false
  ): Promise<ValuationResult> {
    return requestJson<ValuationResult>(
      baseUrl,
      `/valuation/fifo?itemId=${itemId}&quantity=${quantity}&useRemaining=${useRemaining}`
    );
  },

  evaluateLifo(
    baseUrl: string,
    itemId: number,
    quantity: number,
    useRemaining = false
  ): Promise<ValuationResult> {
    return requestJson<ValuationResult>(
      baseUrl,
      `/valuation/lifo?itemId=${itemId}&quantity=${quantity}&useRemaining=${useRemaining}`
    );
  },

  compareValuation(
    baseUrl: string,
    itemId: number,
    quantity: number
  ): Promise<ValuationComparison> {
    return requestJson<ValuationComparison>(
      baseUrl,
      `/valuation/comparison?itemId=${itemId}&quantity=${quantity}`
    );
  },

  listTransactions(
    baseUrl: string,
    search = '',
    type = 'ALL',
    method = 'ALL',
    sort: 'DESC' | 'ASC' = 'DESC'
  ): Promise<TransactionRecord[]> {
    const params = new URLSearchParams({ type, method, sort });
    if (search.trim()) params.set('search', search.trim());
    return requestJson<TransactionRecord[]>(baseUrl, `/transactions?${params.toString()}`);
  },

  async downloadReportCsv(baseUrl: string, type: string): Promise<void> {
    const url = `${requireApiBaseUrl(baseUrl)}/reports/${encodeURIComponent(type)}/csv`;
    let res: Response;
    try {
      res = await fetch(url);
    } catch {
      throw new ApiError(
        `Unable to download CSV from ${baseUrl}. Ensure the Spring Boot backend is running.`,
        0,
        true
      );
    }
    if (!res.ok) {
      throw new ApiError(`Failed to generate CSV report (${res.status})`, res.status, false);
    }
    const blob = await res.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = objectUrl;
    link.download = `stockwise-${type}-report.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(objectUrl);
  },
};
