<template>
  <div class="system-layout">
    <!-- 顶部导航栏 -->
    <header class="system-header">
      <div class="header-left">
        <div class="logo" @click="goHome">
          <span class="logo-icon">⚗️</span>
          <span class="logo-text">
            修仙宝阁
            <span class="logo-shine"></span>
          </span>
        </div>

        <nav class="main-nav" v-if="!isMobile">
          <router-link
            v-for="item in mainNavigation"
            :key="item.path"
            :to="item.path"
            class="nav-item"
          >
            <span class="nav-icon">{{ item.icon }}</span>
            <span class="nav-label">{{ item.name }}</span>
          </router-link>
        </nav>

        <!-- 移动端菜单按钮 -->
        <button v-if="isMobile" class="mobile-menu-btn" @click="mobileMenuOpen = !mobileMenuOpen">
          <el-icon><Menu /></el-icon>
        </button>
      </div>

      <div class="header-right">
        <!-- 灵石显示 -->
        <div class="balance-display" v-if="!isMobile">
          <span class="balance-icon">💎</span>
          <span class="balance-amount">{{ formattedBalance }}</span>
        </div>

        <!-- 用户下拉菜单 -->
        <el-dropdown
          @command="handleCommand"
          trigger="click"
          placement="bottom-end"
          popper-class="user-dropdown-popper"
        >
          <div class="user-menu">
            <el-avatar :size="36" :src="userStore.user?.avatar_url">
              {{ userStore.user?.username?.charAt(0) || 'U' }}
            </el-avatar>
            <span class="username" v-if="!isMobile">{{ displayName }}</span>
            <el-icon v-if="!isMobile"><ArrowDown /></el-icon>
          </div>

          <template #dropdown>
            <el-dropdown-menu class="user-dropdown-menu">
              <!-- 用户信息 -->
              <el-dropdown-item disabled class="user-info-item">
                <div class="dropdown-user-info">
                  <div class="user-name">{{ userStore.user?.username }}</div>
                  <div class="user-role">{{ isAdmin ? '宗门长老' : '修仙弟子' }}</div>
                </div>
              </el-dropdown-item>

              <div class="dropdown-divider"></div>

              <!-- 个人功能 -->
              <el-dropdown-item command="lucky-code-my">
                <el-icon>👤</el-icon>
                <span>个人中心</span>
              </el-dropdown-item>

              <el-dropdown-item command="quota-transfer">
                <el-icon>💸</el-icon>
                <span>灵石划转</span>
              </el-dropdown-item>

              <el-dropdown-item command="redemption">
                <el-icon>🎫</el-icon>
                <span>兑换码充值</span>
              </el-dropdown-item>

              <el-dropdown-item command="records">
                <el-icon>☯️</el-icon>
                <span>轮回记录</span>
              </el-dropdown-item>

              <el-dropdown-item command="donate-records">
                <el-icon>🎁</el-icon>
                <span>供奉记录</span>
              </el-dropdown-item>

              <!-- 管理员功能 -->
              <template v-if="isAdmin">
                <div class="dropdown-divider"></div>

                <el-dropdown-item command="admin">
                  <el-icon>⚙️</el-icon>
                  <span>宗门管理</span>
                </el-dropdown-item>

                <el-dropdown-item command="lucky-code-admin">
                  <el-icon>🎴</el-icon>
                  <span>仙缘管理</span>
                </el-dropdown-item>
              </template>

              <div class="dropdown-divider"></div>

              <!-- 系统功能 -->
              <el-dropdown-item command="logout">
                <el-icon><SwitchButton /></el-icon>
                <span>退出登录</span>
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
    </header>

    <!-- 移动端侧边抽屉 -->
    <el-drawer v-model="mobileMenuOpen" direction="ltr" :size="280" class="mobile-drawer">
      <template #header>
        <div class="drawer-header">
          <span class="logo-icon">⚗️</span>
          <span class="logo-text">修仙宝阁</span>
        </div>
      </template>

      <div class="mobile-nav">
        <router-link
          v-for="item in mainNavigation"
          :key="item.path"
          :to="item.path"
          class="mobile-nav-item"
          @click="mobileMenuOpen = false"
        >
          <span class="nav-icon">{{ item.icon }}</span>
          <span class="nav-label">{{ item.name }}</span>
        </router-link>

        <div class="mobile-balance">
          <span class="label">灵石</span>
          <span class="amount">{{ formattedBalance }}</span>
        </div>
      </div>
    </el-drawer>

    <!-- 主内容区 -->
    <main class="system-main">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </main>

    <!-- 回到顶部按钮 -->
    <el-backtop :right="30" :bottom="30" :visibility-height="300">
      <div class="backtop-button">
        <el-icon :size="20"><Top /></el-icon>
      </div>
    </el-backtop>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Menu, ArrowDown, SwitchButton, Top } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

