<template>
  <div class="page-container">
    <div class="page-card toolbar-card">
      <div class="toolbar">
        <el-radio-group v-model="module" @change="results = []">
          <el-radio-button value="access">字段 → 接入表</el-radio-button>
          <el-radio-button value="dws">字段 → 汇总表(DWS)</el-radio-button>
        </el-radio-group>
        <el-input
          v-model="fieldName"
          placeholder="输入字段英文名或中文描述，回车查询"
          clearable
          style="width: 320px"
          :prefix-icon="Search"
          @keyup.enter="doSearch"
          @clear="results = []"
        />
        <el-button type="primary" :icon="Search" :loading="loading" @click="doSearch">查询</el-button>
        <span class="tip">用于排查某个字段的来源与去向，支撑血缘追踪与口径核对</span>
      </div>
    </div>

    <div class="page-card table-card">
      <div class="table-wrap">
        <el-table v-loading="loading" :data="results" border size="small" height="100%" empty-text="输入字段名后查询">
          <el-table-column type="index" label="#" width="60" />
          <el-table-column prop="fieldName" :label="module === 'access' ? '字段名' : '字段英文名'" min-width="200" />
          <template v-if="module === 'access'">
            <el-table-column prop="sourceTable" label="所属接入表（原始表名）" min-width="220" show-overflow-tooltip />
            <el-table-column prop="tableComment" label="表注释" min-width="200" show-overflow-tooltip />
            <el-table-column prop="sourceDept" label="来源部门" min-width="180" show-overflow-tooltip />
            <el-table-column prop="owner" label="责任人" width="110" />
          </template>
          <template v-else>
            <el-table-column prop="fieldCn" label="中文描述" min-width="180" show-overflow-tooltip />
            <el-table-column prop="dwsCn" label="DWS表中文名" min-width="200" show-overflow-tooltip />
            <el-table-column prop="dwsEn" label="DWS表英文名" min-width="220" show-overflow-tooltip />
          </template>
          <el-table-column label="操作" width="100" fixed="right">
            <template #default="{ row }">
              <el-button link type="primary" @click="goDetail(row)">查看台账</el-button>
            </template>
          </el-table-column>
        </el-table>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import { ledgerApi } from '@/api'

const router = useRouter()
const module = ref('access')
const fieldName = ref('')
const loading = ref(false)
const results = ref<any[]>([])

async function doSearch() {
  const kw = fieldName.value.trim()
  if (!kw) {
    ElMessage.warning('请输入字段名')
    return
  }
  loading.value = true
  try {
    results.value = await ledgerApi.fieldSearch(module.value, kw)
    if (!results.value.length) ElMessage.info('未找到匹配的字段')
  } finally {
    loading.value = false
  }
}

function goDetail(row: any) {
  router.push(`/ledger/${module.value}/${row.ledgerId}`)
}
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

.tip {
  color: #90a0b5;
  font-size: 12px;
}
</style>
