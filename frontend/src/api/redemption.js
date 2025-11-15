/**
 * 兑换码相关 API
 */
import request from './request'

/**
 * ==================== 管理员接口 ====================
 */

/**
 * 创建兑换码
 * @param {Object} data - 兑换码数据
 * @param {string} data.name - 兑换码名称
 * @param {number} data.amount - 兑换金额（美金）
 * @param {number} data.max_uses - 最大使用次数
 * @param {number} data.count - 生成数量（批量生成）
 * @param {string} [data.custom_code] - 自定义兑换码（可选）
 */
export function createRedemptionCodes(data) {
  return request({
    url: '/redemption/admin/redemption-codes',
    method: 'post',
    data
  })
}

/**
 * 获取兑换码列表
 * @param {Object} params - 查询参数
 * @param {number} params.page - 页码
 * @param {number} params.page_size - 每页数量
 * @param {number} [params.status] - 状态筛选
 * @param {string} [params.keyword] - 关键词搜索
 */
export function getRedemptionCodes(params) {
  return request({
    url: '/redemption/admin/redemption-codes',
    method: 'get',
    params
  })
}

/**
 * 获取单个兑换码详情
 * @param {number} codeId - 兑换码ID
 */
export function getRedemptionCode(codeId) {
  return request({
    url: `/redemption/admin/redemption-codes/${codeId}`,
    method: 'get'
  })
}

/**
 * 更新兑换码
 * @param {number} codeId - 兑换码ID
 * @param {Object} data - 更新数据
 * @param {string} [data.name] - 兑换码名称
 * @param {number} [data.status] - 状态
 */
export function updateRedemptionCode(codeId, data) {
  return request({
    url: `/redemption/admin/redemption-codes/${codeId}`,
    method: 'put',
    data
  })
}

/**
 * 删除兑换码
 * @param {number} codeId - 兑换码ID
 */
export function deleteRedemptionCode(codeId) {
  return request({
    url: `/redemption/admin/redemption-codes/${codeId}`,
    method: 'delete'
  })
}

/**
 * 获取兑换记录（管理员）
 * @param {Object} params - 查询参数
 * @param {number} params.page - 页码
 * @param {number} params.page_size - 每页数量
 * @param {number} [params.user_id] - 用户ID筛选
 * @param {number} [params.code_id] - 兑换码ID筛选
 */
export function getRedemptionRecords(params) {
  return request({
    url: '/redemption/admin/redemption-records',
    method: 'get',
    params
  })
}

/**
 * 获取兑换统计
 */
export function getRedemptionStatistics() {
  return request({
    url: '/redemption/admin/redemption-statistics',
    method: 'get'
  })
}

/**
 * ==================== 用户接口 ====================
 */

/**
 * 使用兑换码
 * @param {string} code - 兑换码
 */
export function redeemCode(code) {
  return request({
    url: '/redemption/user/redeem',
    method: 'post',
    data: { code }
  })
}

/**
 * 获取用户兑换历史
 * @param {Object} params - 查询参数
 * @param {number} params.page - 页码
 * @param {number} params.page_size - 每页数量
 */
export function getUserRedemptionHistory(params) {
  return request({
    url: '/redemption/user/redemption-history',
    method: 'get',
    params
  })
}