// 响应式状态
const isMobile = ref(false)
const mobileMenuOpen = ref(false)

// 从 userStore 直接读取管理员状态
const isAdmin = computed(() => userStore.isAdmin)

// 主导航菜单配置
const mainNavigation = [
  { path: '/home', name: '洞府', icon: '🏯' },
  { path: '/sign', name: '修炼', icon: '🧘' },
  { path: '/donate', name: '供奉', icon: '🎁' },
  { path: '/lottery', name: '轮回盘', icon: '☯️' },
  { path: '/blackjack', name: '悟道对决', icon: '⚔️' },
  { path: '/lucky-code/bet', name: '仙缘令', icon: '🎴' },
  { path: '/achievements', name: '功德', icon: '🏆' },
  { path: '/leaderboard', name: '仙榜', icon: '📜' }
]

// 计算属性
const displayName = computed(() => {
  return userStore.user?.username || '神秘玩家'
})

const formattedBalance = computed(() => {
  return `${(userStore.balance || 0).toFixed(0)} 灵石`
})

// 跳转到主页
const goHome = async () => {
  await router.push('/home')
}

// 处理用户菜单命令
const handleCommand = async command => {
  switch (command) {
    case 'lucky-code-my':
      await router.push('/lucky-code/my')
      break
    case 'quota-transfer':
      await router.push('/quota-transfer')
      break
    case 'redemption':
      await router.push('/redemption')
      break
    case 'records':
      await router.push('/records')
      break
    case 'donate-records':
      await router.push({ path: '/dashboard', hash: '#donate-records' })
      break
    case 'admin':
      await router.push('/admin')
      break
    case 'lucky-code-admin':
      await router.push('/lucky-code/admin')
      break
    case 'logout':
      userStore.clearAuth()
      ElMessage.success('已退出登录')
      await router.push('/')
      break
    default:
      console.warn('Unknown command:', command)
      break
  }
}

// 响应式检测
const handleResize = () => {
  isMobile.value = window.innerWidth <= 992
}

// 全局焦点/可见性刷新处理器（用于导航余额等轻量同步）
const refreshOnFocus = () => {
  try {
    userStore.refreshUserInfo()
  } catch (e) {}
}
const handleVisibility = () => {
  if (document.visibilityState === 'visible') refreshOnFocus()
}
// 跨标签同步（localStorage 变化时同步余额/用户）
const handleStorage = e => {
  if (!e) return
  if (e.key === 'user' && e.newValue) {
    try {
      const u = JSON.parse(e.newValue)
      if (u && typeof u.balance === 'number') {
        userStore.updateBalance(u.balance)
      }
    } catch (_) {}
  }
}

