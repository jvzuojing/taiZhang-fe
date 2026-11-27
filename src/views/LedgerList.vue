<template>
  <div class="page-container">
    <div class="page-card toolbar-card">
      <div class="toolbar">
        <el-input
          v-model="query.keyword"
          placeholder="关键字搜索"
          clearable
          style="width: 240px"
          :prefix-icon="Search"
          @keyup.enter="search"
          @clear="search"
        />
        <template v-for="c in filterColumns" :key="c.key">
          <el-select
            v-if="c.type === 'select'"
            v-model="query[c.key]"
            :placeholder="c.label"
            clearable
            style="width: 150px"
            @change="search"
          >
            <el-option v-for="o in c.options || []" :key="o" :label="o" :value="o" />
          </el-select>
          <el-input
            v-else
            v-model="query[c.key]"
            :placeholder="c.label"
            clearable
            style="width: 150px"
            @keyup.enter="search"
            @clear="search"
          />
        </template>
        <el-button type="primary" :icon="Search" @click="search">查询</el-button>
        <el-button :icon="Refresh" @click="reset">重置</el-button>

        <div class="spacer"></div>

        <el-button v-if="canEdit" type="primary" :icon="Plus" @click="openCreate">新增</el-button>
        <el-upload
          v-if="canEdit"
          :show-file-list="false"
          :before-upload="onImport"
          accept=".xlsx,.xls"
        >
          <el-button :icon="Upload">导入</el-button>
        </el-upload>
        <el-button :icon="Download" @click="onExport">导出</el-button>
        <el-button :icon="Document" @click="onTemplate">模板</el-button>
        <el-button
          v-if="canEdit"
          type="danger"
          plain
          :icon="Delete"
          :disabled="!selection.length"
          @click="onBatchDelete"
        >
          批量删除
        </el-button>
      </div>
    </div>

    <div class="page-card table-card">
      <div class="table-wrap">
        <el-table
          v-loading="loading"
          :data="list"
          border
          stripe
          height="100%"
          size="small"
          @selection-change="(v: any[]) => (selection = v)"
          @sort-change="onSortChange"
        >
          <el-table-column v-if="canEdit" type="selection" width="44" fixed />
          <el-table-column
            v-for="c in listColumns"
            :key="c.key"
            :prop="c.key"
            :label="c.label"
            :width="c.width"
            :min-width="c.width || 120"
            :sortable="isNumeric(c) ? 'custom' : false"
            :show-overflow-tooltip="c.ellipsis"
          >
            <template #default="{ row }">
              <span v-if="isNumeric(c)">{{ fmtNum(row[c.key]) }}</span>
              <span v-else>{{ row[c.key] === null || row[c.key] === undefined || row[c.key] === '' ? '-' : row[c.key] }}</span>
            </template>
          </el-table-column>
          <el-table-column label="操作" :width="canEdit ? 170 : 90" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="goDetail(row)">详情</el-button>
              <el-button v-if="canEdit" link type="primary" @click="openEdit(row)">编辑</el-button>
              <el-button v-if="canEdit" link type="danger" @click="onDelete(row)">删除</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
      <div class="pager">
        <el-pagination
          v-model:current-page="query.page"
          v-model:page-size="query.pageSize"
          :total="total"
          :page-sizes="[20, 50, 100, 200]"
          layout="total, sizes, prev, pager, next, jumper"
          background
          @current-change="load"
          @size-change="search"
        />
      </div>
    </div>

    <MetaFormDialog
      v-model:visible="dialogVisible"
      :meta="meta"
      :model="formModel"
      :title="dialogTitle"
      :saving="saving"
      @submit="onSubmit"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Document, Download, Plus, Refresh, Search, Upload } from '@element-plus/icons-vue'
import { excelApi, ledgerApi } from '@/api'
import type { LedgerColumn, LedgerMeta } from '@/api/types'
import { useLedgers } from '@/composables/useMeta'
import { download } from '@/utils/auth'
import { fmtNum } from '@/utils/format'
import { useUserStore } from '@/stores/user'
import MetaFormDialog from '@/components/MetaFormDialog.vue'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
const { ledgers, load: loadLedgers } = useLedgers()

const module = computed(() => route.params.module as string)
const meta = computed<LedgerMeta | null>(() => ledgers.value.find((m) => m.module === module.value) || null)
const canEdit = computed(() => userStore.canEdit)

