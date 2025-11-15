/**
 * WebSocket 任务状态订阅 Composable
 * 
 * 用于实时接收后端推送的任务状态更新，替代轮询机制
 */
import { ref, onUnmounted } from 'vue'

export function useTaskWebSocket() {
  const ws = ref(null)
  const connected = ref(false)
  const taskStatus = ref(null)
  const error = ref(null)

  /**
   * 连接到指定任务的 WebSocket
   * @param {string} taskId - 任务ID
   * @param {Function} onStatusUpdate - 状态更新回调
   */
  const connect = (taskId, onStatusUpdate) => {
    if (!taskId) {
      return
    }

    // 构造 WebSocket URL
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = window.location.hostname
    const port = window.location.port || (protocol === 'wss:' ? '443' : '80')

    // 根据实际环境调整端口（开发环境通常是 8000）
    const wsPort = import.meta.env.DEV ? '8000' : port
    const wsUrl = `${protocol}//${host}:${wsPort}/api/donate/gptload/ws/task-status/${taskId}`

    try {
      ws.value = new WebSocket(wsUrl)

      ws.value.onopen = () => {
        connected.value = true
        error.value = null
        
        // 发送 ping 保持连接
        const pingInterval = setInterval(() => {
          if (ws.value?.readyState === WebSocket.OPEN) {
            ws.value.send('ping')
          } else {
            clearInterval(pingInterval)
          }
        }, 30000) // 每30秒 ping 一次
      }

      ws.value.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)

          if (data.type === 'connected') {
            return
          }

          taskStatus.value = data

          // 调用回调函数
          if (onStatusUpdate && typeof onStatusUpdate === 'function') {
            onStatusUpdate(data)
          }
        } catch (err) {
          // Silently ignore parse errors
        }
      }

      ws.value.onerror = (err) => {
        error.value = 'WebSocket 连接错误'
        connected.value = false
      }

      ws.value.onclose = (event) => {
        connected.value = false
      }
    } catch (err) {
      error.value = '无法创建 WebSocket 连接'
    }
  }

  /**
   * 关闭 WebSocket 连接
   */
  const disconnect = () => {
    if (ws.value) {
      ws.value.close(1000, 'Client disconnect')
      ws.value = null
      connected.value = false
      taskStatus.value = null
    }
  }

  // 组件卸载时自动关闭连接
  onUnmounted(() => {
    disconnect()
  })

  return {
    connect,
    disconnect,
    connected,
    taskStatus,
    error,
  }
}