// 生命周期
onMounted(() => {
  handleResize()
  window.addEventListener('resize', handleResize)
  // 焦点/可见性变化时刷新余额，确保导航栏数值最新
  window.addEventListener('focus', refreshOnFocus)
  document.addEventListener('visibilitychange', handleVisibility)
  window.addEventListener('storage', handleStorage)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('focus', refreshOnFocus)
  document.removeEventListener('visibilitychange', handleVisibility)
  window.removeEventListener('storage', handleStorage)
})
</script>

<style scoped lang="scss">
.system-layout {
  min-height: 100vh;
  background: url('@/assets/wallpaper-04.jpg') center/cover fixed;
  position: relative;
  display: flex;
  flex-direction: column;
  overflow-x: hidden;

  &::before {
    content: '';
    position: fixed;
    inset: 0;
    background: linear-gradient(135deg, rgba(10, 15, 25, 0.85) 0%, rgba(18, 26, 38, 0.85) 100%);
    z-index: 0;
    pointer-events: none;
  }
}

// ========== 顶部导航栏 ==========
.system-header {
  position: sticky;
  top: 0;
  z-index: 1000;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 32px;
  height: 64px;
  background: rgba(16, 18, 28, 0.95);
  backdrop-filter: blur(20px);
  border-bottom: 1px solid rgba(212, 175, 55, 0.2);
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4);

  @media (max-width: 768px) {
    padding: 0 16px;
    height: 56px;
  }
}

.header-left {
  display: flex;
  align-items: center;
  gap: 48px;

  @media (max-width: 992px) {
    gap: 16px;
  }
}

.logo {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;

  .logo-icon {
    font-size: 24px;
  }

  .logo-text {
    position: relative;
    display: inline-block;
    font-size: 18px;
    font-weight: 800;
    color: #d4af37;
    letter-spacing: 1px;
    padding-bottom: 0.5rem;
    text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.5), -1px -1px 1px rgba(212, 175, 55, 0.3);

    /* 底部流光线 */
    .logo-shine {
      position: absolute;
      bottom: 0;
      left: 0;
      width: 100%;
      height: 2px;
      background: linear-gradient(
        90deg,
        transparent 0%,
        transparent 30%,
        rgba(255, 255, 255, 0.8) 50%,
        rgba(212, 175, 55, 0.6) 60%,
        transparent 70%,
        transparent 100%
      );
      background-size: 200% 100%;
      animation: shine-line 2s linear infinite;
      box-shadow: 0 0 8px rgba(255, 255, 255, 0.4);
    }
  }
}

.main-nav {
  display: flex;
  gap: 6px;

  .nav-item {
    display: flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    border-radius: 8px;
    color: rgba(240, 240, 248, 0.75);
    font-size: 14px;
    font-weight: 600;
    text-decoration: none;
    transition: all 0.3s;
    white-space: nowrap;

    .nav-icon {
      font-size: 16px;
    }

    &:hover {
      background: rgba(212, 175, 55, 0.15);
      color: #ffeaa0;
      transform: translateY(-1px);
    }

    &.router-link-active {
      background: linear-gradient(135deg, rgba(212, 175, 55, 0.28), rgba(122, 93, 36, 0.22));
      color: #ffeaa0;
      box-shadow: 0 2px 8px rgba(212, 175, 55, 0.3);
    }
  }
}

.mobile-menu-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border: none;
  background: rgba(212, 175, 55, 0.15);
  border-radius: 8px;
  color: #ffeaa0;
  font-size: 20px;
  cursor: pointer;
  transition: all 0.3s;

  &:hover {
    background: rgba(212, 175, 55, 0.25);
  }
}

.header-right {
  display: flex;
  align-items: center;
  gap: 20px;
}

.balance-display {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  background: rgba(212, 175, 55, 0.12);
  border: 1px solid rgba(212, 175, 55, 0.25);
  border-radius: 24px;

  .balance-icon {
    font-size: 16px;
  }

  .balance-amount {
    font-size: 15px;
    font-weight: 700;
    color: #ffeaa0;
    letter-spacing: 0.5px;
  }
}

