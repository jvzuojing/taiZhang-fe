import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'

const routes: RouteRecordRaw[] = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/views/Login.vue'),
    meta: { public: true, title: '登录' },
  },
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'Dashboard',
        component: () => import('@/views/Dashboard.vue'),
        meta: { title: '统计概览', icon: 'DataAnalysis' },
      },
      {
        path: 'ledger/:module',
        name: 'LedgerList',
        component: () => import('@/views/LedgerList.vue'),
        meta: { title: '台账列表', icon: 'Files' },
      },
      {
        path: 'ledger/:module/:id',
        name: 'LedgerDetail',
        component: () => import('@/views/LedgerDetail.vue'),
        meta: { title: '台账详情', icon: 'Document' },
      },
      {
        path: 'metric-fill',
        name: 'MetricFill',
        component: () => import('@/views/MetricFill.vue'),
        meta: { title: '指标填报', icon: 'EditPen' },
      },
      {
        path: 'field-search',
        name: 'FieldSearch',
        component: () => import('@/views/FieldSearch.vue'),
        meta: { title: '字段反查', icon: 'Search' },
      },
      {
        path: 'issues',
        name: 'IssueList',
        component: () => import('@/views/IssueList.vue'),
        meta: { title: '问题清单', icon: 'Warning' },
      },
      {
        path: 'audit',
        name: 'AuditList',
        component: () => import('@/views/AuditList.vue'),
        meta: { title: '变更留痕', icon: 'Clock' },
      },
      {
        path: 'users',
        name: 'UserManage',
        component: () => import('@/views/UserManage.vue'),
        meta: { title: '用户管理', icon: 'UserFilled', roles: ['ADMIN'] },
      },
      {
        path: 'profile',
        name: 'Profile',
        component: () => import('@/views/Profile.vue'),
        meta: { title: '个人中心', icon: 'Setting' },
      },
    ],
  },
  { path: '/:pathMatch(.*)*', redirect: '/dashboard' },
]

const router = createRouter({
  history: createWebHashHistory(),
  routes,
})

router.beforeEach(async (to) => {
  if (to.meta.public) return true
  const store = useUserStore()
  if (!store.token) return { path: '/login', query: { redirect: to.fullPath } }
  if (!store.profile) {
    try {
      await store.loadProfile()
    } catch {
      store.logout()
      return { path: '/login' }
    }
  }
  const roles = to.meta.roles as string[] | undefined
  if (roles && roles.length && !roles.includes(store.role)) {
    ElMessage.warning('没有访问该页面的权限')
    return { path: '/dashboard' }
  }
  return true
})

export default router
