import request from './request'

// 获取 gpt-load 分组列表
export const getGptGroups = () => {
  return request.get('/donate/gptload/groups')
}

// 提交 Key（后端会先测试再提交，仅保留测通的，并发放奖励）
export const commitKeys = (payload) => {
  // payload: { group_id: number, keys_text: string }
  // 提交可能包含少量网络往返与测试，适当放宽超时
  return request.post('/donate/gptload/commit-keys', payload, { timeout: 30000 })
}

export const commitKeysAsync = (payload) => {
  // 异步提交：立即返回 task_id，结果稍后写入投喂记录
  return request.post('/donate/gptload/commit-keys-async', payload)
}

export const getCommitTaskStatus = (taskId) => {
  return request.get(`/donate/gptload/task-status/${taskId}`)
}
