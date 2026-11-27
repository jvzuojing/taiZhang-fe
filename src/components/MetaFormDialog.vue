<template>
  <el-dialog
    :model-value="visible"
    :title="title"
    width="920px"
    top="5vh"
    append-to-body
    destroy-on-close
    @update:model-value="$emit('update:visible', $event)"
  >
    <el-form :model="model" label-width="130px" label-position="right" size="default">
      <el-row :gutter="16">
        <el-col v-for="col in formColumns" :key="col.key" :span="col.type === 'longtext' ? 24 : 12">
          <el-form-item :label="col.label">
            <el-select
              v-if="col.type === 'select'"
              v-model="model[col.key]"
              clearable
              filterable
              allow-create
              default-first-option
              :placeholder="`请选择或输入${col.label}`"
              style="width: 100%"
            >
              <el-option v-for="o in col.options || []" :key="o" :label="o" :value="o" />
            </el-select>
            <el-input
              v-else-if="col.type === 'longtext'"
              v-model="model[col.key]"
              type="textarea"
              :rows="4"
              :placeholder="longTextPlaceholder(col)"
            />
            <el-input
              v-else-if="col.type === 'number'"
              v-model="model[col.key]"
              clearable
              :placeholder="`请输入${col.label}`"
            />
            <el-input v-else v-model="model[col.key]" clearable :placeholder="`请输入${col.label}`" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>

    <div v-if="meta?.module === 'dws'" class="child-block">
      <div class="child-head">
        <span class="panel-title">{{ meta?.childrenLabel || '字段明细' }}</span>
        <el-button size="small" type="primary" plain :icon="Plus" @click="addField">添加字段</el-button>
      </div>
      <el-table :data="model.fields" size="small" border max-height="320" empty-text="暂无字段明细">
        <el-table-column type="index" label="#" width="46" />
        <el-table-column label="字段英文名" min-width="140">
          <template #default="{ row }"><el-input v-model="row.fieldName" size="small" /></template>
        </el-table-column>
        <el-table-column label="中文描述" min-width="140">
          <template #default="{ row }"><el-input v-model="row.fieldCn" size="small" /></template>
        </el-table-column>
        <el-table-column label="属性特点" min-width="120">
          <template #default="{ row }"><el-input v-model="row.attrFeature" size="small" /></template>
        </el-table-column>
        <el-table-column label="属性推荐算法" min-width="140">
          <template #default="{ row }"><el-input v-model="row.recommendAlgo" size="small" /></template>
        </el-table-column>
        <el-table-column label="解决策略" min-width="140">
          <template #default="{ row }"><el-input v-model="row.solution" size="small" /></template>
        </el-table-column>
        <el-table-column label="公安核验数据校验" min-width="150">
          <template #default="{ row }"><el-input v-model="row.policeCheck" size="small" /></template>
        </el-table-column>
        <el-table-column label="操作" width="70" fixed="right">
          <template #default="{ $index }">
            <el-button link type="danger" size="small" @click="model.fields.splice($index, 1)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <el-form-item v-if="meta?.module === 'access'" label="字段明细预览" label-width="130px">
      <div class="field-preview">
        <el-tag v-for="(f, i) in accessFields" :key="i" size="small" type="info" class="field-tag">{{ f }}</el-tag>
        <span v-if="!accessFields.length" class="no-data">上方「表字段」按逗号分隔填写后自动拆分</span>
      </div>
    </el-form-item>

    <template #footer>
      <el-button @click="$emit('update:visible', false)">取 消</el-button>
      <el-button type="primary" :loading="saving" @click="$emit('submit')">保 存</el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import type { LedgerColumn, LedgerMeta } from '@/api/types'

const props = defineProps<{
  visible: boolean
  meta: LedgerMeta | null
  model: Record<string, any>
  title: string
  saving?: boolean
}>()

defineEmits<{ 'update:visible': [boolean]; submit: [] }>()

const EXCLUDE = ['fieldCount', 'fields']

const formColumns = computed<LedgerColumn[]>(
  () => (props.meta?.columns || []).filter((c) => !EXCLUDE.includes(c.key)),
)

const accessFields = computed<string[]>(() => {
  const text = props.model?.fieldsText
  if (!text) return []
  return String(text)
    .split(/[，,、;；\n\r\t]+/)
    .map((s) => s.replace(/^\s*\d+\s*[.。]?\s*/, '').trim())
    .filter(Boolean)
})

function longTextPlaceholder(col: LedgerColumn): string {
  if (col.key === 'fieldsText') {
    return '多个字段用中文逗号或换行分隔，保存后会自动拆分为字段明细行（用于字段反查）'
  }
  return `请输入${col.label}`
}

function addField() {
  if (!props.model.fields) props.model.fields = []
  props.model.fields.push({
    fieldName: '',
    fieldCn: '',
    attrFeature: '',
    recommendAlgo: '',
    solution: '',
    policeCheck: '',
  })
}
</script>

<style scoped>
.child-block {
  margin-top: 4px;
  border-top: 1px dashed var(--gov-border);
  padding-top: 14px;
}

.child-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.field-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  max-height: 90px;
  overflow-y: auto;
}

.field-tag {
  margin: 0;
}
</style>
