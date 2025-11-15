/**
 * 21点游戏 API
 */
import request from './request'

/**
 * 获取游戏配置
 */
export function getGameConfig() {
  return request({
    url: '/blackjack/config',
    method: 'get'
  })
}

/**
 * 开始游戏
 * @param {number} bet - 下注金额
 */
export function startGame(bet) {
  return request({
    url: '/blackjack/start',
    method: 'post',
    data: { bet }
  })
}

/**
 * 玩家操作（要牌/停牌）
 * @param {string} action - hit 或 stand
 * @param {object} gameState - 游戏状态
 */
export function playerAction(action, gameState) {
  return request({
    url: '/blackjack/action',
    method: 'post',
    data: {
      action,
      game_state: gameState
    }
  })
}

/**
 * 获取用户统计
 */
export function getUserStats() {
  return request({
    url: '/blackjack/stats',
    method: 'get'
  })
}
