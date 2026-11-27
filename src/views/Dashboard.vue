<template>
  <div class="page-container dash">
    <el-row :gutter="12">
      <el-col v-for="c in cards" :key="c.label" :span="6">
        <div class="stat-card">
          <div class="label">{{ c.label }}</div>
          <div class="value">{{ c.value }}</div>
          <div class="sub">{{ c.sub }}</div>
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="12">
      <el-col :span="16">
        <div class="page-card panel">
          <div class="panel-head"><span class="panel-title">各层台账数量</span></div>
          <VChart :option="moduleOption" height="260px" />
        </div>
      </el-col>
      <el-col :span="8">
        <div class="page-card panel">
          <div class="panel-head"><span class="panel-title">问题处理状态</span></div>
          <VChart :option="issueOption" height="260px" />
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="12">
      <el-col :span="12">
        <div class="page-card panel">
          <div class="panel-head"><span class="panel-title">来源部门分布 TOP</span></div>
          <VChart :option="deptOption" height="260px" />
        </div>
      </el-col>
      <el-col :span="12">
        <div class="page-card panel">
          <div class="panel-head"><span class="panel-title">更新周期分布</span></div>
          <VChart :option="cycleOption" height="260px" />
        </div>
      </el-col>
    </el-row>

    <el-row :gutter="12">
      <el-col :span="24">
        <div class="page-card panel">
          <div class="panel-head">
            <span class="panel-title">最近变更记录</span>
            <el-button link type="primary" @click="router.push('/audit')">查看全部</el-button>
          </div>
          <el-table :data="data?.recentAudits || []" size="small" border max-height="300">
            <el-table-column label="时间" width="160">
              <template #default="{ row }">{{ fmtDateTime(row.createdAt) }}</template>
            </el-table-column>
            <el-table-column prop="moduleName" label="模块" width="140" />
            <el-table-column label="操作" width="90">
              <template #default="{ row }">
                <el-tag size="small" :type="actionTagType(row.action)">{{ ACTION_LABEL[row.action] }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="entityLabel" label="对象" min-width="180" show-overflow-tooltip />
            <el-table-column prop="fieldLabel" label="变更字段" min-width="140" show-overflow-tooltip />
            <el-table-column prop="newValue" label="变更后" min-width="180" show-overflow-tooltip />
            <el-table-column prop="operatorName" label="操作人" width="110" />
          </el-table>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { dashboardApi } from '@/api'
import VChart from '@/components/VChart.vue'
import { ACTION_LABEL, actionTagType, fmtDateTime, fmtNum } from '@/utils/format'

const router = useRouter()
const data = ref<any>(null)

const cards = computed(() => {
  const d = data.value
  return [
    { label: '台账总表数', value: fmtNum(d?.totalTables), sub: '覆盖 5 个数据层' },
    { label: '字段总数', value: fmtNum(d?.totalFields), sub: '接入表 + 汇总表字段' },
    { label: '数据问题总数', value: fmtNum(d?.issueTotal), sub: '问题清单累计' },
    { label: '待处理问题', value: fmtNum(d?.issuePending), sub: '待处理 / 处理中' },
  ]
})

const moduleOption = computed(() => {
  const list = data.value?.modules || []
  return {
    grid: { left: 40, right: 20, top: 30, bottom: 30 },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: list.map((m: any) => m.name), axisLabel: { interval: 0, fontSize: 11 } },
    yAxis: { type: 'value', name: '表数量' },
    series: [
      {
        type: 'bar',
        barWidth: 38,
        data: list.map((m: any) => m.count),
        itemStyle: { color: '#1b5fa8', borderRadius: [3, 3, 0, 0] },
        label: { show: true, position: 'top', formatter: '{c}' },
      },
    ],
  }
})

const issueOption = computed(() => {
  const list = data.value?.issueStats || []
  return {
    tooltip: { trigger: 'item' },
    legend: { bottom: 0, itemWidth: 10, textStyle: { fontSize: 11 } },
    series: [
      {
        type: 'pie',
        radius: ['40%', '64%'],
        center: ['50%', '44%'],
        data: list.map((s: any) => ({ name: s.status, value: s.total })),
        label: { formatter: '{b}\n{c}' },
      },
    ],
  }
})

const deptOption = computed(() => {
  const list = [...(data.value?.deptDistribution || [])].slice(0, 10).reverse()
  return {
    grid: { left: 150, right: 30, top: 10, bottom: 20 },
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    xAxis: { type: 'value' },
    yAxis: {
      type: 'category',
      data: list.map((d: any) => d.name),
      axisLabel: { fontSize: 11, width: 140, overflow: 'truncate' },
    },
    series: [
      {
        type: 'bar',
        barWidth: 12,
        data: list.map((d: any) => d.total),
        itemStyle: { color: '#2e7fc4', borderRadius: [0, 3, 3, 0] },
        label: { show: true, position: 'right', fontSize: 11 },
      },
    ],
  }
})

const cycleOption = computed(() => {
  const list = data.value?.cycleDistribution || []
  return {
    grid: { left: 40, right: 20, top: 20, bottom: 30 },
    tooltip: { trigger: 'axis' },
    xAxis: { type: 'category', data: list.map((c: any) => c.name), axisLabel: { fontSize: 11 } },
    yAxis: { type: 'value' },
    series: [
      {
        type: 'bar',
        barWidth: 30,
        data: list.map((c: any) => c.total),
        itemStyle: { color: '#4a90c8', borderRadius: [3, 3, 0, 0] },
        label: { show: true, position: 'top', fontSize: 11 },
      },
    ],
  }
})

onMounted(async () => {
  data.value = await dashboardApi.summary()
})
</script>

<style scoped>
.dash {
  overflow-y: auto;
}

.panel {
  padding: 12px 14px 6px;
  margin-bottom: 12px;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 6px;
}
</style>