.user-menu {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 12px 6px 6px;
  border-radius: 24px;
  cursor: pointer;
  transition: all 0.3s;

  &:hover {
    background: rgba(212, 175, 55, 0.15);
  }

  .username {
    font-size: 14px;
    font-weight: 600;
    color: rgba(240, 240, 248, 0.9);
    max-width: 120px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .el-icon {
    color: rgba(240, 240, 248, 0.6);
  }
}

.dropdown-user-info {
  .user-name {
    font-size: 15px;
    font-weight: 700;
    color: #ffeaa0;
    margin-bottom: 4px;
  }

  .user-role {
    font-size: 12px;
    color: rgba(240, 240, 248, 0.6);
  }
}

.dropdown-divider {
  height: 1px;
  background: rgba(212, 175, 55, 0.15);
  margin: 8px 0;
}

// ========== 移动端抽屉 ==========
:deep(.mobile-drawer) {
  .el-drawer__header {
    background: rgba(16, 18, 28, 0.95);
    border-bottom: 1px solid rgba(212, 175, 55, 0.2);
    margin-bottom: 0;
    padding: 16px 20px;
  }

  .el-drawer__body {
    background: rgba(20, 22, 32, 0.95);
    padding: 0;
  }
}

.drawer-header {
  display: flex;
  align-items: center;
  gap: 10px;

  .logo-icon {
    font-size: 24px;
  }

  .logo-text {
    font-size: 18px;
    font-weight: 800;
    color: #ffeaa0;
    letter-spacing: 1px;
  }
}

.mobile-nav {
  display: flex;
  flex-direction: column;
  padding: 12px;
  gap: 8px;

  .mobile-nav-item {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 16px;
    border-radius: 10px;
    color: rgba(240, 240, 248, 0.8);
    font-size: 15px;
    font-weight: 600;
    text-decoration: none;
    transition: all 0.3s;

    .nav-icon {
      font-size: 20px;
    }

    &:hover {
      background: rgba(212, 175, 55, 0.15);
      color: #ffeaa0;
    }

    &.router-link-active {
      background: linear-gradient(135deg, rgba(212, 175, 55, 0.25), rgba(122, 93, 36, 0.2));
      color: #ffeaa0;
      box-shadow: 0 2px 8px rgba(212, 175, 55, 0.25);
    }
  }

  .mobile-balance {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 14px 16px;
    margin-top: 12px;
    background: rgba(212, 175, 55, 0.12);
    border: 1px solid rgba(212, 175, 55, 0.25);
    border-radius: 10px;

    .label {
      font-size: 13px;
      color: rgba(240, 240, 248, 0.7);
    }

    .amount {
      font-size: 16px;
      font-weight: 700;
      color: #ffeaa0;
    }
  }
}

// ========== 主内容区 ==========
.system-main {
  position: relative;
  z-index: 1;
  flex: 1;
  padding: 24px 32px;

  @media (max-width: 768px) {
    padding: 16px;
  }
}

// ========== 过渡动画 ==========
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}

/* 移动端侧边抽屉宽度自适应 */
@media (max-width: 480px) {
  .mobile-drawer {
    width: min(86vw, 360px) !important;
  }
}

// ========== 回到顶部按钮 ==========
.backtop-button {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(8px);
  border-radius: 50%;
  color: #409eff;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.15);

  &:hover {
    background: #409eff;
    color: #fff;
    transform: translateY(-4px);
    box-shadow: 0 6px 20px rgba(64, 158, 255, 0.4);
  }

  &:active {
    transform: translateY(-2px);
  }

  .el-icon {
    font-size: 18px;
    font-weight: 600;
  }
}

/* Element Plus BackTop 组件样式覆盖 */
:deep(.el-backtop) {
  background: transparent !important;
  box-shadow: none !important;

  &:hover {
    background: transparent !important;
  }
}

/* 流光动画 */
@keyframes shine-line {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}
</style>
