<template>
  <div class="home-page">
    <!-- 欢迎区域 -->
    <div class="welcome-section">
      <h1 class="welcome-title">🎮 欢迎回来，{{ displayName }}！</h1>
      <p class="welcome-desc">探索精彩功能，享受公益乐趣</p>
    </div>

    <!-- 数据卡片 -->
    <div class="stats-grid">
      <div class="stat-card balance">
        <div class="stat-icon">💎</div>
        <div class="stat-content">
          <div class="stat-label">灵石</div>
          <div class="stat-value">{{ balance.toFixed(0) }} 枚</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">✅</div>
        <div class="stat-content">
          <div class="stat-label">今日签到</div>
          <div class="stat-value" :class="signStatusClass">{{ signStatusText }}</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">☯️</div>
        <div class="stat-content">
          <div class="stat-label">轮回次数</div>
          <div class="stat-value">{{ lotteryCount }}</div>
        </div>
      </div>

      <div class="stat-card">
        <div class="stat-icon">🏆</div>
        <div class="stat-content">
          <div class="stat-label">成就进度</div>
          <div class="stat-value">{{ achievementProgress }}%</div>
        </div>
      </div>
    </div>

    <!-- 快捷入口 -->
    <div class="quick-actions">
      <h2 class="section-title">快捷入口</h2>
      <div class="actions-grid">
        <router-link to="/sign" class="action-card">
          <div class="action-icon">✅</div>
          <div class="action-name">每日修炼</div>
          <div class="action-desc">领取签到奖励</div>
        </router-link>

        <router-link to="/donate" class="action-card">
          <div class="action-icon">🎁</div>
          <div class="action-name">供奉渠道</div>
          <div class="action-desc">支持公益项目</div>
        </router-link>

        <router-link to="/redemption" class="action-card">
          <div class="action-icon">🎫</div>
          <div class="action-name">灵石兑换</div>
          <div class="action-desc">使用兑换码充值</div>
        </router-link>

        <router-link to="/lottery" class="action-card">
          <div class="action-icon">☯️</div>
          <div class="action-name">轮回转生</div>
          <div class="action-desc">踏入轮回，获取造化</div>
        </router-link>

        <router-link to="/lucky-code/bet" class="action-card highlight">
          <div class="action-icon">🎴</div>
          <div class="action-name">仙缘令牌</div>
          <div class="action-desc">机缘测算</div>
          <el-badge value="HOT" class="hot-badge" />
        </router-link>

        <router-link to="/achievements" class="action-card">
          <div class="action-icon">🏆</div>
          <div class="action-name">功德</div>
          <div class="action-desc">解锁专属成就</div>
        </router-link>

        <router-link to="/leaderboard" class="action-card">
          <div class="action-icon">📊</div>
          <div class="action-name">仙榜</div>
          <div class="action-desc">查看宗门排名</div>
        </router-link>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useUserStore } from '@/stores/user'
import { useDashboardStore } from '@/stores/dashboard'
import { getAchievementStats } from '@/api/achievement'

const userStore = useUserStore()
const dashboardStore = useDashboardStore()

const displayName = computed(() => userStore.user?.username || '神秘玩家')
const balance = computed(() => userStore.balance || 0)

const signData = computed(() => dashboardStore.signData || {})
const signStatusText = computed(() => (signData.value.today_signed ? '已签到' : '未签到'))
const signStatusClass = computed(() => (signData.value.today_signed ? 'positive' : 'negative'))

const lotteryCount = computed(() => {
  return dashboardStore.personalSummary?.attempts || 0
})

const achievementStats = ref(null)

const achievementProgress = computed(() => {
  return achievementStats.value?.completion_rate || 0
})

const loadAchievementStats = async () => {
  try {
    achievementStats.value = await getAchievementStats()
  } catch (error) {
    console.error('加载成就统计失败:', error)
  }
}

onMounted(async () => {
  await Promise.all([
    dashboardStore.loadDashboard(),
    loadAchievementStats()
  ])
})
</script>

<style scoped lang="scss">
.home-page {
  max-width: 1400px;
  margin: 0 auto;
}

.welcome-section {
  text-align: center;
  margin-bottom: 40px;
}

.welcome-title {
  margin: 0 0 12px;
  font-size: 42px;
  font-weight: 800;
  background: linear-gradient(135deg, #ffeaa0, #d4af37);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  letter-spacing: 1px;

  @media (max-width: 768px) {
    font-size: 32px;
  }
}

.welcome-desc {
  margin: 0;
  font-size: 16px;
  color: rgba(240, 240, 248, 0.7);
  letter-spacing: 0.5px;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 20px;
  margin-bottom: 48px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 24px;
  background: rgba(28, 28, 30, 0.55);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 18px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  transition: all 0.3s;

  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
    border-color: rgba(212, 175, 55, 0.3);
  }

  &.balance {
    border-color: rgba(147, 112, 219, 0.4);
    background: linear-gradient(135deg, rgba(212, 175, 55, 0.1), rgba(122, 93, 36, 0.08));
  }
}

.stat-icon {
  font-size: 36px;
  filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.3));
}

.stat-content {
  flex: 1;
}

.stat-label {
  font-size: 13px;
  color: rgba(240, 240, 248, 0.6);
  margin-bottom: 6px;
  letter-spacing: 0.5px;
}

.stat-value {
  font-size: 24px;
  font-weight: 800;
  color: #ffeaa0;

  &.positive {
    color: #75f1a8;
  }

  &.negative {
    color: #ff9c9c;
  }
}

.section-title {
  margin: 0 0 24px;
  font-size: 24px;
  font-weight: 800;
  color: #ffeaa0;
  letter-spacing: 0.5px;
}

.actions-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: 20px;
}

.action-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 32px 24px;
  background: rgba(28, 28, 30, 0.55);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 18px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.35);
  text-decoration: none;
  transition: all 0.3s;
  cursor: pointer;

  &:hover {
    transform: translateY(-6px);
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.5);
    border-color: rgba(212, 175, 55, 0.4);

    .action-icon {
      transform: scale(1.15);
    }
  }

  &.highlight {
    background: linear-gradient(135deg, rgba(212, 175, 55, 0.15), rgba(122, 93, 36, 0.1));
    border-color: rgba(212, 175, 55, 0.4);

    &:hover {
      background: linear-gradient(135deg, rgba(212, 175, 55, 0.2), rgba(122, 93, 36, 0.15));
      border-color: rgba(212, 175, 55, 0.5);
    }
  }
}

.action-icon {
  font-size: 48px;
  transition: transform 0.3s;
  filter: drop-shadow(0 4px 12px rgba(0, 0, 0, 0.3));
}

.action-name {
  font-size: 18px;
  font-weight: 700;
  color: #ffeaa0;
  letter-spacing: 0.5px;
}

.action-desc {
  font-size: 13px;
  color: rgba(240, 240, 248, 0.6);
}

.hot-badge {
  position: absolute;
  top: 12px;
  right: 12px;
}
</style>
