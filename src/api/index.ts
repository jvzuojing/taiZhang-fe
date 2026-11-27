import { del, get, post, put } from './http'
import { getToken } from '@/utils/auth'
import { MODULE_ROUTE, type LedgerMeta, type PageResult } from './types'

const API_BASE = import.meta.env.VITE_API_BASE || '/api'

function buildQuery(params: Record<string, any> = {}): string {
  const sp = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v === undefined || v === null || v === '') return
    sp.append(k, String(v))
  })
  return sp.toString()
}

/* ---------------- 认证 ---------------- */
export const authApi = {
  login: (username: string, password: string) =>
    post<{ token: string; user: any }>('/auth/login', { username, password }),
  profile: () => get('/auth/profile'),
  changePassword: (oldPassword: string, newPassword: string) =>
    post('/auth/change-password', { oldPassword, newPassword }),
}

/* ---------------- 元数据 ---------------- */
export const metaApi = {
  ledgers: () => get<LedgerMeta[]>('/meta/ledgers'),
  ledger: (module: string) => get<LedgerMeta>(`/meta/ledgers/${module}`),
  issueOptions: () =>
    get<{
      modules: { value: string; label: string }[]
      severities: string[]
      statuses: string[]
      sources: string[]
    }>('/meta/issue-options'),
}

/* ---------------- 台账通用 CRUD ---------------- */
export const ledgerApi = {
  page: (module: string, params: Record<string, any>) =>
    get<PageResult>(`/${MODULE_ROUTE[module] || module}/page`, params),
  all: (module: string, params: Record<string, any>) =>
    get<any[]>(`/${MODULE_ROUTE[module] || module}/all`, params),
  detail: (module: string, id: number) => get<any>(`/${MODULE_ROUTE[module] || module}/detail/${id}`),
  create: (module: string, data: any) => post(`/${MODULE_ROUTE[module] || module}`, data),
  update: (module: string, id: number, data: any) =>
    put(`/${MODULE_ROUTE[module] || module}/detail/${id}`, data),
  remove: (module: string, id: number) => del(`/${MODULE_ROUTE[module] || module}/detail/${id}`),
  batchDelete: (module: string, ids: number[]) =>
    post(`/${MODULE_ROUTE[module] || module}/batch-delete`, { ids }),
  /** 按字段名反查（access / dws） */
  fieldSearch: (module: string, fieldName: string) =>
    get<any[]>(`/${MODULE_ROUTE[module] || module}/field-search`, { fieldName }),
}

/* ---------------- 统计首页 ---------------- */
export const dashboardApi = {
  summary: () => get<any>('/dashboard/summary'),
}

/* ---------------- 指标快照 ---------------- */
export const metricApi = {
  targets: (module: string, params: Record<string, any> = {}) =>
    get<{ metrics: any[]; list: any[] }>('/metric/targets', { module, ...params }),
  batchFill: (data: any) => post<{ saved: number }>('/metric/batch-fill', data),
  addSnapshot: (data: any) => post('/metric/snapshot', data),
  removeSnapshot: (id: number) => del(`/metric/snapshot/${id}`),
  trend: (module: string, entityId: number) => get<any>(`/metric/trend/${module}/${entityId}`),
  list: (module: string, entityId: number) => get<any[]>(`/metric/list/${module}/${entityId}`),
  latestDate: (module: string) => get<string | null>(`/metric/latest-date/${module}`),
}

/* ---------------- 问题清单 ---------------- */
export const issueApi = {
  page: (params: Record<string, any>) => get<PageResult>('/issue/page', params),
  stats: () => get<{ status: string; total: number }[]>('/issue/stats'),
  detail: (id: number) => get(`/issue/detail/${id}`),
  create: (data: any) => post('/issue', data),
  update: (id: number, data: any) => put(`/issue/${id}`, data),
  remove: (id: number) => del(`/issue/${id}`),
  batchDelete: (ids: number[]) => post('/issue/batch-delete', { ids }),
}

/* ---------------- 变更留痕 ---------------- */
export const auditApi = {
  page: (params: Record<string, any>) => get<PageResult>('/audit/page', params),
  recent: (limit = 10) => get<any[]>('/audit/recent', { limit }),
  history: (module: string, entityId: number) => get<any[]>(`/audit/history/${module}/${entityId}`),
}

/* ---------------- 用户管理 ---------------- */
export const userApi = {
  options: () => get<{ id: number; realName: string; username: string; role: string }[]>('/user/options'),
  page: (params: Record<string, any>) => get<PageResult>('/user/page', params),
  create: (data: any) => post('/user', data),
  update: (id: number, data: any) => put(`/user/${id}`, data),
  remove: (id: number) => del(`/user/${id}`),
  resetPassword: (id: number, password: string) => post(`/user/${id}/reset-password`, { password }),
}

/* ---------------- Excel 导入导出 ---------------- */
export const excelApi = {
  exportUrl: (module: string, params: Record<string, any> = {}) =>
    `${API_BASE}/excel/export/${module}?token=${encodeURIComponent(getToken())}&${buildQuery(params)}`,
  templateUrl: (module: string) =>
    `${API_BASE}/excel/template/${module}?token=${encodeURIComponent(getToken())}`,
  issueExportUrl: (params: Record<string, any> = {}) =>
    `${API_BASE}/excel/export-issues?token=${encodeURIComponent(getToken())}&${buildQuery(params)}`,
  import: (module: string, file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return post<{ total: number; created: number; updated: number; failed: number; errors: string[] }>(
      `/excel/import/${module}`,
      fd,
    )
  },
}