const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const selection = ref<any[]>([])

const query = reactive<Record<string, any>>({
  page: 1,
  pageSize: 20,
  keyword: '',
  sortBy: '',
  sortOrder: '',
})

const listColumns = computed<LedgerColumn[]>(() => {
  const cols = (meta.value?.columns || []).filter((c) => c.inList)
  return cols.length ? cols : (meta.value?.columns || []).slice(0, 6)
})

const filterColumns = computed<LedgerColumn[]>(() => (meta.value?.columns || []).filter((c) => c.filterable))

function isNumeric(c: LedgerColumn) {
  return c.type === 'number'
}

async function load() {
  if (!meta.value) return
  loading.value = true
  try {
    const res = await ledgerApi.page(module.value, query)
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
  Object.keys(query).forEach((k) => {
    if (k === 'page') query[k] = 1
    else if (k === 'pageSize') query[k] = 20
    else query[k] = ''
  })
  load()
}

function onSortChange({ prop, order }: any) {
  query.sortBy = order ? prop : ''
  query.sortOrder = order === 'ascending' ? 'ASC' : order === 'descending' ? 'DESC' : ''
  load()
}

/* ---- 新增 / 编辑 ---- */
const dialogVisible = ref(false)
const dialogTitle = ref('')
const saving = ref(false)
const formModel = ref<Record<string, any>>({})

function emptyModel() {
  const m: Record<string, any> = {}
  ;(meta.value?.columns || []).forEach((c) => {
    m[c.key] = ''
  })
  if (meta.value?.hasChildren) m.fields = []
  return m
}

function openCreate() {
  dialogTitle.value = `新增${meta.value?.name || ''}`
  formModel.value = emptyModel()
  dialogVisible.value = true
}

async function openEdit(row: any) {
  dialogTitle.value = `编辑${meta.value?.name || ''}`
  const detail = await ledgerApi.detail(module.value, row.id)
  const m = emptyModel()
  Object.keys(m).forEach((k) => {
    if (k === 'fields') m.fields = detail.fields || []
    else if (detail[k] !== null && detail[k] !== undefined) m[k] = detail[k]
  })
  m.id = detail.id
  formModel.value = m
  dialogVisible.value = true
}

async function onSubmit() {
  saving.value = true
  try {
    const id = formModel.value.id
    if (id) await ledgerApi.update(module.value, id, formModel.value)
    else await ledgerApi.create(module.value, formModel.value)
    ElMessage.success('保存成功')
    dialogVisible.value = false
    load()
  } finally {
    saving.value = false
  }
}

function goDetail(row: any) {
  router.push(`/ledger/${module.value}/${row.id}`)
}

async function onDelete(row: any) {
  await ElMessageBox.confirm(`确认删除该${meta.value?.name || '记录'}？`, '提示', { type: 'warning' })
  await ledgerApi.remove(module.value, row.id)
  ElMessage.success('删除成功')
  load()
}

async function onBatchDelete() {
  if (!selection.value.length) return
  await ElMessageBox.confirm(`确认删除选中的 ${selection.value.length} 条记录？`, '提示', { type: 'warning' })
  await ledgerApi.batchDelete(
    module.value,
    selection.value.map((r) => r.id),
  )
  ElMessage.success('批量删除成功')
  load()
}

/* ---- 导入 / 导出 ---- */
function exportParams() {
  const p: Record<string, any> = {}
  Object.entries(query).forEach(([k, v]) => {
    if (k === 'page' || k === 'pageSize' || k === 'sortBy' || k === 'sortOrder') return
    if (v !== '' && v !== null && v !== undefined) p[k] = v
  })
  return p
}

function onExport() {
  download(excelApi.exportUrl(module.value, exportParams()))
}

function onTemplate() {
  download(excelApi.templateUrl(module.value))
}

async function onImport(file: File): Promise<boolean> {
  try {
    const res = await excelApi.import(module.value, file)
    ElMessage.success(`导入完成：新增 ${res.created} 条，更新 ${res.updated} 条，失败 ${res.failed} 条`)
    if (res.errors?.length) {
      ElMessageBox.alert(res.errors.slice(0, 20).join('\n'), '部分数据导入失败', { type: 'warning' })
    }
    load()
  } catch {
    /* 错误已由拦截器提示 */
  }
  return false
}

watch(
  module,
  async () => {
    await loadLedgers()
    reset()
  },
  { immediate: true },
)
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
