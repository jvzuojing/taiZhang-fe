import { defineStore } from 'pinia'
import { authApi } from '@/api'
import { clearToken, getToken, setToken } from '@/utils/auth'
import type { UserInfo } from '@/api/types'

export const useUserStore = defineStore('user', {
  state: () => ({
    token: getToken(),
    profile: null as UserInfo | null,
  }),
  getters: {
    isLogin: (s) => !!s.token,
    role: (s) => s.profile?.role || 'VIEWER',
    isAdmin: (s) => s.profile?.role === 'ADMIN',
    /** 是否可编辑台账数据（管理员 / 数据责任人） */
    canEdit: (s) => s.profile?.role === 'ADMIN' || s.profile?.role === 'OWNER',
    displayName: (s) => s.profile?.realName || s.profile?.username || '',
  },
  actions: {
    async login(username: string, password: string) {
      const res = await authApi.login(username, password)
      this.token = res.token
      setToken(res.token)
      this.profile = res.user
      await this.loadProfile()
      return res
    },
    async loadProfile() {
      this.profile = (await authApi.profile()) as UserInfo
      return this.profile
    },
    logout() {
      this.token = ''
      this.profile = null
      clearToken()
    },
  },
})
