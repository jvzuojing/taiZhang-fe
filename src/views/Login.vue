<template>
  <div class="login-page">
    <div class="login-box">
      <div class="brand">
        <el-icon :size="34"><Coin /></el-icon>
        <h1>数据治理台账管理系统</h1>
        <p>数据接入 · 标准层 · 明细层 · 汇总层 · 主题层 全流程留痕管理</p>
      </div>
      <el-form ref="formRef" :model="form" :rules="rules" size="large" @keyup.enter="onSubmit">
        <el-form-item prop="username">
          <el-input v-model="form.username" placeholder="请输入用户名" :prefix-icon="User" clearable />
        </el-form-item>
        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="请输入密码"
            :prefix-icon="Lock"
            show-password
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" class="submit" :loading="loading" @click="onSubmit">登 录</el-button>
        </el-form-item>
      </el-form>
      <div class="tip">默认管理员账号：admin / admin123</div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, type FormInstance, type FormRules } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

const formRef = ref<FormInstance>()
const loading = ref(false)

const form = reactive({ username: '', password: '' })
const rules: FormRules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
}

async function onSubmit() {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    await userStore.login(form.username, form.password)
    ElMessage.success('登录成功')
    const redirect = (route.query.redirect as string) || '/dashboard'
    router.replace(redirect)
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.login-page {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #103a68 0%, #1b5fa8 55%, #2e7fc4 100%);
}

.login-box {
  width: 400px;
  background: #fff;
  border-radius: 8px;
  padding: 36px 34px 26px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.22);
}

.brand {
  text-align: center;
  color: #1b5fa8;
  margin-bottom: 26px;
}

.brand h1 {
  font-size: 20px;
  margin: 10px 0 6px;
  color: #1f2d3d;
}

.brand p {
  font-size: 12px;
  color: #90a0b5;
  margin: 0;
}

.submit {
  width: 100%;
}

.tip {
  text-align: center;
  font-size: 12px;
  color: #a4b0c0;
}
</style>
