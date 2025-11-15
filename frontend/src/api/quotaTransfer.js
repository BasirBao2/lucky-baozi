import request from './request'

/**
 * 获取额度信息
 */
export function getQuotaInfo() {
  return request.get('/quota_transfer/info')
}

/**
 * 执行额度划转
 * @param {string} target_system - 目标系统: donehub/newapi
 * @param {number} amount_dollars - 划转金额(美元)
 */
export function executeTransfer(target_system, amount_dollars) {
  return request.post('/quota_transfer/transfer', {
    target_system,
    amount_dollars
  })
}

/**
 * 获取划转历史记录
 * @param {number} page - 页码
 * @param {number} page_size - 每页数量
 * @param {string} target_system - 筛选目标系统: donehub/newapi/all
 */
export function getTransferHistory(page = 1, page_size = 20, target_system = null) {
  const params = { page, page_size }
  if (target_system) {
    params.target_system = target_system
  }
  return request.get('/quota_transfer/history', { params })
}

/**
 * 获取当前用户绑定的外部系统用户名
 */
export function getQuotaBinding() {
  return request.get('/quota_transfer/binding')
}

/**
 * 更新当前用户绑定的外部系统用户名
 */
export function updateQuotaBinding(data) {
  return request.post('/quota_transfer/binding', data)
}

/**
 * 获取额度划转配置(管理员)
 */
export function getTransferConfig() {
  return request.get('/quota_transfer/config')
}

/**
 * 更新额度划转配置(管理员)
 * @param {object} config - 配置对象
 */
export function updateTransferConfig(config) {
  return request.put('/quota_transfer/config', config)
}
