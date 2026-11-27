<template>
  <el-container class="layout">
    <el-aside width="216px" class="aside">
      <div class="logo">
        <el-icon :size="20"><Coin /></el-icon>
        <span>数据治理台账</span>
      </div>
      <el-menu
        :default-active="activeMenu"
        router
        background-color="#14467d"
        text-color="#c9dcef"
        active-text-color="#ffffff"
        class="menu"
      >
        <el-menu-item index="/dashboard">
          <el-icon><DataAnalysis /></el-icon>
          <span>统计概览</span>
        </el-menu-item>

        <el-sub-menu index="ledger">
          <template #title>
            <el-icon><Files /></el-icon>
            <span>台账管理</span>
          </template>
          <el-menu-item v-for="m in ledgers" :key="m.module" :index="`/ledger/${m.module}`">
            {{ m.name }}
          </el-menu-item>
        </el-sub-menu>

        <el-menu-item index="/metric-fill">
          <el-icon><EditPen /></el-icon>
          <span>指标填报</span>
        </el-menu-item>
        <el-menu-item index="/field-search">
          <el-icon><Search /></el-icon>
          <span>字段反查</span>
        </el-menu-item>
        <el-menu-item index="/issues">
          <el-icon><Warning /></el-icon>
          <span>问题清单</span>
        </el-menu-item>
        <el-menu-item index="/audit">
          <el-icon><Clock /></el-icon>
          <span>变更留痕</span>
        </el-menu-item>
        <el-menu-item v-if="userStore.isAdmin" index="/users">
          <el-icon><UserFilled /></el-icon>
          <span>用户管理</span>
        </el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header class="header">
        <div class="header-title">{{ currentTitle }}</div>
        <div class="header-right">
          <el-tag size="small" effect="plain">{{ roleLabel }}</el-tag>
          <el-dropdown @command="onCommand">
            <span class="user">
              <el-icon><User /></el-icon>
              {{ userStore.displayName || userStore.profile?.username }}
              <el-icon><ArrowDown /></el-icon>
            </span>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item command="profile">个人中心</el-dropdown-item>
                <el-dropdown-item command="logout" divided>退出登录</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </el-header>

      <el-main class="main">
        <router-view v-slot="{ Component }">
          <component :is="Component" :key="route.fullPath" />
        </router-view>
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup lang="ts">
import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { useLedgers } from '@/composables/useMeta'
import { ROLE_LABEL } from '@/utils/format'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { ledgers, load } = useLedgers()

const roleLabel = computed(() => ROLE_LABEL[userStore.role] || userStore.role)

const currentTitle = computed(() => {
  const m = ledgers.value.find((x) => route.path === `/ledger/${x.module}`)
  if (m) return m.name
  return (route.meta.title as string) || '数据治理台账管理系统'
})

const activeMenu = computed(() => {
  if (route.path.startsWith('/ledger/')) {
    const parts = route.path.split('/')
    return `/ledger/${parts[2]}`
  }
  return route.path
})

onMounted(() => load())

async function onCommand(cmd: string) {
  if (cmd === 'profile') {
    router.push('/profile')
    return
  }
  if (cmd === 'logout') {
    await ElMessageBox.confirm('确认退出登录？', '提示', { type: 'warning' })
    userStore.logout()
    router.push('/login')
  }
}
</script>

<style scoped>
.layout {
  height: 100%;
}

.aside {
  background: #14467d;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.logo {
  height: 56px;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0 16px;
  color: #fff;
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 1px;
  background: #103a68;
  flex-shrink: 0;
}

.menu {
  border-right: none;
  flex: 1;
  overflow-y: auto;
  overflow-x: hidden;
}

.menu :deep(.el-menu-item.is-active) {
  background: #1b5fa8 !important;
  border-left: 3px solid #fff;
}

.menu :deep(.el-sub-menu__title) {
  color: #c9dcef !important;
}

.header {
  height: 56px;
  background: #fff;
  border-bottom: 1px solid var(--gov-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 20px;
}

.header-title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 14px;
}

.user {
  display: flex;
  align-items: center;
  gap: 4px;
  cursor: pointer;
  color: #33475f;
  outline: none;
}

.main {
  padding: 0;
  overflow: hidden;
  background: var(--gov-bg);
}
</style>
