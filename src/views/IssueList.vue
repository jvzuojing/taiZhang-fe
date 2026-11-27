<template>
  <div class="page-container">
    <div class="page-card toolbar-card">
      <div class="toolbar">
        <el-input
          v-model="query.keyword"
          placeholder="标题/表名/描述"
          clearable
          style="width: 220px"
          :prefix-icon="Search"
          @keyup.enter="search"
          @clear="search"
        />
        <el-select v-model="query.module" placeholder="所属模块" clearable style="width: 160px" @change="search">
          <el-option v-for="m in options.modules" :key="m.value" :label="m.label" :value="m.value" />
        </el-select>
        <el-select v-model="query.status" placeholder="处理状态" clearable style="width: 130px" @change="search">
          <el-option v-for="s in options.statuses" :key="s" :label="s" :value="s" />
        </el-select>
        <el-select v-model="query.severity" placeholder="严重程度" clearable style="width: 120px" @change="search">
          <el-option v-for="s in options.severities" :key="s" :label="s" :value="s" />
        </el-select>
        <el-select v-model="query.owner" placeholder="处理人" clearable filterable style="width: 140px" @change="search">
          <el-option v-for="u in owners" :key="u.id" :label="u.realName || u.username" :value="u.realName || u.username" />
        </el-select>
        <el-button type="primary" :icon="Search" @click="search">查询</el-button>
        <el-button :icon="Refresh" @click="reset">重置</el-button>

        <div class="spacer"></div>

        <el-button type="primary" :icon="Plus" @click="openCreate">新增问题</el-button>
        <el-button :icon="Download" @click="onExport">导出</el-button>
        <el-button type="danger" plain :icon="Delete" :disabled="!selection.length" @click="onBatchDelete">批量删除</el-button>
      </div>
      <div class="status-bar">
        <el-tag v-for="s in stats" :key="s.status" effect="plain" class="status-tag">
          {{ s.status }}：<b>{{ s.total }}</b>
        </el-tag>
        <span v-if="!stats.length" class="tip">暂无问题记录</span>
      </div>
    </div>

    <div class="page-card table-card">
      <div class="table-wrap">
        <el-table
          v-loading="loading"
          :data="list"
          border
          stripe
          size="small"
          height="100%"
          @selection-change="(v: any[]) => (selection = v)"
        >
          <el-table-column type="selection" width="44" fixed />
          <el-table-column prop="title" label="问题标题" min-width="220" show-overflow-tooltip fixed />
          <el-table-column label="所属模块" width="130">
            <template #default="{ row }">{{ moduleLabel(row.module) }}</template>
          </el-table-column>
          <el-table-column prop="tableName" label="关联表名" min-width="180" show-overflow-tooltip />
          <el-table-column label="严重程度" width="100">
            <template #default="{ row }">
              <el-tag size="small" :type="severityType(row.severity)" effect="light">{{ row.severity || '-' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="处理状态" width="100">
            <template #default="{ row }">
              <el-tag size="small" :type="statusType(row.status)" effect="plain">{{ row.status || '-' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="source" label="发现来源" width="110" />
          <el-table-column prop="reporter" label="反馈人" width="100" />
          <el-table-column prop="owner" label="处理人" width="100" />
          <el-table-column prop="foundAt" label="发现时间" width="110" />
          <el-table-column prop="resolvedAt" label="解决时间" width="110" />
          <el-table-column label="操作" width="130" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="openEdit(row)">编辑</el-button>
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

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="720px" destroy-on-close>
      <el-form :model="form" label-width="100px">
        <el-row :gutter="16">
          <el-col :span="24">
            <el-form-item label="问题标题" required>
              <el-input v-model="form.title" placeholder="请输入问题标题" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所属模块">
              <el-select v-model="form.module" clearable style="width: 100%">
                <el-option v-for="m in options.modules" :key="m.value" :label="m.label" :value="m.value" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="关联表名">
              <el-input v-model="form.tableName" placeholder="如 dwd_xxx / ods_xxx" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="问题描述">
              <el-input v-model="form.description" type="textarea" :rows="3" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="发现来源">
              <el-select v-model="form.source" clearable allow-create filterable style="width: 100%">
                <el-option v-for="s in options.sources" :key="s" :label="s" :value="s" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="发现时间">
              <el-date-picker v-model="form.foundAt" type="date" value-format="YYYY-MM-DD" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="反馈人">
              <el-input v-model="form.reporter" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="处理人">
              <el-select v-model="form.owner" clearable filterable allow-create style="width: 100%">
                <el-option v-for="u in owners" :key="u.id" :label="u.realName || u.username" :value="u.realName || u.username" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="严重程度">
              <el-select v-model="form.severity" clearable style="width: 100%">
                <el-option v-for="s in options.severities" :key="s" :label="s" :value="s" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="处理状态">
              <el-select v-model="form.status" clearable style="width: 100%">
                <el-option v-for="s in options.statuses" :key="s" :label="s" :value="s" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="解决时间">
              <el-date-picker v-model="form.resolvedAt" type="date" value-format="YYYY-MM-DD" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="24">
            <el-form-item label="处理方案">
              <el-input v-model="form.solution" type="textarea" :rows="3" />
            </el-form-item>
          </el-col>
        </el-row>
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
import { Delete, Download, Plus, Refresh, Search } from '@element-plus/icons-vue'
import { excelApi, issueApi, metaApi, userApi } from '@/api'
import { download } from '@/utils/auth'

const loading = ref(false)
const saving = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const selection = ref<any[]>([])
const stats = ref<any[]>([])
const owners = ref<any[]>([])
const options = ref<{ modules: any[]; severities: string[]; statuses: string[]; sources: string[] }>({
  modules: [],
  severities: [],
  statuses: [],
  sources: [],
})

const query = reactive<Record<string, any>>({
  page: 1,
  pageSize: 20,
  keyword: '',
  module: '',
  status: '',
  severity: '',
  owner: '',
})

function moduleLabel(v: string) {
  return options.value.modules.find((m) => m.value === v)?.label || v || '-'
}

function severityType(v: string) {
  if (v === '高') return 'danger'
  if (v === '中') return 'warning'
  return 'info'
}

function statusType(v: string) {
  if (v === '已解决') return 'success'
  if (v === '处理中') return 'warning'
  if (v === '已关闭') return 'info'
  return 'danger'
}

async function load() {
  loading.value = true
  try {
    const res = await issueApi.page(query)
    list.value = res.list
    total.value = res.total
    stats.value = await issueApi.stats()
  } finally {
    loading.value = false
  }
}

function search() {
  query.page = 1
  load()
}

function reset() {
  Object.keys(query).forEach((k) => {
    if (k === 'page') query[k] = 1
    else if (k === 'pageSize') query[k] = 20
    else query[k] = ''
  })
  load()
}

const dialogVisible = ref(false)
const dialogTitle = ref('')
const form = ref<Record<string, any>>({})

function openCreate() {
  dialogTitle.value = '新增问题'
  form.value = {
    title: '',
    module: '',
    tableName: '',
    description: '',
    source: '',
    foundAt: '',
    reporter: '',
    owner: '',
    severity: '中',
    status: '待处理',
    solution: '',
    resolvedAt: '',
  }
  dialogVisible.value = true
}

function openEdit(row: any) {
  dialogTitle.value = '编辑问题'
  form.value = { ...row }
  dialogVisible.value = true
}

async function onSubmit() {
  if (!form.value.title) return ElMessage.warning('请填写问题标题')
  saving.value = true
  try {
    if (form.value.id) await issueApi.update(form.value.id, form.value)
    else await issueApi.create(form.value)
    ElMessage.success('保存成功')
    dialogVisible.value = false
    load()
  } finally {
    saving.value = false
  }
}

async function onDelete(row: any) {
  await ElMessageBox.confirm(`确认删除问题「${row.title}」？`, '提示', { type: 'warning' })
  await issueApi.remove(row.id)
  ElMessage.success('删除成功')
  load()
}

async function onBatchDelete() {
  if (!selection.value.length) return
  await ElMessageBox.confirm(`确认删除选中的 ${selection.value.length} 条问题？`, '提示', { type: 'warning' })
  await issueApi.batchDelete(selection.value.map((r) => r.id))
  ElMessage.success('批量删除成功')
  load()
}

function onExport() {
  const p: Record<string, any> = {}
  Object.entries(query).forEach(([k, v]) => {
    if (k === 'page' || k === 'pageSize') return
    if (v !== '' && v !== null && v !== undefined) p[k] = v
  })
  download(excelApi.issueExportUrl(p))
}

onMounted(async () => {
  options.value = await metaApi.issueOptions()
  owners.value = await userApi.options()
  load()
})
</script>

<style scoped>
.toolbar-card {
  padding: 12px 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.status-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.status-tag b {
  color: #1b5fa8;
}

.tip {
  color: #90a0b5;
  font-size: 12px;
}

.table-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 12px 14px;
}
</style>
