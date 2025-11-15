/**
 * 成就WebSocket管理器
 */
class AchievementWebSocket {
  constructor() {
    this.ws = null
    this.userId = null
    this.token = null
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 5
    this.reconnectDelay = 3000
    this.listeners = new Map()
    this.isConnecting = false
    this.shouldReconnect = true
  }

  /**
   * 连接WebSocket
   * @param {number} userId - 用户ID
   * @param {string} token - 认证Token
   */
  connect(userId, token) {
    if (!token) {
      console.warn('缺少认证 token，无法建立成就 WebSocket 连接')
      return
    }

    if (this.isConnecting || (this.ws && this.ws.readyState === WebSocket.OPEN)) {
      console.log('WebSocket already connecting or connected')
      return
    }

    this.userId = userId
    this.token = token
    this.isConnecting = true

    const wsUrl = this._getWebSocketUrl()
    console.log('Connecting to:', wsUrl)

    try {
      this.ws = new WebSocket(wsUrl)
      this._setupEventHandlers()
    } catch (error) {
      console.error('Failed to create WebSocket:', error)
      this.isConnecting = false
      this._attemptReconnect()
    }
  }

  /**
   * 获取WebSocket URL
   */
  _getWebSocketUrl() {
    // 开发环境：使用后端服务器地址
    // 生产环境：使用当前域名
    const isDev = import.meta.env.DEV
    
    let wsUrl
    if (isDev) {
      // 开发环境直接连接到后端
      wsUrl = 'ws://127.0.0.1:8000'
    } else {
      // 生产环境使用当前域名
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
      const host = window.location.host
      wsUrl = `${protocol}//${host}`
    }
    
    // 注意：WebSocket路由在 /api 前缀下
    return `${wsUrl}/api/ws/achievements?token=${this.token}`
  }

  /**
   * 设置事件处理器
   */
  _setupEventHandlers() {
    this.ws.onopen = () => {
      console.log('✅ Achievement WebSocket connected')
      this.isConnecting = false
      this.reconnectAttempts = 0
      this.emit('connected', { userId: this.userId })
    }

    this.ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data)
        this._handleMessage(message)
      } catch (error) {
        console.error('Failed to parse message:', error)
      }
    }

    this.ws.onerror = (error) => {
      console.error('❌ WebSocket error:', error)
      this.isConnecting = false
      this.emit('error', error)
    }

    this.ws.onclose = (event) => {
      console.log('❌ WebSocket closed:', event.code, event.reason)
      this.isConnecting = false
      this.emit('closed', event)
      
      if (this.shouldReconnect) {
        this._attemptReconnect()
      }
    }
  }

  /**
   * 处理接收到的消息
   */
  _handleMessage(message) {
    const { type, data } = message

    switch (type) {
      case 'connected':
        console.log('Connected:', message)
        break

      case 'achievement_unlocked':
        console.log('🏆 Achievement unlocked:', data)
        this.emit('achievement_unlocked', data)
        break

      case 'achievement_progress':
        console.log('📊 Progress update:', data)
        this.emit('progress_update', data)
        break

      case 'ping':
        // 响应心跳
        this._send('pong')
        break

      default:
        console.log('Unknown message type:', type, message)
    }
  }

  /**
   * 发送消息
   */
  _send(data) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(typeof data === 'string' ? data : JSON.stringify(data))
    }
  }

  /**
   * 尝试重连
   */
  _attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error('❌ Max reconnect attempts reached')
      this.emit('reconnect_failed')
      return
    }

    this.reconnectAttempts++
    const delay = this.reconnectDelay * this.reconnectAttempts

    console.log(`🔄 Reconnecting in ${delay}ms... Attempt ${this.reconnectAttempts}`)
    this.emit('reconnecting', { attempt: this.reconnectAttempts, delay })

    setTimeout(() => {
      if (this.userId && this.shouldReconnect) {
        this.connect(this.userId, this.token)
      }
    }, delay)
  }

  /**
   * 监听事件
   * @param {string} event - 事件名称
   * @param {function} callback - 回调函数
   */
  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, [])
    }
    this.listeners.get(event).push(callback)
  }

  /**
   * 移除事件监听
   */
  off(event, callback) {
    if (!this.listeners.has(event)) return

    const callbacks = this.listeners.get(event)
    const index = callbacks.indexOf(callback)
    if (index > -1) {
      callbacks.splice(index, 1)
    }
  }

  /**
   * 触发事件
   */
  emit(event, data) {
    const callbacks = this.listeners.get(event) || []
    callbacks.forEach(callback => {
      try {
        callback(data)
      } catch (error) {
        console.error(`Error in ${event} callback:`, error)
      }
    })
  }

  /**
   * 断开连接
   */
  disconnect() {
    this.shouldReconnect = false
    
    if (this.ws) {
      this.ws.close()
      this.ws = null
    }
    
    this.userId = null
    this.token = null
    this.reconnectAttempts = 0
  }

  /**
   * 获取连接状态
   */
  get readyState() {
    return this.ws ? this.ws.readyState : WebSocket.CLOSED
  }

  /**
   * 是否已连接
   */
  get isConnected() {
    return this.ws && this.ws.readyState === WebSocket.OPEN
  }
}

// 导出单例
export default new AchievementWebSocket()
