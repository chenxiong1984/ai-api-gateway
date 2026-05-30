export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:4000';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('accessToken');
}

export function setToken(token: string): void {
  window.localStorage.setItem('accessToken', token);
}

export function clearToken(): void {
  window.localStorage.removeItem('accessToken');
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) headers.set('Content-Type', 'application/json');
  const token = getToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers, cache: 'no-store' });
  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as { message?: string } | null;
    throw new Error(data?.message ?? `Request failed with ${response.status}`);
  }
  return response.json() as Promise<T>;
}

export type AdminRole = 'USER' | 'ADMIN' | 'SUPER_ADMIN';
export interface CurrentUser { id: string; email: string; name: string | null; status: string; role: AdminRole; groupId: string | null }
export interface AdminProvider { id: string; name: string; baseUrl: string; maskedApiKey: string | null; status: 'ACTIVE' | 'DISABLED'; priority: number; timeoutMs: number; maxRetries: number }
export interface AdminModel { id: string; slug: string; name: string; displayName: string; providerName: string; description: string | null; contextWindow: number; inputPrice: number; outputPrice: number; cachedInputPrice: number | null; capabilities: string[]; status: 'ACTIVE' | 'DISABLED'; sortOrder: number }
export interface AdminChannel { id: string; modelId: string; providerId: string; model: { slug: string; displayName: string }; provider: { name: string }; upstreamModelName: string; priority: number; weight: number; status: 'ACTIVE' | 'DISABLED' }

export const adminApi = {
  me: () => apiFetch<{ user: CurrentUser }>('/api/auth/me'),
  providers: () => apiFetch<AdminProvider[]>('/api/admin/providers'),
  saveProvider: (body: Record<string, unknown>, id?: string) => apiFetch<AdminProvider>(`/api/admin/providers${id ? `/${id}` : ''}`, { method: id ? 'PATCH' : 'POST', body: JSON.stringify(body) }),
  deleteProvider: (id: string) => apiFetch<AdminProvider>(`/api/admin/providers/${id}`, { method: 'DELETE' }),
  models: () => apiFetch<AdminModel[]>('/api/admin/models'),
  saveModel: (body: Record<string, unknown>, id?: string) => apiFetch<AdminModel>(`/api/admin/models${id ? `/${id}` : ''}`, { method: id ? 'PATCH' : 'POST', body: JSON.stringify(body) }),
  deleteModel: (id: string) => apiFetch<AdminModel>(`/api/admin/models/${id}`, { method: 'DELETE' }),
  channels: () => apiFetch<AdminChannel[]>('/api/admin/model-channels'),
  saveChannel: (body: Record<string, unknown>, id?: string) => apiFetch<AdminChannel>(`/api/admin/model-channels${id ? `/${id}` : ''}`, { method: id ? 'PATCH' : 'POST', body: JSON.stringify(body) }),
  deleteChannel: (id: string) => apiFetch<AdminChannel>(`/api/admin/model-channels/${id}`, { method: 'DELETE' })
};


export interface Pagination { page: number; pageSize: number; total: number }
export interface AdminUser { id:string; email:string; name:string|null; role:AdminRole; status:'ACTIVE'|'DISABLED'; balance:string; createdAt:string; updatedAt:string }
export interface RequestLog { requestId:string; userEmail?:string|null; modelSlug:string|null; provider?:string|null; channel?:string|null; status:'SUCCESS'|'FAILED'; httpStatus:number; inputTokens:number; outputTokens:number; totalTokens:number; cost:string; latencyMs:number; errorCode:string|null; createdAt:string }
export interface BalanceTransaction { id:string; userId:string; userEmail?:string; type:'RECHARGE'|'REFUND'|'ADJUSTMENT'|'CONSUME'; amount:string; balanceAfter:string; description:string|null; createdAt:string }
export interface Page<T> { items:T[]; pagination:Pagination }
export const operationsApi = {
  users: (query='') => apiFetch<Page<AdminUser>>(`/api/admin/users${query}`),
  saveUser: (id:string, body:Record<string,unknown>) => apiFetch<AdminUser>(`/api/admin/users/${id}`, {method:'PATCH',body:JSON.stringify(body)}),
  adjustBalance: (id:string, body:Record<string,unknown>) => apiFetch<{balance:string}>(`/api/admin/users/${id}/balance-adjustments`, {method:'POST',body:JSON.stringify(body)}),
  adminLogs: (query='') => apiFetch<Page<RequestLog>>(`/api/admin/request-logs${query}`),
  adminTransactions: (query='') => apiFetch<Page<BalanceTransaction>>(`/api/admin/balance-transactions${query}`),
  logSummary: () => apiFetch<{todayRequests:number;todayCost:string}>('/api/logs/summary'),
  logs: (query='') => apiFetch<Page<RequestLog>>(`/api/logs${query}`),
  transactions: (query='') => apiFetch<Page<BalanceTransaction>>(`/api/billing/transactions${query}`)
};
