/**
 * 用户数据诊断工具
 * 
 * 用于检测和预防用户数据混淆问题
 */

/**
 * 检查 localStorage 中的用户数据完整性
 */
export function checkLocalStorageIntegrity() {
  const token = localStorage.getItem('token')
  const user = localStorage.getItem('user')
  
  const report = {
    timestamp: new Date().toISOString(),
    hasToken: !!token,
    hasUser: !!user,
    issues: []
  }
  
  if (token && !user) {
    report.issues.push({
      severity: 'high',
      message: 'Token 存在但用户信息缺失'
    })
  }
  
  if (!token && user) {
    report.issues.push({
      severity: 'high',
      message: '用户信息存在但 Token 缺失'
    })
  }
  
  if (user) {
    try {
      const userData = JSON.parse(user)
      if (!userData.id || !userData.username) {
        report.issues.push({
          severity: 'high',
          message: '用户数据不完整',
          data: userData
        })
      }
      report.userData = {
        id: userData.id,
        username: userData.username,
        linuxdo_id: userData.linuxdo_id
      }
    } catch (e) {
      report.issues.push({
        severity: 'critical',
        message: '用户数据格式错误，无法解析',
        error: e.message
      })
    }
  }
  
  return report
}

/**
 * 验证 Token 中的用户信息与缓存是否一致
 * @param {string} token - JWT Token
 * @returns {Object} 验证结果
 */
export function validateTokenUserMatch(token) {
  if (!token) {
    return {
      valid: false,
      message: 'Token 不存在'
    }
  }
  
  try {
    // 解析 JWT Token (不验证签名，仅读取 payload)
    const parts = token.split('.')
    if (parts.length !== 3) {
      return {
        valid: false,
        message: 'Token 格式错误'
      }
    }
    
    const payload = JSON.parse(atob(parts[1]))
    const tokenUserId = payload.user_id
    const tokenUsername = payload.username
    
    // 获取缓存的用户信息
    const cachedUser = localStorage.getItem('user')
    if (!cachedUser) {
      return {
        valid: false,
        message: '缓存用户信息不存在'
      }
    }
    
    const userData = JSON.parse(cachedUser)
    
    // 对比用户ID
    if (tokenUserId !== userData.id) {
      return {
        valid: false,
        message: 'Token 与缓存用户ID不匹配',
        tokenUserId,
        cachedUserId: userData.id,
        severity: 'critical'
      }
    }
    
    // 对比用户名
    if (tokenUsername && tokenUsername !== userData.username) {
      return {
        valid: false,
        message: 'Token 与缓存用户名不匹配',
        tokenUsername,
        cachedUsername: userData.username,
        severity: 'high'
      }
    }
    
    return {
      valid: true,
      message: 'Token 与缓存数据一致',
      userId: tokenUserId,
      username: tokenUsername
    }
  } catch (e) {
    return {
      valid: false,
      message: 'Token 解析失败',
      error: e.message
    }
  }
}

/**
 * 监控用户数据变化
 */
export class UserDataMonitor {
  constructor() {
    this.sessionId = this.generateSessionId()
    this.logs = []
    this.maxLogs = 100
  }
  
  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
  }
  
  log(event, data) {
    const logEntry = {
      sessionId: this.sessionId,
      timestamp: new Date().toISOString(),
      event,
      data: this.sanitizeData(data)
    }
    
    this.logs.push(logEntry)
    
    // 保持日志数量限制
    if (this.logs.length > this.maxLogs) {
      this.logs.shift()
    }
    
    // 输出到控制台
    console.log(`🔍 [UserMonitor] ${event}:`, data)
    
    // 检测异常
    this.detectAnomalies(logEntry)
  }
  
  sanitizeData(data) {
    // 移除敏感信息（如完整的 token）
    if (typeof data === 'object' && data !== null) {
      const sanitized = { ...data }
      if (sanitized.token) {
        sanitized.token = `${sanitized.token.substring(0, 10)}...`
      }
      if (sanitized.access_token) {
        sanitized.access_token = `${sanitized.access_token.substring(0, 10)}...`
      }
      return sanitized
    }
    return data
  }
  
  detectAnomalies(logEntry) {
    const { event, data } = logEntry
    
    // 检测用户切换
    if (event === 'auth_set' || event === 'user_login') {
      const prevLogs = this.logs.filter(l => 
        (l.event === 'auth_set' || l.event === 'user_login') && 
        l.timestamp !== logEntry.timestamp
      )
      
      if (prevLogs.length > 0) {
        const prevLog = prevLogs[prevLogs.length - 1]
        const prevUserId = prevLog.data?.user?.id || prevLog.data?.user_id
        const currentUserId = data?.user?.id || data?.user_id
        
        if (prevUserId && currentUserId && prevUserId !== currentUserId) {
          console.warn('⚠️⚠️⚠️ 检测到用户切换！', {
            previousUser: prevUserId,
            currentUser: currentUserId,
            timeDiff: new Date(logEntry.timestamp) - new Date(prevLog.timestamp)
          })
          
          // 可以在这里触发额外的安全措施
          this.onUserSwitch(prevUserId, currentUserId)
        }
      }
    }
    
    // 检测快速重复的认证请求
    if (event === 'auth_request') {
      const recentAuthRequests = this.logs.filter(l => 
        l.event === 'auth_request' &&
        (new Date(logEntry.timestamp) - new Date(l.timestamp)) < 1000
      )
      
      if (recentAuthRequests.length > 3) {
        console.warn('⚠️ 检测到异常频繁的认证请求', {
          count: recentAuthRequests.length,
          timeWindow: '1秒'
        })
      }
    }
  }
  
  onUserSwitch(prevUserId, currentUserId) {
    // 发送警告事件
    window.dispatchEvent(new CustomEvent('userSwitch', {
      detail: {
        previousUserId: prevUserId,
        currentUserId: currentUserId,
        timestamp: new Date().toISOString()
      }
    }))
  }
  
  getLogs(limit = 50) {
    return this.logs.slice(-limit)
  }
  
  exportLogs() {
    return JSON.stringify(this.logs, null, 2)
  }
  
  clear() {
    this.logs = []
  }
}

