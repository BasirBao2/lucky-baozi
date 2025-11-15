import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { getCurrentUser } from '@/api/auth'
import { userMonitor, validateTokenUserMatch } from '@/utils/userDiagnostic'

export const useUserStore = defineStore('user', () => {
  const token = ref(null)
  const user = ref(null)
  // 将余额视为 user 上的派生状态，避免双写
  // 确保返回数字类型，兼容后端返回的字符串
  const balance = computed(() => {
    const bal = user.value?.balance ?? 0
    return typeof bal === 'number' ? bal : parseFloat(bal) || 0
  })
  
  const isAuthenticated = computed(() => !!token.value && !!user.value)
  
  // 角色权限计算属性
  const isAdmin = computed(() => (user.value?.role ?? 0) >= 10)
  const isRoot = computed(() => (user.value?.role ?? 0) >= 100)
  
  // 初始化认证状态
  async function initAuth() {
    const savedToken = localStorage.getItem('token')
    const savedUser = localStorage.getItem('user')
    
    if (savedToken && savedUser) {
      try {
        const userData = JSON.parse(savedUser)
        
        // 🔥 安全检查1: 验证 Token 与用户数据的一致性
        const validation = validateTokenUserMatch(savedToken)
        if (!validation.valid) {
          console.error('⚠️ Token 验证失败:', validation.message)
          userMonitor.log('auth_init_failed', {
            reason: validation.message,
            severity: validation.severity
          })
          clearAuth()
          return
        }
        
        // 临时设置缓存数据（用于快速显示）
        token.value = savedToken
        user.value = userData
        userMonitor.log('auth_init', {
          user_id: userData.id,
          username: userData.username,
          source: 'cache'
        })
        
        // 🔥 安全检查2: 立即从后端验证用户身份
        try {
          const validUser = await getCurrentUser()
          
          // 验证返回的用户是否与缓存一致
          if (validUser.id !== userData.id) {
            console.error('⚠️⚠️⚠️ 严重错误: 后端返回的用户与缓存不一致!', {
              cached: userData.id,
              backend: validUser.id
            })
            userMonitor.log('user_mismatch', {
              cached_user_id: userData.id,
              backend_user_id: validUser.id,
              severity: 'critical'
            })
            
            // 强制清除缓存，防止数据混淆
            clearAuth()
            
            // 触发全局警告事件
            window.dispatchEvent(new CustomEvent('userDataMismatch', {
              detail: {
                cachedUserId: userData.id,
                backendUserId: validUser.id
              }
            }))
            
            return
          }
          
          // 更新为后端返回的最新数据（保留旧字段，如 role 等可能未返回的字段）
          user.value = { ...(user.value || {}), ...(validUser || {}) }
          localStorage.setItem('user', JSON.stringify(user.value))
          userMonitor.log('auth_verified', {
            user_id: validUser.id,
            username: validUser.username
          })
          
          // 获取最新余额
          try {
            const { getDashboardData } = await import('@/api/leaderboard')
            const dashboardData = await getDashboardData()
            if (dashboardData.balance !== undefined && user.value) {
              const newBalance = typeof dashboardData.balance === 'number' 
                ? dashboardData.balance 
                : parseFloat(dashboardData.balance) || 0
              user.value.balance = newBalance
              localStorage.setItem('user', JSON.stringify(user.value))
            }
          } catch (e) {
            console.warn('获取余额失败，使用缓存数据', e)
          }
        } catch (error) {
          console.error('验证用户身份失败:', error)
          userMonitor.log('auth_verification_failed', {
            error: error.message
          })
          
          // 如果是 401 错误，清除缓存
          if (error.response?.status === 401) {
            clearAuth()
          }
        }
      } catch (error) {
        console.error('初始化认证失败:', error)
        clearAuth()
      }
    }
  }
  
  // 设置认证信息
  function setAuth(authData) {
    // 🔥 数据完整性验证
    if (!authData || !authData.access_token || !authData.user) {
      console.error('❌ 认证数据不完整', authData)
      userMonitor.log('auth_set_failed', {
        reason: '数据不完整',
        hasToken: !!authData?.access_token,
        hasUser: !!authData?.user
      })
      return false
    }
    
    if (!authData.user.id || !authData.user.username) {
      console.error('❌ 用户信息不完整', authData.user)
      userMonitor.log('auth_set_failed', {
        reason: '用户信息不完整',
        user: authData.user
      })
      return false
    }
    
    // 🔥 检查是否存在旧数据（用户切换检测）
    const oldUser = localStorage.getItem('user')
    if (oldUser) {
      try {
        const oldUserData = JSON.parse(oldUser)
        if (oldUserData.id !== authData.user.id) {
          console.warn('⚠️ 检测到用户切换，清除旧数据', {
            old: oldUserData.id,
            new: authData.user.id
          })
          userMonitor.log('user_switch', {
            old_user_id: oldUserData.id,
            new_user_id: authData.user.id
          })
          clearAuth()
        }
      } catch (e) {
        console.error('解析旧用户数据失败', e)
      }
    }
    
    token.value = authData.access_token
    user.value = authData.user
    
    // 优先采用后端返回的余额；同时回写到 user 对象以便持久化
    const incomingBalance = authData.balance ?? authData.user?.balance ?? 0
    // 确保余额是数字类型
    if (user.value) {
      user.value.balance = typeof incomingBalance === 'number' ? incomingBalance : parseFloat(incomingBalance) || 0
    }
    
    localStorage.setItem('token', authData.access_token)
    localStorage.setItem('user', JSON.stringify(user.value))
    
    userMonitor.log('auth_set', {
      user_id: authData.user.id,
      username: authData.user.username,
      balance: user.value.balance
    })
    
    // 🔥 验证写入
    const savedToken = localStorage.getItem('token')
    const savedUser = localStorage.getItem('user')
    
    if (savedToken !== authData.access_token) {
      console.error('❌ Token 写入验证失败')
      return false
    }
    
    try {
      const savedUserData = JSON.parse(savedUser)
      if (savedUserData.id !== authData.user.id) {
        console.error('❌ 用户数据写入验证失败')
        return false
      }
    } catch (e) {
      console.error('❌ 验证写入的用户数据失败', e)
      return false
    }
    
    console.log('✅ 认证数据设置成功', {
      user_id: authData.user.id,
      username: authData.user.username
    })
    
    return true
  }
  
  // 更新余额
  function updateBalance(newBalance) {
    if (user.value) {
      // 确保余额是数字类型
      user.value.balance = typeof newBalance === 'number' ? newBalance : parseFloat(newBalance) || 0
      // 持久化到 localStorage，保证刷新后也能立即回显
      try { localStorage.setItem('user', JSON.stringify(user.value)) } catch (e) {}
    }
  }
  
  // 清除认证信息
  function clearAuth() {
    const oldUserId = user.value?.id
    const oldUsername = user.value?.username
    
    token.value = null
    user.value = null
    // 清空 user 即可，balance 为派生值
    
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    
    userMonitor.log('auth_clear', {
      old_user_id: oldUserId,
      old_username: oldUsername
    })
    
    console.log('🧹 认证信息已清除', { oldUserId, oldUsername })
  }
  
  // 刷新用户信息
  async function refreshUserInfo() {
    if (!token.value) return
    
    try {
      const userData = await getCurrentUser()
      user.value = { ...(user.value || {}), ...(userData || {}) }
      localStorage.setItem('user', JSON.stringify(user.value))
      
      // 余额需要从仪表盘API获取
      try {
        const { getDashboardData } = await import('@/api/leaderboard')
        const dashboardData = await getDashboardData()
        if (dashboardData.balance !== undefined && user.value) {
          // 确保余额是数字类型
          const newBalance = typeof dashboardData.balance === 'number' 
            ? dashboardData.balance 
            : parseFloat(dashboardData.balance) || 0
          user.value.balance = newBalance
          try { localStorage.setItem('user', JSON.stringify(user.value)) } catch (e) {}
        }
      } catch (e) {
        // 忽略余额获取失败
      }
    } catch (error) {
      // Silently handle error
    }
  }
  
  return {
    token,
    user,
    balance,
    isAuthenticated,
    isAdmin,
    isRoot,
    initAuth,
    setAuth,
    updateBalance,
    clearAuth,
    refreshUserInfo
  }
})
