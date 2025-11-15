<template>
  <div class="callback-container">
    <el-card class="callback-card">
      <div class="loading-content">
        <el-icon class="loading-icon" :size="60"><Loading /></el-icon>
        <h2>正在处理登录...</h2>
        <p>{{ message }}</p>
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Loading } from '@element-plus/icons-vue'
import { handleCallback } from '@/api/auth'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()
const message = ref('正在验证授权...')

onMounted(async () => {
  // 检查是否从后端重定向过来（带 token 参数）
  const token = route.query.token
  const userId = route.query.user_id
  const username = route.query.username
  const linuxdoId = route.query.linuxdo_id
  const githubId = route.query.github_id
  const avatarUrl = route.query.avatar_url
  const role = route.query.role  // 获取 role 参数
  const loginType = githubId ? 'github' : 'linuxdo'
  
  if (token && userId && username) {
    // 直接使用 URL 参数中的信息
    try {
      message.value = '登录成功，正在跳转...'
      
      // 保存认证信息（包含 role）
      userStore.setAuth({
        access_token: token,
        token_type: 'bearer',
        user: {
          id: parseInt(userId),
          username: username,
          linuxdo_id: linuxdoId,
          github_id: githubId,
          avatar_url: avatarUrl || null,
          role: role ? parseInt(role) : 1,  // 添加 role 字段
          login_type: loginType
        }
      })
      
      ElMessage.success('登录成功')
      
      setTimeout(() => {
        router.push('/home')
      }, 500)
    } catch (error) {
      ElMessage.error('登录失败')
      setTimeout(() => {
        router.push('/')
      }, 1500)
    }
    return
  }
  
  // 旧的处理方式（如果前端直接调用后端 API）
  const code = route.query.code
  
  if (!code) {
    ElMessage.error('授权码缺失')
    router.push('/login')
    return
  }
  
  try {
    message.value = '正在获取用户信息...'
    const response = await handleCallback(code)
    
    // 保存认证信息
    userStore.setAuth(response)
    
    message.value = '登录成功，即将跳转...'
    ElMessage.success('登录成功')
    
    setTimeout(() => {
      router.push('/dashboard')
    }, 500)
  } catch (error) {
    ElMessage.error('登录失败，请重试')
    setTimeout(() => {
      router.push('/login')
    }, 1500)
  }
})
</script>

<style scoped>
.callback-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
}

.callback-card {
  max-width: 400px;
  width: 100%;
  border-radius: 12px;
}

.loading-content {
  text-align: center;
  padding: 2rem 0;
}

.loading-icon {
  color: #409eff;
  margin-bottom: 1rem;
  animation: spin 1s linear infinite;
}

@keyframes spin {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}

.loading-content h2 {
  margin-bottom: 0.5rem;
  color: #333;
}

.loading-content p {
  color: #666;
}
</style>
