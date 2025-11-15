import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'

// 规范化 API 基础地址，防止 "api"（缺少前导斜杠）导致相对路径请求从而 404
function normalizeBaseURL(url) {
  const fallback = '/api'
  if (!url || typeof url !== 'string') return fallback
  const u = url.trim()
  // 完整 http(s) 地址直接返回（去掉结尾多余斜杠）
  if (/^https?:\/\//i.test(u)) return u.replace(/\/+$/, '')
  // 以斜杠开头的相对根路径：/api 或 /v1 等
  if (u.startsWith('/')) return u.replace(/\/+$/, '') || fallback
  // 其余情况（如 'api'、'v1'），补齐前导斜杠，避免变成相对路径
  return ('/' + u).replace(/\/+$/, '')
}

const BASE_URL = normalizeBaseURL(import.meta.env.VITE_API_BASE_URL)

const request = axios.create({
  baseURL: BASE_URL,
  // 放宽默认超时，避免偶发代理抖动导致 Network Error 误报
  timeout: 20000
})

// 管理员API专用请求，使用更长的超时时间
const adminRequest = axios.create({
  baseURL: BASE_URL,
  timeout: 60000 // 60秒超时，管理员操作通常涉及复杂的查询
})

// 为管理员请求添加相同的拦截器
adminRequest.interceptors.request.use(
  (config) => {
    const userToken = localStorage.getItem('token')
    if (userToken) {
      config.headers.Authorization = `Bearer ${userToken}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

adminRequest.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const url = error?.config?.url || ''
    if (error.response) {
      const { status, data } = error.response
      if (status === 401) {
        ElMessage.error('登录已过期，请重新登录')
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        router.push('/login')
      } else if (status === 403) {
        const msg = data?.detail || data?.message || '权限不足'
        ElMessage.error(msg)
      } else if (status >= 500) {
        ElMessage.error('服务器错误，请稍后重试')
      } else {
        const message = data?.message || data?.detail || '请求失败'
        ElMessage.error(message)
      }
    } else if (error.request) {
      ElMessage.error(`网络错误：${url || '接口不可达'}`)
    } else {
      ElMessage.error('请求配置错误')
    }
    return Promise.reject(error)
  }
)

// 请求拦截器
request.interceptors.request.use(
  (config) => {
    // 所有 API（包括管理员 API）都使用用户 token
    const userToken = localStorage.getItem('token')

    if (userToken) {
      config.headers.Authorization = `Bearer ${userToken}`
    }

    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
request.interceptors.response.use(
  (response) => {
    return response.data
  },
  (error) => {
    const url = error?.config?.url || ''

    // 对特定接口的错误静默处理，避免干扰主流程提示
    const silentPatterns = [
      '/api/donate/gptload/task-status',
      '/api/system/user-approval/statistics',
      '/favicon.ico'
    ]
    const isSilent = silentPatterns.some(p => url.includes(p))

    if (error.response) {
      const { status, data } = error.response

      if (status === 401) {
        ElMessage.error('登录已过期，请重新登录')
        localStorage.removeItem('token')
        localStorage.removeItem('user')
        router.push('/login')
      } else if (status === 403) {
        const msg = data?.detail || data?.message || '权限不足'
        !isSilent && ElMessage.error(msg)
      } else if (status === 404) {
        !isSilent && ElMessage.error('请求的资源不存在')
      } else if (status >= 500) {
        !isSilent && ElMessage.error('服务器错误，请稍后重试')
      } else {
        const message = data?.message || data?.detail || '请求失败'
        !isSilent && ElMessage.error(message)
      }
    } else if (error.request) {
      // 包含 URL，便于定位是哪条请求触发 Network Error
      !isSilent && ElMessage.error(`网络错误：${url || '接口不可达'}`)
    } else {
      !isSilent && ElMessage.error('请求配置错误')
    }

    return Promise.reject(error)
  }
)

export default request
export { adminRequest }
