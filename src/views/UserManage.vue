<template>
  <div class="page-container">
    <div class="page-card toolbar-card">
      <div class="toolbar">
        <el-input
          v-model="query.keyword"
          placeholder="用户名/姓名/部门"
          clearable
          style="width: 220px"
          :prefix-icon="Search"
          @keyup.enter="search"
          @clear="search"
        />
        <el-select v-model="query.role" placeholder="角色" clearable style="width: 150px" @change="search">
          <el-option v-for="(label, val) in ROLE_LABEL" :key="val" :label="label" :value="val" />
        </el-select>
        <el-button type="primary" :icon="Search" @click="search">查询</el-button>
        <el-button :icon="Refresh" @click="reset">重置</el-button>
        <div class="spacer"></div>
        <el-button type="primary" :icon="Plus" @click="openCreate">新增用户</el-button>
      </div>
    </div>

    <div class="page-card table-card">
      <div class="table-wrap">
        <el-table v-loading="loading" :data="list" border stripe size="small" height="100%" empty-text="暂无用户">
          <el-table-column prop="username" label="用户名" width="150" fixed />
          <el-table-column prop="realName" label="姓名" width="130" />
          <el-table-column label="角色" width="120">
            <template #default="{ row }">
              <el-tag size="small" effect="plain">{{ ROLE_LABEL[row.role] || row.role }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="dept" label="部门" min-width="160" show-overflow-tooltip />
          <el-table-column prop="phone" label="手机号" width="140" />
          <el-table-column label="状态" width="90">
            <template #default="{ row }">
              <el-tag size="small" :type="row.status === 1 ? 'success' : 'info'" effect="light">
                {{ row.status === 1 ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="最近登录" width="160">
            <template #default="{ row }">{{ fmtDateTime(row.lastLoginAt) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="210" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button link type="primary" @click="onReset(row)">重置密码</el-button>
              <el-button link type="danger" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div class="pager">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @current-change="load"
          @size-change="search"
        />
      </div>
    </div>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="520px" destroy-on-close>
      <el-form :model="form" label-width="90px">
        <el-form-item label="用户名" required>
          <el-input v-model="form.username" :disabled="!!form.id" placeholder="登录账号" />
        </el-form-item>
        <el-form-item label="姓名">
          <el-input v-model="form.realName" />
        </el-form-item>
        <el-form-item label="角色">
          <el-select v-model="form.role" style="width: 100%">
            <el-option v-for="(label, val) in ROLE_LABEL" :key="val" :label="label" :value="val" />
          </el-select>
        </el-form-item>
        <el-form-item label="部门">
          <el-input v-model="form.dept" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="form.phone" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="form.status" :active-value="1" :inactive-value="0" active-text="启用" inactive-text="停用" />
        </el-form-item>
        <el-form-item :label="form.id ? '重置密码' : '初始密码'">
          <el-input v-model="form.password" type="password" show-password :placeholder="form.id ? '留空则不修改' : '默认 123456'" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSubmit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Refresh, Search } from '@element-plus/icons-vue'
import { userApi } from '@/api'
import { ROLE_LABEL, fmtDateTime } from '@/utils/format'

const loading = ref(false)
const saving = ref(false)
const list = ref<any[]>([])
const total = ref(0)

const query = reactive<Record<string, any>>({ page: 1, pageSize: 20, keyword: '', role: '' })

async function load() {
  loading.value = true
  try {
    const res = await userApi.page(query)
    list.value = res.list
    total.value = res.total
  } finally {
    loading.value = false
  }
}

function search() {
  query.page = 1
  load()
}

function reset() {
  query.keyword = ''
  query.role = ''
  query.page = 1
  load()
}

const dialogVisible = ref(false)
const dialogTitle = ref('')
const form = ref<Record<string, any>>({})

function openCreate() {
  dialogTitle.value = '新增用户'
  form.value = { username: '', realName: '', role: 'VIEWER', dept: '', phone: '', status: 1, password: '' }
  dialogVisible.value = true
}

function openEdit(row: any) {
  dialogTitle.value = '编辑用户'
  form.value = { id: row.id, username: row.username, realName: row.realName, role: row.role, dept: row.dept, phone: row.phone, status: row.status, password: '' }
  dialogVisible.value = true
}

async function onSubmit() {
  const f = form.value
  if (!f.id && !f.username) return ElMessage.warning('请填写用户名')
  saving.value = true
  try {
    if (f.id) {
      const payload: Record<string, any> = { realName: f.realName, role: f.role, dept: f.dept, phone: f.phone, status: f.status }
      if (f.password) payload.password = f.password
      await userApi.update(f.id, payload)
    } else {
      await userApi.create(f)
    }
    ElMessage.success('保存成功')
    dialogVisible.value = false
    load()
  } finally {
    saving.value = false
  }
}

async function onReset(row: any) {
  const { value } = await ElMessageBox.prompt(`请输入「${row.username}」的新密码`, '重置密码', {
    inputValue: '123456',
    inputPattern: /.{6,}/,
    inputErrorMessage: '密码至少 6 位',
  })
  await userApi.resetPassword(row.id, value)
  ElMessage.success('密码已重置')
}

async function onDelete(row: any) {
  await ElMessageBox.confirm(`确认删除用户「${row.username}」？`, '提示', { type: 'warning' })
  await userApi.remove(row.id)
  ElMessage.success('删除成功')
  load()
}

onMounted(load)
</script>

<style scoped>
.toolbar-card {
  padding: 12px 14px;
}

.table-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 12px 14px;
}
</style>
