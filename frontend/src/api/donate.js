import request from './request'

// 获取投喂配置（哪些方式已启用）
export const getDonateConfig = () => {
  return request.get('/donate/config')
}

// 获取 GeminiCli 默认配置
export const getGeminiCliConfig = () => {
  return request.get('/donate/geminicli/config')
}

// 开始 OAuth 授权
export const donateStartOAuth = (projectId) => {
  return request.post('/donate/geminicli/oauth/start', null, {
    params: { project_id: projectId }
  })
}

// 轮询授权状态
export const donateOAuthStatus = (state) => {
  return request.get(`/donate/geminicli/oauth/status/${state}`)
}

// 提交创建
export const donateCommit = (payload) => {
  // 使用 JSON 体提交，避免 URL 过长触发 400
  return request.post('/donate/geminicli/commit', payload)
}

// 获取投喂记录
export const getDonateRecords = (limit = 20) => {
  return request.get('/donate/records', { params: { limit } })
}
