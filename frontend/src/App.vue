<template>
  <div id="app" class="app-container">
    <router-view />
    
    <!-- 成就通知容器 -->
    <div class="achievement-notifications">
      <AchievementToast
        v-for="notification in notifications"
        :key="notification.id"
        :achievement="notification"
        @close="removeNotification(notification.id)"
        @click="onClickNotification"
      />
    </div>
  </div>
</template>

<script setup>
import { onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { useAchievementNotify } from '@/composables/useAchievementNotify'
import AchievementToast from '@/components/achievements/AchievementToast.vue'
import { ElMessage } from 'element-plus'

const router = useRouter()
const userStore = useUserStore()
const { notifications, removeNotification } = useAchievementNotify()

const onClickNotification = (achievement) => {
  // 点击通知跳转到成就页面
  router.push('/achievements')
}

// 监听用户数据不匹配事件
const handleUserDataMismatch = (event) => {
  console.error('⚠️⚠️⚠️ 检测到严重的用户数据混淆！', event.detail)
  
  ElMessage({
    type: 'error',
    message: '检测到账号异常，请重新登录',
    duration: 5000,
    showClose: true
  })
  
  // 强制跳转到登录页
  setTimeout(() => {
    window.location.href = '/login'
  }, 2000)
}

onMounted(() => {
  // 启用诊断工具（仅开发环境）
  import('@/utils/userDiagnostic').then(({ enableDebugMode }) => {
    enableDebugMode()
  })
  
  // 监听用户数据混淆事件
  window.addEventListener('userDataMismatch', handleUserDataMismatch)
  
  // 尝试从 localStorage 恢复用户状态
  userStore.initAuth()
})
</script>

<style>
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html,
body {
  min-height: 100%;
  overflow-x: hidden;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial,
    sans-serif;
}

#app {
  min-height: 100vh;
  overflow-x: hidden;
}

.app-container {
  min-height: 100vh;
  overflow-x: hidden;
  background: #f5f5f5;
}

.achievement-notifications {
  position: fixed;
  top: 20px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  pointer-events: none;
}

.achievement-notifications > * {
  pointer-events: auto;
}
</style>
