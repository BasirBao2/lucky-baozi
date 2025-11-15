import { ref, onMounted, onUnmounted, watch } from 'vue'
import achievementWebSocket from '@/api/websocket'
import { useUserStore } from '@/stores/user'

/**
 * 成就通知Hook
 * 管理WebSocket连接和通知展示
 */
export function useAchievementNotify() {
  const userStore = useUserStore()
  const notifications = ref([])
  const isConnected = ref(false)

  /**
   * 连接WebSocket
   */
  const connect = () => {
    const user = userStore.user || userStore.currentUser
    
    if (!user?.id) {
      console.log('⏳ User not logged in yet, will connect when logged in')
      return
    }

    console.log('🔌 Connecting achievement WebSocket for user:', user.id)
    
    // 连接WebSocket
    const authToken = userStore.token
    if (!authToken) {
      console.warn('未找到登录 token，跳过 WebSocket 连接')
      return
    }

    achievementWebSocket.connect(user.id, authToken)

    // 监听连接成功
    achievementWebSocket.on('connected', () => {
      console.log('✅ Achievement notification connected')
      isConnected.value = true
    })

    // 监听成就解锁
    achievementWebSocket.on('achievement_unlocked', (data) => {
      showNotification(data)
    })

    // 监听连接关闭
    achievementWebSocket.on('closed', () => {
      isConnected.value = false
    })

    // 监听重连
    achievementWebSocket.on('reconnecting', ({ attempt }) => {
      console.log(`🔄 Reconnecting... Attempt ${attempt}`)
    })

    // 监听错误
    achievementWebSocket.on('error', (error) => {
      console.error('WebSocket error:', error)
    })
  }

  /**
   * 显示通知
   */
  const showNotification = (achievement) => {
    const notification = {
      id: Date.now() + Math.random(),
      ...achievement,
      timestamp: new Date()
    }

    // 添加到通知队列
    notifications.value.push(notification)

    // 5秒后自动移除
    setTimeout(() => {
      removeNotification(notification.id)
    }, 5000)
  }

  /**
   * 移除通知
   */
  const removeNotification = (id) => {
    const index = notifications.value.findIndex(n => n.id === id)
    if (index > -1) {
      notifications.value.splice(index, 1)
    }
  }

  /**
   * 断开连接
   */
  const disconnect = () => {
    achievementWebSocket.disconnect()
    isConnected.value = false
  }

  // 监听用户状态变化
  watch(() => userStore.user, (newUser) => {
    if (newUser && newUser.id && !isConnected.value) {
      console.log('👤 User logged in, connecting WebSocket...')
      connect()
    } else if (!newUser && isConnected.value) {
      console.log('👋 User logged out, disconnecting WebSocket...')
      disconnect()
    }
  }, { immediate: true })

  // 组件挂载时连接
  onMounted(() => {
    // 如果用户已登录，立即连接
    if (userStore.user && userStore.user.id) {
      connect()
    }
  })

  // 组件卸载时断开
  onUnmounted(() => {
    disconnect()
  })

  return {
    notifications,
    isConnected,
    connect,
    disconnect,
    removeNotification,
    showNotification
  }
}
