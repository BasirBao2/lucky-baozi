import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { checkAdminPermission } from '@/api/admin'
import { ElMessage } from 'element-plus'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    // 登录页面（无布局）- 作为首页
    {
      path: '/',
      name: 'login',
      component: () => import('@/views/Login.vue'),
      meta: { requiresAuth: false }
    },
    {
      path: '/login',
      redirect: '/'
    },
    {
      path: '/callback',
      name: 'callback',
      component: () => import('@/views/Callback.vue'),
      meta: { requiresAuth: false }
    },
    
    // 主系统布局路由
    {
      path: '/',
      component: () => import('@/layouts/MainLayout.vue'),
      meta: { requiresAuth: true },
      children: [
        // 乾坤袋
        {
          path: 'home',
          name: 'home',
          component: () => import('@/views/HomePage.vue'),
          meta: { title: '乾坤袋', icon: '🎒' }
        },
        // 控制台（包含供奉记录等面板）
        {
          path: 'dashboard',
          name: 'dashboard',
          component: () => import('@/views/Dashboard.vue'),
          meta: { title: '控制台', icon: '📋' }
        },
        
        // 修炼系统
        {
          path: 'sign',
          name: 'sign',
          component: () => import('@/views/SignPage.vue'),
          meta: { title: '修炼系统', icon: '🧘' }
        },
        
        // 供奉渠道
        {
          path: 'donate',
          name: 'donate',
          component: () => import('@/views/DonatePage.vue'),
          meta: { title: '供奉渠道', icon: '🎁' }
        },
        
        // 轮回盘
        {
          path: 'lottery',
          name: 'lottery',
          component: () => import('@/views/LotteryPage.vue'),
          meta: { title: '轮回盘', icon: '☯️' }
        },
        
        // 悟道对决
        {
          path: 'blackjack',
          name: 'blackjack',
          component: () => import('@/components/BlackjackEnhanced.vue'),
          meta: { title: '悟道对决', icon: '⚔️' }
        },
        
        // 功德系统
        {
          path: 'achievements',
          name: 'achievements',
          component: () => import('@/views/AchievementPage.vue'),
          meta: { title: '功德系统', icon: '🏆' }
        },
        
        // 仙榜
        {
          path: 'leaderboard',
          name: 'leaderboard',
          component: () => import('@/views/LeaderboardPage.vue'),
          meta: { title: '仙榜', icon: '📜' }
        },
        
        // 灵石划转
        {
          path: 'quota-transfer',
          name: 'quota-transfer',
          component: () => import('@/views/QuotaTransfer.vue'),
          meta: { title: '灵石划转', icon: '💸' }
        },
        
        // 兑换码充值
        {
          path: 'redemption',
          name: 'redemption',
          component: () => import('@/views/RedemptionPage.vue'),
          meta: { title: '兑换码充值', icon: '🎫' }
        },
        
        // 轮回记录
        {
          path: 'records',
          name: 'records',
          component: () => import('@/views/RecordsPage.vue'),
          meta: { title: '轮回记录', icon: '☯️' }
        },
        
        // 仙缘令（移除独立Layout，直接作为子路由）
        {
          path: 'lucky-code/bet',
          name: 'lucky-code-bet',
          component: () => import('@/views/LuckyCode/BetPage.vue'),
          meta: { title: '仙缘令-投注', icon: '🎴' }
        },
        {
          path: 'lucky-code/results',
          name: 'lucky-code-results',
          component: () => import('@/views/LuckyCode/ResultsPage.vue'),
          meta: { title: '仙缘令-开奖', icon: '🎉' }
        },
        {
          path: 'lucky-code/my',
          name: 'lucky-code-my',
          component: () => import('@/views/LuckyCode/MyPage.vue'),
          meta: { title: '仙缘令-个人中心', icon: '👤' }
        },
        {
          path: 'lucky-code/leaderboard',
          name: 'lucky-code-leaderboard',
          component: () => import('@/views/LuckyCode/LeaderboardPage.vue'),
          meta: { title: '仙缘令-排行榜', icon: '🏆' }
        },
        {
          path: 'lucky-code/shop',
          name: 'lucky-code-shop',
          component: () => import('@/views/LuckyCode/ShopPage.vue'),
          meta: { title: '仙缘令-商城', icon: '🛒' }
        },
        
        // 宗门管理
        {
          path: 'admin',
          name: 'admin',
          component: () => import('@/views/Admin.vue'),
          meta: { 
            title: '宗门管理', 
            icon: '⚙️',
            requiresAdmin: true 
          }
        },
        {
          path: 'lucky-code/admin',
          name: 'lucky-code-admin',
          component: () => import('@/views/LuckyCode/AdminPage.vue'),
          meta: { 
            title: '仙缘管理', 
            icon: '🎴',
            requiresAdmin: true 
          }
        }
      ]
    },
    
    {
      path: '/lucky-code',
      redirect: '/lucky-code/bet'
    }
  ]
})

// 路由守卫
router.beforeEach(async (to, from, next) => {
  const userStore = useUserStore()

  // 管理员路由守卫
  if (to.meta.requiresAdmin) {
    // 检查用户是否已登录
    if (!userStore.isAuthenticated) {
      ElMessage.warning('请先登录')
      next('/')
      return
    }

    // 检查用户是否有管理员权限
    try {
      await checkAdminPermission()
      next()
    } catch (error) {
      ElMessage.error('您没有管理员权限')
      next('/dashboard')
    }
    return
  }

  // 普通用户路由守卫
  if (to.meta.requiresAuth && !userStore.isAuthenticated) {
    // 需要认证但未登录，跳转到登录页
    next('/')
  } else if (to.name === 'login' && userStore.isAuthenticated) {
    // 已登录用户访问登录页，跳转到首页
    next('/home')
  } else {
    next()
  }
})

export default router

// 全局路由后置：统一刷新用户余额（带节流，避免频繁请求）
let __lastBalanceRefresh = 0
router.afterEach(() => {
  const userStore = useUserStore()
  if (!userStore?.token) return
  const now = Date.now()
  if (now - __lastBalanceRefresh < 15000) return // 至少间隔15秒
  __lastBalanceRefresh = now
  // 静默刷新，失败忽略
  try { userStore.refreshUserInfo() } catch (e) {}
})
