import request from './request'

/**
 * 获取排行榜
 */
export function getLeaderboard(limit = 20, mode = 'net_gain', period = 'today') {
  return request.get('/leaderboard/', {
    params: { limit, mode, period }
  })
}

/**
 * 获取个人今日汇总
 */
export function getPersonalSummary(period = 'today') {
  return request.get('/leaderboard/me', { params: { period } })
}

/**
 * 获取仪表盘数据
 */
export function getDashboardData() {
  // 默认使用净收益 Top20
  return request.get('/leaderboard/dashboard')
}
