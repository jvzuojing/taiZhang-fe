<template>
  <div class="page-container detail">
    <div class="page-card head">
      <el-button :icon="ArrowLeft" @click="router.back()">返回</el-button>
      <span class="title">{{ meta?.name || '台账详情' }}</span>
      <el-tag type="primary" effect="plain">{{ label }}</el-tag>
    </div>

    <div class="page-card panel">
      <div class="panel-head"><span class="panel-title">基本信息</span></div>
      <el-descriptions :column="3" border size="small">
        <el-descriptions-item v-for="c in columns" :key="c.key" :label="c.label">
          <span :class="{ 'pre-wrap': c.type === 'longtext' }">{{ display(detail?.[c.key]) }}</span>
        </el-descriptions-item>
      </el-descriptions>
    </div>

    <div v-if="meta?.hasChildren" class="page-card panel">
      <div class="panel-head">
        <span class="panel-title">{{ meta.childrenLabel || '字段明细' }}</span>
        <span class="count">共 {{ childRows.length }} 个字段</span>
      </div>
      <el-table :data="childRows" size="small" border max-height="360" empty-text="暂无字段明细">
        <el-table-column type="index" label="序号" width="70" />
        <el-table-column v-for="f in childColumns" :key="f.key" :prop="f.key" :label="f.label" :min-width="f.width" show-overflow-tooltip />
      </el-table>
    </div>

    <div v-if="trend?.metrics?.length" class="page-card panel">
      <div class="panel-head">
        <span class="panel-title">指标趋势</span>
        <el-button type="primary" plain size="small" :icon="Plus" @click="openSnapshot">补录快照</el-button>
      </div>
      <el-row :gutter="12">
        <el-col v-for="m in trend.metrics" :key="m.code" :span="12">
          <div class="chart-title">{{ m.name }}<span class="unit">（{{ m.unit || '条' }}）</span></div>
          <VChart :option="trendOption(m)" height="220px" />
        </el-col>
      </el-row>

      <el-table :data="snapshots" size="small" border max-height="260" empty-text="暂无快照记录" style="margin-top: 12px">
        <el-table-column prop="snapshotDate" label="快照日期" width="120" />
        <el-table-column prop="metricName" label="指标" width="140" />
        <el-table-column label="数值" width="140">
          <template #default="{ row }">{{ fmtNum(row.value) }}</template>
        </el-table-column>
        <el-table-column prop="createdBy" label="填报人" width="110" />
        <el-table-column prop="remark" label="备注" min-width="160" show-overflow-tooltip />
        <el-table-column label="操作" width="80" fixed="right">
          <template #default="{ row }">
            <el-button link type="danger" @click="removeSnapshot(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <div class="page-card panel">
      <div class="panel-head"><span class="panel-title">变更历史</span></div>
      <el-table :data="history" size="small" border max-height="360" empty-text="暂无变更记录">
        <el-table-column label="时间" width="160">
          <template #default="{ row }">{{ fmtDateTime(row.createdAt) }}</template>
        </el-table-column>
        <el-table-column label="操作" width="90">
          <template #default="{ row }">
            <el-tag size="small" :type="actionTagType(row.action)">{{ ACTION_LABEL[row.action] }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="fieldLabel" label="变更字段" width="160" />
        <el-table-column prop="oldValue" label="变更前" min-width="180" show-overflow-tooltip />
        <el-table-column prop="newValue" label="变更后" min-width="180" show-overflow-tooltip />
        <el-table-column prop="operatorName" label="操作人" width="110" />
      </el-table>
    </div>

    <el-dialog v-model="snapVisible" title="补录指标快照" width="480px">
      <el-form :model="snapForm" label-width="90px">
        <el-form-item label="指标">
          <el-select v-model="snapForm.metricCode" style="width: 100%">
            <el-option v-for="m in trend?.metrics || []" :key="m.code" :label="m.name" :value="m.code" />
          </el-select>
        </el-form-item>
        <el-form-item label="快照日期">
          <el-date-picker v-model="snapForm.snapshotDate" type="date" value-format="YYYY-MM-DD" style="width: 100%" />
        </el-form-item>
        <el-form-item label="数值">
          <el-input v-model="snapForm.value" placeholder="请输入指标数值" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="snapForm.remark" type="textarea" :rows="2" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="snapVisible = false">取消</el-button>
        <el-button type="primary" :loading="snapSaving" @click="submitSnapshot">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowLeft, Plus } from '@element-plus/icons-vue'
