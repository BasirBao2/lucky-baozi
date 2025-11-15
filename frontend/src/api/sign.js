import request from './request'

/**
 * 执行签到
 */
export function sign() {
  return request.post('/sign/')
}

/**
 * 获取签到历史
 */
export function getSignHistory(limit = 7) {
  return request.get('/sign/history', {
    params: { limit }
  })
}

/**
 * 检查今日是否已签到
 */
export function checkTodaySign() {
  return request.get('/sign/today')
}

/**
 * 补签
 * @param {string} signDate - 要补签的日期 (YYYY-MM-DD)
 */
export function makeupSign(signDate) {
  return request.post('/sign/makeup', {
    sign_date: signDate
  })
}

/**
 * 获取签到统计信息
 */
export function getSignStats() {
  return request.get('/sign/stats')
}
