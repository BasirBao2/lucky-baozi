import request from './request'

/**
 * 执行抽奖
 */
export function lottery() {
  return request.post('/lottery/')
}

/**
 * 购买额外抽奖次数
 */
export function purchaseExtraAttempts(quantity = 1) {
  return request.post('/lottery/purchase', { quantity })
}

/**
 * 获取抽奖历史
 */
export function getLotteryHistory(limit = 10) {
  return request.get('/lottery/history', {
    params: { limit }
  })
}

/**
 * 获取今日抽奖汇总
 */
export function getLotterySummary() {
  return request.get('/lottery/summary')
}

/**
 * 获取奖项配置（前端展示）
 */
export function getLotteryPrizes() {
  return request.get('/lottery/prizes')
}
