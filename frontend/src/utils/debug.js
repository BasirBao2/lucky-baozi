/**
 * 前端调试工具
 */

// 打印用户信息
export function debugUserInfo() {
  const token = localStorage.getItem('token')
  const user = localStorage.getItem('user')
  
  console.group('📊 用户信息调试')
  console.log('Token:', token ? '✓ 已设置' : '✗ 未设置')
  console.log('Token 长度:', token?.length || 0)
  
  if (user) {
    try {
      const userObj = JSON.parse(user)
      console.log('用户数据:', userObj)
    } catch (e) {
      console.error('用户数据解析失败:', e)
    }
  } else {
    console.log('用户数据: ✗ 未设置')
  }
  console.groupEnd()
}

// 测试 API 连接
export async function testApiConnection() {
  const baseURL = import.meta.env.VITE_API_BASE_URL || '/api'
  
  console.group('🔌 API 连接测试')
  console.log('API Base URL:', baseURL)
  
  try {
    const response = await fetch(`${baseURL.replace('/api', '')}/health`)
    const data = await response.json()
    console.log('健康检查:', response.ok ? '✓ 正常' : '✗ 异常')
    console.log('响应数据:', data)
  } catch (error) {
    console.error('连接失败:', error.message)
  }
  
  console.groupEnd()
}

// 测试仪表盘 API
export async function testDashboardAPI() {
  const token = localStorage.getItem('token')
  
  if (!token) {
    console.error('未登录，无法测试')
    return
  }
  
  console.group('📈 Dashboard API 测试')
  
  try {
    const response = await fetch('http://localhost:8000/api/leaderboard/dashboard', {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    })
    
    console.log('状态码:', response.status)
    
    if (response.ok) {
      const data = await response.json()
      console.log('✓ 数据获取成功')
      console.log('余额:', data.balance)
      console.log('签到数据:', data.sign)
      console.log('抽奖数据:', data.lottery)
      console.log('排行榜:', data.leaderboard)
    } else {
      const error = await response.text()
      console.error('✗ 请求失败:', error)
    }
  } catch (error) {
    console.error('✗ 请求异常:', error)
  }
  
  console.groupEnd()
}

// 在浏览器控制台暴露调试函数
if (typeof window !== 'undefined') {
  window.debugUser = debugUserInfo
  window.testAPI = testApiConnection
  window.testDashboard = testDashboardAPI
  
  console.log('💡 调试工具已加载，可以在控制台使用：')
  console.log('  debugUser() - 查看用户信息')
  console.log('  testAPI() - 测试 API 连接')
  console.log('  testDashboard() - 测试仪表盘 API')
}
