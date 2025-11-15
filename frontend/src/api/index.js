/**
 * API 统一导出
 */
import request from './request';
import luckyCode from './luckyCode';

// 认证相关
const auth = {
  // 登录
  login(data) {
    return request.post('/auth/login', data);
  },
  // 获取用户信息
  getUserInfo() {
    return request.get('/auth/me');
  },
  // 登出
  logout() {
    return request.post('/auth/logout');
  }
};

// 签到相关
const sign = {
  // 签到
  signIn() {
    return request.post('/sign/in');
  },
  // 获取签到记录
  getSignRecords() {
    return request.get('/sign/records');
  }
};

// 抽奖相关
import * as lotteryApi from './lottery';
const lottery = {
  ...lotteryApi,
  // 保持兼容性
  draw() {
    return request.post('/lottery/');
  },
  getHistory(limit = 10) {
    return request.get('/lottery/history', { params: { limit } });
  },
  getSummary() {
    return request.get('/lottery/summary');
  }
};

// 投喂相关
const donate = {
  // 获取投喂渠道
  getChannels() {
    return request.get('/donate/channels');
  }
};

// 管理员相关
import * as adminApi from './admin';
const admin = {
  ...adminApi,
  // 检查管理员权限
  checkPermission() {
    return request.get('/admin/check-permission');
  }
};

// 系统相关
const system = {
  // 获取系统信息
  getInfo() {
    return request.get('/system/info');
  }
};

// 额度划转相关
const quotaTransfer = {
  // 划转额度
  transfer(data) {
    return request.post('/quota_transfer/transfer', data);
  },
  // 获取划转记录
  getRecords() {
    return request.get('/quota_transfer/records');
  }
};

export default {
  auth,
  sign,
  lottery,
  donate,
  admin,
  system,
  quotaTransfer,
  luckyCode
};
