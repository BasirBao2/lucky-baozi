import request from './request'

/**
 * 管理员登录
 */
export function adminLogin(data) {
  return request.post('/admin/login', data)
}

/**
 * 获取抽奖配置
 */
export function getLotteryConfig() {
  return request.get('/admin/lottery-config')
}

/**
 * 更新抽奖配置
 */
export function updateLotteryConfig(data) {
  return request.post('/admin/lottery-config', data)
}

/**
 * 为用户添加免费抽奖次数
 */
export function addFreeLottery(data) {
  return request.post('/admin/add-free-lottery', data)
}

/**
 * 减少用户免费抽奖次数
 */
export function reduceFreeLottery(data) {
  return request.post('/admin/reduce-free-lottery', data)
}

/**
 * 切换用户启用/禁用状态
 */
export function toggleUserStatus(data) {
  return request.post('/admin/toggle-user-status', data)
}

/**
 * 获取用户列表
 */
export function getUsers(params) {
  return request.get('/admin/users', { params })
}

/**
 * 检查管理员权限
 */
export function checkAdminPermission() {
  return request.get('/admin/check-permission')
}

// 分组奖励策略管理
export function listAllGptloadGroups() {
  return request.get('/admin/gptload-groups')
}

export function listGroupRewards(params) {
  return request.get('/admin/group-reward', { params })
}

export function upsertGroupReward(data) {
  return request.post('/admin/group-reward', data)
}

export function deleteGroupReward(groupId) {
  return request.delete(`/admin/group-reward/${groupId}`)
}

// 投喂记录管理
export function listDonateRecords(params) {
  return request.get('/admin/donate-records', { params })
}

export function updateDonateRecord(recordId, data) {
  return request.put(`/admin/donate-records/${recordId}`, data)
}

/**
 * 获取额度划转配置
 */
export function getQuotaTransferConfig() {
  return request.get('/admin/quota-transfer-config')
}

/**
 * 更新额度划转配置
 */
export function updateQuotaTransferConfig(config) {
  return request.post('/admin/quota-transfer-config', config)
}

/**
 * 获取 GeminiCli 投喂配置
 */
export function getGeminiCliDonateConfig() {
  return request.get('/admin/geminicli-donate-config')
}

/**
 * 更新 GeminiCli 投喂配置
 */
export function updateGeminiCliDonateConfig(config) {
  return request.post('/admin/geminicli-donate-config', config)
}

// ========== 动态划转系统配置 ==========
export function getQuotaTransferSystems() {
  return request.get('/admin/quota-transfer-systems')
}

export function updateQuotaTransferSystems(systems) {
  return request.post('/admin/quota-transfer-systems', { systems })
}
/**
 * 更新用户角色（仅超级管理员可用）
 * newRole: 1=普通用户, 10=管理员, 100=超级管理员
 */
export function updateUserRole(userId, newRole) {
  return request.put(`/admin/auth/update-role/${userId}`, null, { params: { new_role: newRole } })
}

// ========== 奖项管理 API ==========

/**
 * 获取所有奖项配置（管理员视图）
 */
export function getAllLotteryPrizes(includeInactive = false) {
  return request.get('/admin/lottery-prizes', {
    params: { include_inactive: includeInactive }
  })
}

/**
 * 获取单个奖项详情
 */
export function getLotteryPrize(prizeId) {
  return request.get(`/admin/lottery-prizes/${prizeId}`)
}

/**
 * 创建新奖项
 */
export function createLotteryPrize(data) {
  return request.post('/admin/lottery-prizes', data)
}

/**
 * 更新奖项配置
 */
export function updateLotteryPrize(prizeId, data) {
  return request.put(`/admin/lottery-prizes/${prizeId}`, data)
}

/**
 * 删除奖项
 */
export function deleteLotteryPrize(prizeId) {
  return request.delete(`/admin/lottery-prizes/${prizeId}`)
}

/**
 * 切换奖项启用/停用状态
 */
export function toggleLotteryPrizeStatus(prizeId) {
  return request.post(`/admin/lottery-prizes/${prizeId}/toggle`)
}

// ========== 幸运密码：幸运池软调节 ==========
export function getLuckyRtpConfig() {
  return request.get('/admin/lottery/luck-config')
}

export function updateLuckyRtpConfig(cfg) {
  return request.post('/admin/lottery/luck-config', cfg)
}


// ========== 认证登录配置 ==========
/**
 * 获取认证登录配置
 */
export function getAuthConfig() {
  return request.get('/config/auth/config')
}

/**
 * 更新认证登录配置
 */
export function updateAuthConfig(data) {
  return request.post('/config/auth/config', data)
}
