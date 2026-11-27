<template>
  <div class="page-container profile">
    <el-row :gutter="12">
      <el-col :span="12">
        <div class="page-card panel">
          <div class="panel-head"><span class="panel-title">账号信息</span></div>
          <el-descriptions :column="1" border size="small">
            <el-descriptions-item label="用户名">{{ profile?.username || '-' }}</el-descriptions-item>
            <el-descriptions-item label="姓名">{{ profile?.realName || '-' }}</el-descriptions-item>
            <el-descriptions-item label="角色">
              <el-tag size="small" effect="plain">{{ ROLE_LABEL[profile?.role || ''] || profile?.role }}</el-tag>
            </el-descriptions-item>
            <el-descriptions-item label="部门">{{ profile?.dept || '-' }}</el-descriptions-item>
            <el-descriptions-item label="手机号">{{ profile?.phone || '-' }}</el-descriptions-item>
          </el-descriptions>
        </div>
      </el-col>
      <el-col :span="12">
        <div class="page-card panel">
          <div class="panel-head"><span class="panel-title">修改密码</span></div>
          <el-form ref="formRef" :model="form" :rules="rules" label-width="100px" style="max-width: 420px">
            <el-form-item label="原密码" prop="oldPassword">
              <el-input v-model="form.oldPassword" type="password" show-password />
            </el-form-item>
            <el-form-item label="新密码" prop="newPassword">
              <el-input v-model="form.newPassword" type="password" show-password />
            </el-form-item>
            <el-form-item label="确认新密码" prop="confirm">
              <el-input v-model="form.confirm" type="password" show-password />
            </el-form-item>
            <el-form-item>
              <el-button type="primary" :loading="saving" @click="onSubmit">保存修改</el-button>
            </el-form-item>
          </el-form>
        </div>
      </el-col>
    </el-row>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { authApi } from '@/api'
import { ROLE_LABEL } from '@/utils/format'
import { useUserStore } from '@/stores/user'

const userStore = useUserStore()
const profile = computed(() => userStore.profile)

const formRef = ref<FormInstance>()
const saving = ref(false)
const form = reactive({ oldPassword: '', newPassword: '', confirm: '' })

const rules: FormRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, message: '密码至少 6 位', trigger: 'blur' },
  ],
  confirm: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_r, v, cb) => (v === form.newPassword ? cb() : cb(new Error('两次输入的密码不一致'))),
      trigger: 'blur',
    },
  ],
}

async function onSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    await authApi.changePassword(form.oldPassword, form.newPassword)
    ElMessage.success('密码修改成功，请重新登录')
    userStore.logout()
    location.hash = '#/login'
  } finally {
    saving.value = false
  }
}
</script>

<style scoped>
.profile {
  overflow-y: auto;
}

.panel {
  padding: 12px 14px;
}

.panel-head {
  margin-bottom: 10px;
}
</style>