// 全局监控实例
export const userMonitor = new UserDataMonitor()

/**
 * 强制清除所有用户数据
 */
export function forceCleanUserData() {
  console.warn('🧹 强制清除所有用户数据...')
  
  // 清除 localStorage
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  
  // 清除 sessionStorage
  sessionStorage.clear()
  
  // 清除所有 cookies (可选)
  document.cookie.split(";").forEach(c => {
    document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/")
  })
  
  userMonitor.log('force_clean', { reason: '手动清除' })
  
  console.log('✅ 用户数据已清除')
}

/**
 * 安全设置用户认证信息
 * @param {Object} authData - 认证数据
 * @returns {boolean} 是否成功
 */
export function safeSetAuth(authData) {
  try {
    // 验证数据完整性
    if (!authData || !authData.access_token || !authData.user) {
      console.error('❌ 认证数据不完整', authData)
      return false
    }
    
    if (!authData.user.id || !authData.user.username) {
      console.error('❌ 用户信息不完整', authData.user)
      return false
    }
    
    // 检查是否存在旧数据
    const oldUser = localStorage.getItem('user')
    if (oldUser) {
      try {
        const oldUserData = JSON.parse(oldUser)
        if (oldUserData.id !== authData.user.id) {
          console.warn('⚠️ 检测到用户切换，清除旧数据', {
            old: oldUserData.id,
            new: authData.user.id
          })
          forceCleanUserData()
        }
      } catch (e) {
        console.error('解析旧用户数据失败', e)
      }
    }
    
    // 设置新数据
    localStorage.setItem('token', authData.access_token)
    localStorage.setItem('user', JSON.stringify(authData.user))
    
    userMonitor.log('auth_set', {
      user_id: authData.user.id,
      username: authData.user.username
    })
    
    // 验证写入
    const savedToken = localStorage.getItem('token')
    const savedUser = localStorage.getItem('user')
    
    if (savedToken !== authData.access_token) {
      console.error('❌ Token 写入验证失败')
      return false
    }
    
    const savedUserData = JSON.parse(savedUser)
    if (savedUserData.id !== authData.user.id) {
      console.error('❌ 用户数据写入验证失败')
      return false
    }
    
    console.log('✅ 认证数据设置成功', {
      user_id: authData.user.id,
      username: authData.user.username
    })
    
    return true
  } catch (e) {
    console.error('❌ 设置认证数据时出错', e)
    return false
  }
}

/**
 * 在开发环境下启用调试工具
 */
export function enableDebugMode() {
  if (import.meta.env.DEV) {
    // 暴露到全局，方便控制台调试
    window.__userDiagnostic = {
      checkIntegrity: checkLocalStorageIntegrity,
      validateToken: () => validateTokenUserMatch(localStorage.getItem('token')),
      monitor: userMonitor,
      forceClean: forceCleanUserData,
      exportLogs: () => userMonitor.exportLogs()
    }
    
    console.log('🔧 用户诊断工具已启用')
    console.log('💡 使用 window.__userDiagnostic 访问诊断工具')
    console.log('   - checkIntegrity(): 检查数据完整性')
    console.log('   - validateToken(): 验证 Token')
    console.log('   - monitor: 查看监控日志')
    console.log('   - forceClean(): 强制清除数据')
    console.log('   - exportLogs(): 导出日志')
  }
}