import { auditApi, ledgerApi, metricApi } from '@/api'
import type { LedgerColumn, LedgerMeta } from '@/api/types'
import { useLedgers } from '@/composables/useMeta'
import { ACTION_LABEL, actionTagType, fmtDateTime, fmtNum, today } from '@/utils/format'
import VChart from '@/components/VChart.vue'

const route = useRoute()
const router = useRouter()
const { ledgers, load: loadLedgers } = useLedgers()

const module = computed(() => route.params.module as string)
const id = computed(() => Number(route.params.id))
const meta = computed<LedgerMeta | null>(() => ledgers.value.find((m) => m.module === module.value) || null)
const columns = computed<LedgerColumn[]>(() => meta.value?.columns || [])

const detail = ref<any>(null)
const history = ref<any[]>([])
const trend = ref<any>(null)
const snapshots = ref<any[]>([])

const label = computed(() => {
  const key = meta.value?.labelKey
  return key ? detail.value?.[key] || '台账详情' : '台账详情'
})

function display(v: any) {
  if (v === null || v === undefined || v === '') return '-'
  return v
}

const childRows = computed<any[]>(() => detail.value?.fields || [])

const childColumns = computed<{ key: string; label: string; width: number }[]>(() => {
  if (module.value === 'access') return [{ key: 'fieldName', label: '字段名', width: 200 }]
  return [
    { key: 'fieldName', label: '字段英文名', width: 180 },
    { key: 'fieldCn', label: '中文描述', width: 180 },
    { key: 'attrFeature', label: '属性特点', width: 140 },
    { key: 'recommendAlgo', label: '属性推荐算法', width: 160 },
    { key: 'solution', label: '解决策略', width: 160 },
    { key: 'policeCheck', label: '公安核验数据校验', width: 180 },
  ]
})

function trendOption(m: any) {
  const points = m.points || []
  return {
    grid: { left: 60, right: 24, top: 24, bottom: 30 },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: points.map((p: any) => p.date), axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value', axisLabel: { fontSize: 11 } },
    series: [
      {
        type: 'line',
        smooth: true,
        symbolSize: 6,
        data: points.map((p: any) => p.value),
        itemStyle: { color: '#1b5fa8' },
        areaStyle: { color: 'rgba(27,95,168,0.10)' },
        label: { show: true, position: 'top', fontSize: 11 },
      },
    ],
  }
}

/* ---- 快照补录 ---- */
const snapVisible = ref(false)
const snapSaving = ref(false)
const snapForm = reactive({ metricCode: '', snapshotDate: today(), value: '', remark: '' })

function openSnapshot() {
  snapForm.metricCode = trend.value?.metrics?.[0]?.code || ''
  snapForm.snapshotDate = today()
  snapForm.value = ''
  snapForm.remark = ''
  snapVisible.value = true
}

async function submitSnapshot() {
  if (!snapForm.metricCode) return ElMessage.warning('请选择指标')
  snapSaving.value = true
  try {
    await metricApi.addSnapshot({
      module: module.value,
      entityId: id.value,
      entityLabel: label.value,
      metricCode: snapForm.metricCode,
      snapshotDate: snapForm.snapshotDate,
      value: snapForm.value,
      remark: snapForm.remark,
    })
    ElMessage.success('补录成功')
    snapVisible.value = false
    await loadMetrics()
  } finally {
    snapSaving.value = false
  }
}

async function removeSnapshot(row: any) {
  await ElMessageBox.confirm(`确认删除 ${row.snapshotDate} 的「${row.metricName}」快照？`, '提示', { type: 'warning' })
  await metricApi.removeSnapshot(row.id)
  ElMessage.success('删除成功')
  await loadMetrics()
}

async function loadMetrics() {
  if (!meta.value?.metrics?.length) return
  trend.value = await metricApi.trend(module.value, id.value)
  snapshots.value = await metricApi.list(module.value, id.value)
}

async function loadAll() {
  await loadLedgers()
  detail.value = await ledgerApi.detail(module.value, id.value)
  history.value = await auditApi.history(module.value, id.value)
  await loadMetrics()
}

watch([module, id], loadAll, { immediate: true })
</script>

<style scoped>
.detail {
  overflow-y: auto;
}

.head {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
}

.head .title {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.panel {
  padding: 12px 14px;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.count {
  color: #90a0b5;
  font-size: 12px;
}

.chart-title {
  font-size: 13px;
  color: #33475f;
  margin-bottom: 4px;
  padding-left: 2px;
}

.unit {
  color: #90a0b5;
  font-size: 12px;
}

.pre-wrap {
  white-space: pre-wrap;
  word-break: break-all;
}
</style>
