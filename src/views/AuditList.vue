<template>
  <div class="page-container">
    <div class="page-card toolbar-card">
      <div class="toolbar">
        <el-select v-model="query.module" placeholder="所属模块" clearable style="width: 170px" @change="search">
          <el-option v-for="m in moduleOptions" :key="m.module" :label="m.name" :value="m.module" />
        </el-select>
        <el-select v-model="query.action" placeholder="操作类型" clearable style="width: 130px" @change="search">
          <el-option label="新增" value="CREATE" />
          <el-option label="修改" value="UPDATE" />
          <el-option label="删除" value="DELETE" />
        </el-select>
        <el-input v-model="query.operatorName" placeholder="操作人" clearable style="width: 140px" @keyup.enter="search" @clear="search" />
        <el-input
          v-model="query.keyword"
          placeholder="对象/字段/变更内容"
          clearable
          style="width: 220px"
          :prefix-icon="Search"
          @keyup.enter="search"
          @clear="search"
        />
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          value-format="YYYY-MM-DD"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          style="width: 260px"
          @change="onDateChange"
        />
        <el-button type="primary" :icon="Search" @click="search">查询</el-button>
        <el-button :icon="Refresh" @click="reset">重置</el-button>
      </div>
    </div>

    <div class="page-card table-card">
      <div class="table-wrap">
        <el-table v-loading="loading" :data="list" border stripe size="small" height="100%" empty-text="暂无变更记录">
          <el-table-column label="变更时间" width="160" fixed>
            <template #default="{ row }">{{ fmtDateTime(row.createdAt) }}</template>
          </el-table-column>
          <el-table-column prop="moduleName" label="所属模块" width="140" />
          <el-table-column label="操作类型" width="100">
            <template #default="{ row }">
              <el-tag size="small" :type="actionTagType(row.action)">{{ ACTION_LABEL[row.action] }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="entityLabel" label="操作对象" min-width="200" show-overflow-tooltip />
          <el-table-column prop="fieldLabel" label="变更字段" min-width="150" />
          <el-table-column label="变更前" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="old">{{ row.oldValue || '-' }}</span>
            </template>
          </el-table-column>
          <el-table-column label="变更后" min-width="200" show-overflow-tooltip>
            <template #default="{ row }">
              <span class="new">{{ row.newValue || '-' }}</span>
            </template>
          </el-table-column>
          <el-table-column prop="operatorName" label="操作人" width="110" />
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
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { Refresh, Search } from '@element-plus/icons-vue'
import { auditApi } from '@/api'
import { useLedgers } from '@/composables/useMeta'
import { ACTION_LABEL, actionTagType, fmtDateTime } from '@/utils/format'

const { ledgers, load: loadLedgers } = useLedgers()

const moduleOptions = computed(() => [
  ...ledgers.value.map((m) => ({ module: m.module, name: m.name })),
  { module: 'issue', name: '问题清单' },
])

const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const dateRange = ref<[string, string] | null>(null)

const query = reactive<Record<string, any>>({
  page: 1,
  pageSize: 20,
  module: '',
  action: '',
  operatorName: '',
  keyword: '',
  startDate: '',
  endDate: '',
})

function onDateChange(v: any) {
  query.startDate = v?.[0] || ''
  query.endDate = v?.[1] || ''
  search()
}

async function load() {
  loading.value = true
  try {
    const res = await auditApi.page(query)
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
  dateRange.value = null
  ;['module', 'action', 'operatorName', 'keyword', 'startDate', 'endDate'].forEach((k) => (query[k] = ''))
  query.page = 1
  load()
}

onMounted(async () => {
  await loadLedgers()
  load()
})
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

.old {
  color: #b25a5a;
}

.new {
  color: #2b7a4b;
}
</style>
