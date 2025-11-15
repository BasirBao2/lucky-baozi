/**
 * 幸运密码彩票 API
 */
import request, { adminRequest } from './request';

export default {
  // ==================== 基础配置 ====================
  
  /**
   * 获取模式配置
   */
  getModes() {
    return request.get('/lucky-code/modes');
  },

  /**
   * 获取符号配置
   */
  getSymbols() {
    return request.get('/lucky-code/symbols');
  },

  /**
   * 获取当前期号
   */
  getCurrentPeriod() {
    return request.get('/lucky-code/periods/current');
  },

  /**
   * 获取累积大奖池
   */
  getJackpot() {
    return request.get('/lucky-code/pools/jackpot');
  },

  // ==================== 投注相关 ====================

  /**
   * 提交投注
   */
  submitBet(data) {
    return request.post('/lucky-code/bet', data);
  },

  /**
   * 获取投注历史
   */
  getBetHistory(params) {
    return request.get('/lucky-code/bets/history', { params });
  },

  // ==================== 时光倒流卡 ====================

  /**
   * 检查是否可以使用时光倒流卡
   */
  checkTimeRewind() {
    return request.get('/lucky-code/time-rewind/check');
  },

  /**
   * 使用时光倒流卡
   */
  useTimeRewind(betId) {
    return request.post('/lucky-code/time-rewind/use', { bet_id: betId });
  },

  // ==================== 开奖相关 ====================

  /**
   * 获取最新开奖
   */
  getLatestDraw(mode) {
    return request.get('/lucky-code/draws/latest', { params: { mode } });
  },

  /**
   * 验证开奖公平性
   */
  verifyDraw(period, mode) {
    return request.get(`/lucky-code/draws/${period}/verify`, { params: { mode } });
  },

  // ==================== 中奖相关 ====================

  /**
   * 获取我的中奖记录
   */
  getMyPrizes(params) {
    return request.get('/lucky-code/prizes/my', { params });
  },

  /**
   * 领取奖金
   */
  claimPrize(prizeId) {
    return request.post(`/lucky-code/prizes/${prizeId}/claim`);
  },

  // ==================== 段位相关 ====================

  /**
   * 获取我的段位
   */
  getMyRank() {
    return request.get('/lucky-code/ranks/my');
  },

  // ==================== 成就系统 ====================

  /**
   * 获取成就列表（已移至单独的achievement.js）
   */
  getAchievements() {
    return request.get('/achievements/');
  },

  /**
   * 获取我的成就
   */
  getMyAchievements() {
    return request.get('/lucky-code/achievements/my');
  },

  /**
   * 检查成就
   */
  checkAchievements() {
    return request.post('/lucky-code/achievements/check');
  },

  /**
   * 领取成就奖励
   */
  claimAchievement(code) {
    // 统一使用新成就API：POST /achievements/claim { achievement_code }
    return request.post('/achievements/claim', { achievement_code: code });
  },
  /**
   * 返还审计（管理员）
   */
  getRefundAudit(params) {
    return adminRequest.get('/lucky-code/admin/refund-audit', { params });
  },

  // ==================== 道具商城 ====================

  /**
   * 获取商城道具
   */
  getShopItems() {
    return request.get('/lucky-code/shop/items');
  },

  /**
   * 获取商城礼包
   */
  getShopBundles() {
    return request.get('/lucky-code/shop/bundles');
  },

  /**
   * 获取我的库存
   */
  getInventory() {
    return request.get('/lucky-code/shop/inventory');
  },

  /**
   * 购买道具
   */
  purchaseItem(data) {
    return request.post('/lucky-code/shop/purchase', data);
  },

  /**
   * 购买礼包
   */
  purchaseBundle(bundleId) {
    return request.post('/lucky-code/shop/purchase-bundle', { bundle_id: bundleId });
  },

  // ==================== 数据统计 ====================

  /**
   * 获取个人统计
   */
  getPersonalStats() {
    return request.get('/lucky-code/stats/personal/overview');
  },

  /**
   * 获取热门密码
   */
  getHotCodes(params) {
    return request.get('/lucky-code/stats/global/hot-codes', { params });
  },

  /**
   * 获取冷门密码
   */
  getColdCodes(params) {
    return request.get('/lucky-code/stats/global/cold-codes', { params });
  },

  /**
   * 获取中奖趋势
   */
  getWinningTrends(params) {
    return request.get('/lucky-code/stats/global/trends', { params });
  },

  /**
   * 获取排行榜
   */
  getLeaderboard(params) {
    return request.get('/lucky-code/stats/leaderboard', { params });
  },

  // ==================== 段位特权 ====================

  /**
   * 获取特权总览
   */
  getPrivilegeSummary() {
    return request.get('/lucky-code/privileges/summary');
  },

  /**
   * 领取特权（通用方法）
   * @param {string} type - daily, weekly, monthly
   */
  claimPrivilege(type) {
    return request.post(`/lucky-code/privileges/claim/${type}`);
  },

  /**
   * 领取每日特权
   */
  claimDailyPrivilege() {
    return request.post('/lucky-code/privileges/claim/daily');
  },

  /**
   * 领取每周特权
   */
  claimWeeklyPrivilege() {
    return request.post('/lucky-code/privileges/claim/weekly');
  },

  /**
   * 领取每月特权
   */
  claimMonthlyPrivilege() {
    return request.post('/lucky-code/privileges/claim/monthly');
  },

  /**
   * 一键领取所有特权
   */
  claimAllPrivileges() {
    return request.post('/lucky-code/privileges/claim/all');
  },

  /**
   * 获取特权配置
   */
  getPrivilegeConfig() {
    return request.get('/lucky-code/privileges/config');
  },

  // ==================== 管理后台 ====================

  /**
   * 获取数据统计总览（管理员）
   */
  getAdminOverview() {
    return adminRequest.get('/lucky-code/admin/stats/overview');
  },

  /**
   * 获取模式配置（管理员）
   */
  getAdminModes() {
    return adminRequest.get('/lucky-code/admin/configs/modes');
  },

  /**
   * 更新模式配置（管理员）
   */
  updateModeConfig(mode, data) {
    return adminRequest.put(`/lucky-code/admin/configs/modes/${mode}`, data);
  },

  /**
   * 获取符号配置（管理员）
   */
  getAdminSymbols() {
    return adminRequest.get('/lucky-code/admin/configs/symbols');
  },

  /**
   * 更新符号配置（管理员）
   */
  updateSymbolConfig(symbol, data) {
    return adminRequest.put(`/lucky-code/admin/configs/symbols/${symbol}`, data);
  },

  /**
   * 调整奖池（管理员）
   */
  adjustPool(period, mode, data) {
    return adminRequest.post(`/lucky-code/admin/pools/${period}/${mode}/adjust`, data);
  },

  /**
   * 调整累积大奖池（管理员）
   */
  adjustJackpot(data) {
    return adminRequest.post('/lucky-code/admin/jackpot/adjust', data);
  },

  /**
   * 获取用户列表（管理员）
   */
  getAdminUsers(params) {
    return adminRequest.get('/lucky-code/admin/users', { params });
  },

  /**
   * 切换用户状态（管理员）
   */
  toggleUserStatus(userId) {
    return adminRequest.post(`/lucky-code/admin/users/${userId}/toggle-status`);
  },

  /**
   * 获取最近开奖记录（管理员）
   */
  getAdminRecentDraws(params) {
    return adminRequest.get('/lucky-code/admin/draws/recent', { params });
  },

  /**
   * 强制开奖（管理员）
   */
  forceDraw(data) {
    return adminRequest.post('/lucky-code/admin/draws/force-draw', data);
  },

  /**
   * 获取未开奖期号列表（管理员）
   */
  getUndrawnPeriods() {
    return adminRequest.get('/lucky-code/admin/periods/undrawn');
  },

  /**
   * 获取奖项配置（管理员）
   */
  getAdminPrizes() {
    return adminRequest.get('/admin/lottery-prizes');
  },

  /**
   * 新增奖项（管理员）
   */
  createAdminPrize(data) {
    return adminRequest.post('/admin/lottery-prizes', data);
  },

  /**
   * 更新奖项（管理员）
   */
  updateAdminPrize(prizeId, data) {
    return adminRequest.put(`/admin/lottery-prizes/${prizeId}`, data);
  },

  /**
   * 删除奖项（管理员）
   */
  deleteAdminPrize(prizeId) {
    return adminRequest.delete(`/admin/lottery-prizes/${prizeId}`);
  },

  /**
   * 获取所有投注记录（管理员）
   */
  getAllBets(params) {
    return adminRequest.get('/lucky-code/admin/bets', { params });
  },
};
