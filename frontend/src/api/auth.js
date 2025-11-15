import request from './request'

/**
 * 获取 OAuth2 登录地址
 */
export function getLoginUrl(provider = 'linuxdo') {
  return request.get('/auth/login', {
    params: { provider }
  })
}

/**
 * 获取绑定第三方账号的 OAuth2 授权地址
 */
export function getBindUrl(provider) {
  return request.get('/auth/bind-url', {
    params: { provider }
  })
}

/**
 * 获取 GitHub 登录地址（便捷方法）
 */
export function getGitHubLoginUrl() {
  return getLoginUrl('github')
}

/**
 * OAuth2 回调处理
 */
export function handleCallback(code) {
  return request.get('/auth/callback', {
    params: { code }
  })
}

/**
 * 获取当前用户信息
 */
export function getCurrentUser() {
  return request.get('/auth/me')
}

/**
 * 登出
 */
export function logout() {
  return request.post('/auth/logout')
}

/**
 * 密码登录
 */
export function loginWithPassword(data) {
  return request.post('/auth/login/password', data)
}

/**
 * 用户注册
 */
export function register(data) {
  return request.post('/auth/register', data)
}
