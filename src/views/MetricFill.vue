<template>
  <div class="page-container">
    <div class="page-card toolbar-card">
      <div class="toolbar">
        <el-select v-model="module" style="width: 200px" @change="onModuleChange">
          <el-option v-for="m in metricModules" :key="m.module" :label="m.name" :value="m.module" />
        </el-select>
        <el-date-picker
          v-model="snapshotDate"
          type="date"
          value-format="YYYY-MM-DD"
          placeholder="快照日期"
          style="width: 170px"
        />
        <el-input v-model="keyword" placeholder="表名关键字" clearable style="width: 200px" @keyup.enter="load" />
        <el-button type="primary" :icon="Search" @click="load">查询</el-button>
        <el-input v-model="remark" placeholder="本次填报备注（可选）" clearable style="width: 240px" />

        <div class="spacer"></div>

        <span class="latest">最近快照：{{ latestDate || '暂无' }}</span>
        <el-button type="primary" :icon="Check" :loading="saving" :disabled="!canEdit" @click="save">保存填报</el-button>
      </div>
    </div>

    <div class="page-card table-card">
      <div class="table-wrap">
        <el-table v-loading="loading" :data="list" border size="small" height="100%" empty-text="暂无数据">
          <el-table-column type="index" label="#" width="50" fixed />
          <el-table-column prop="label" :label="labelTitle" min-width="220" fixed show-overflow-tooltip />
          <el-table-column v-if="hasOwner" prop="owner" label="责任人" width="110" />
          <el-table-column v-for="m in metrics" :key="m.code" :min-width="180">
            <template #header>
              <span>{{ m.name }}</span>
              <span class="unit">（{{ m.unit || '条' }}）</span>
            </template>
            <template #default="{ row }">
              <div class="cell">
                <el-input
                  v-model="fill[row.id][m.code]"
                  size="small"
                  :disabled="!canEdit"
                  :placeholder="row.values[m.code] != null ? String(row.values[m.code]) : '未填报'"
                />
                <div class="latest-line">
                  最新：{{ row.values[m.code] != null ? fmtNum(row.values[m.code]) : '-' }}
                  <span v-if="row.dates[m.code]">@{{ row.dates[m.code] }}</span>
                  <span class="snap-count">（{{ row.snapshotCount }} 条）</span>
                </div>
              </div>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Check, Search } from '@element-plus/icons-vue'
import { metricApi } from '@/api'
import { useLedgers } from '@/composables/useMeta'
import { fmtNum, today } from '@/utils/format'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()
const canEdit = computed(() => userStore.canEdit)
const { ledgers, load: loadLedgers } = useLedgers()

const metricModules = computed(() => ledgers.value.filter((m) => m.metrics?.length))
const currentMeta = computed(() => ledgers.value.find((m) => m.module === module.value))
const metrics = ref<any[]>([])
const hasOwner = computed(() => ['access', 'std'].includes(module.value))
const labelTitle = computed(() => {
  const key = currentMeta.value?.labelKey
  const col = currentMeta.value?.columns.find((c) => c.key === key)
  return col?.label || '名称'
})

const module = ref('access')
const snapshotDate = ref(today())
const latestDate = ref<string | null>(null)
const keyword = ref('')
const remark = ref('')
const loading = ref(false)
const saving = ref(false)
const list = ref<any[]>([])
const fill = reactive<Record<number, Record<string, string>>>({})

async function load() {
  if (!module.value) return
  loading.value = true
  try {
    const res = await metricApi.targets(module.value, { keyword: keyword.value })
    metrics.value = res.metrics || []
    list.value = res.list || []
    Object.keys(fill).forEach((k) => delete fill[Number(k)])
    list.value.forEach((r) => {
      const row: Record<string, string> = {}
      metrics.value.forEach((m) => (row[m.code] = ''))
      fill[r.id] = row
    })
    latestDate.value = await metricApi.latestDate(module.value)
  } finally {
    loading.value = false
  }
}

function onModuleChange() {
  keyword.value = ''
  load()
}

async function save() {
  if (!snapshotDate.value) return ElMessage.warning('请选择快照日期')
  const items = list.value
    .map((r) => {
      const values: Record<string, string> = {}
      metrics.value.forEach((m) => {
        const v = fill[r.id]?.[m.code]
        if (v !== undefined && v !== null && `${v}`.trim() !== '') values[m.code] = `${v}`.trim()
      })
      return { entityId: r.id, label: r.label, values }
    })
    .filter((i) => Object.keys(i.values).length)

  if (!items.length) return ElMessage.warning('请至少填写一个指标值')

  saving.value = true
  try {
    const res = await metricApi.batchFill({
      module: module.value,
      snapshotDate: snapshotDate.value,
      remark: remark.value,
      items,
    })
    ElMessage.success(`填报成功，共写入 ${res.saved} 条快照`)
    await load()
  } finally {
    saving.value = false
  }
}

watch(
  () => metricModules.value.length,
  async () => {
    await loadLedgers()
    if (!module.value && metricModules.value.length) module.value = metricModules.value[0].module
    await load()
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

.cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.latest-line {
  font-size: 11px;
  color: #90a0b5;
  line-height: 1.2;
}

.snap-count {
  color: #b0bccb;
}

.unit {
  color: #90a0b5;
  font-size: 11px;
  font-weight: 400;
}

.latest {
  color: #6b7c93;
  font-size: 13px;
}
</style>
