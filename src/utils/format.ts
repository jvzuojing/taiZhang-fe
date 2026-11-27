export function fmtNum(v: any): string {
  if (v === null || v === undefined || v === '') return '-'
  const n = Number(String(v).replace(/,/g, ''))
  if (Number.isNaN(n)) return String(v)
  return n.toLocaleString('zh-CN')
}

export function fmtText(v: any): string {
  if (v === null || v === undefined || v === '') return '-'
  return String(v)
}

export function fmtDateTime(v: any): string {
  if (!v) return '-'
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return String(v)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`
}

export function today(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export const ACTION_LABEL: Record<string, string> = {
  CREATE: '新增',
  UPDATE: '修改',
  DELETE: '删除',
}

export function actionTagType(a: string): 'success' | 'warning' | 'danger' | 'info' {
  if (a === 'CREATE') return 'success'
  if (a === 'DELETE') return 'danger'
  return 'warning'
}

export const ROLE_LABEL: Record<string, string> = {
  ADMIN: '管理员',
  OWNER: '数据责任人',
  VIEWER: '只读用户',
}
