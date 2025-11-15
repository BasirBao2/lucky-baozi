import request from './request'

/**
 * 获取成就列表
 * @param {string} category - 分类筛选 (可选)
 * @param {boolean} is_unlocked - 解锁状态筛选 (可选)
 */
export function getAchievements(category = null, is_unlocked = null) {
  return request.get('/achievements/', {
    params: {
      category,
      is_unlocked
    }
  })
}

/**
 * 获取成就进度
 * @param {string} achievementCode - 成就代码
 */
export function getAchievementProgress(achievementCode) {
  return request.get(`/achievements/${achievementCode}/progress`)
}

/**
 * 领取成就奖励
 * @param {string} achievementCode - 成就代码
 */
export function claimAchievementReward(achievementCode) {
  return request.post('/achievements/claim', {
    achievement_code: achievementCode
  })
}

/**
 * 获取成就统计
 */
export function getAchievementStats() {
  return request.get('/achievements/stats')
}

/**
 * 获取成就分类列表
 */
export function getAchievementCategories() {
  return request.get('/achievements/categories')
}

/**
 * 获取成就稀有度列表
 */
export function getAchievementRarities() {
  return request.get('/achievements/rarities')
}

/**
 * 获取WebSocket状态
 */
export function getWebSocketStatus() {
  return request.get('/ws/status')
}
