/** 各台账模块的接口路由前缀（与后端 Controller 保持一致） */
export const MODULE_ROUTE: Record<string, string> = {
  access: 'access',
  std: 'std',
  detail: 'detail-ledger',
  dws: 'dws',
  ads: 'ads',
}

export const MODULE_ROUTE_REVERSE: Record<string, string> = Object.entries(MODULE_ROUTE).reduce(
  (acc, [k, v]) => ({ ...acc, [v]: k }),
  {},
)

export interface LedgerColumn {
  key: string
  label: string
  type: 'text' | 'longtext' | 'number' | 'date' | 'select'
  width?: number
  inList?: boolean
  filterable?: boolean
  searchable?: boolean
  options?: string[]
  ellipsis?: boolean
}

export interface LedgerMetric {
  code: string
  name: string
  unit?: string
}

export interface LedgerMeta {
  module: string
  name: string
  order: number
  labelKey: string
  hasChildren?: boolean
  childrenLabel?: string
  metrics?: LedgerMetric[]
  columns: LedgerColumn[]
}

export interface PageResult<T = any> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

export interface LedgerField {
  id?: number
  ledgerId?: number
  seq: number
  fieldName: string
  fieldCn?: string
  attrFeature?: string
  recommendAlgo?: string
  solution?: string
  policeCheck?: string
}

export interface UserInfo {
  id: number
  username: string
  realName: string
  role: 'ADMIN' | 'OWNER' | 'VIEWER'
  dept?: string
  phone?: string
}

export interface MetricSnapshot {
  id: number
  module: string
  entityId: number
  entityLabel: string
  metricCode: string
  metricName: string
  snapshotDate: string
  value: string | null
  remark: string
  createdBy: string
}

export interface AuditLog {
  id: number
  module: string
  moduleName: string
  action: 'CREATE' | 'UPDATE' | 'DELETE'
  entityId: number
  entityLabel: string
  field: string
  fieldLabel: string
  oldValue: string
  newValue: string
  operatorId: number
  operatorName: string
  createdAt: string
}

export interface IssueLog {
  id: number
  title: string
  module: string
  entityId: number
  tableName: string
  description: string
  source: string
  foundAt: string
  reporter: string
  owner: string
  severity: string
  status: string
  solution: string
  resolvedAt: string
  createdAt?: string
  updatedAt?: string
}
