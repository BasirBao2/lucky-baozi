<template>
  <div class="dashboard-container">
    <!-- 主内容区 -->
    <div class="main-content">
      <div class="panel-wrapper panel-immersive" v-if="activeTab === 'donate'">
        <donate-hub />
      </div>
      <div class="panel-wrapper" v-else-if="activeTab === 'donateRecords'">
        <donate-records />
      </div>
      <div class="panel-wrapper" v-else-if="activeTab === 'lottery'">
        <lottery-station ref="lotteryStationRef" />
      </div>
      <div class="panel-wrapper" v-else-if="activeTab === 'leaderboard'">
        <leaderboard-view />
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useDashboardStore } from '@/stores/dashboard'
import { checkAdminPermission } from '@/api/admin'
import LotteryStation from '@/components/LotteryStation.vue'
import LeaderboardView from '@/components/LeaderboardView.vue'
import DonateHub from '@/components/DonateHub.vue'
import DonateRecords from '@/components/DonateRecords.vue'

const router = useRouter()
const dashboardStore = useDashboardStore()
const resolveTabFromHash = (hash = '') => {
  switch (hash) {
    case '#donate':
    case '#donate-keys':
      return 'donate'
    case '#donate-records':
      return 'donateRecords'
    default:
      return 'donate'
  }
}

const initialHash = typeof window !== 'undefined' ? window.location.hash : ''
const activeTab = ref(resolveTabFromHash(initialHash))
const lotteryStationRef = ref(null)
const isAdmin = ref(false)

onMounted(async () => {
  await loadData()
  // 检查是否是管理员
  try {
    await checkAdminPermission()
    isAdmin.value = true
  } catch (error) {
    isAdmin.value = false
  }
  // 根据 hash 切换至指定页签
  const handleHash = () => {
    const h = window.location.hash || ''
    activeTab.value = resolveTabFromHash(h)
  }
  window.addEventListener('hashchange', handleHash)
})

const loadData = async () => {
  try {
    await dashboardStore.loadDashboard()
  } catch (error) {
    ElMessage.error('加载数据失败')
  }
}

const handleCommand = async (command) => {
  if (command === 'admin') {
    // 直接跳转到管理后台，由路由守卫检查权限
    router.push('/admin')
  } else if (command === 'lucky-code') {
    // 跳转到幸运密码彩票
    router.push('/lucky-code/bet')
  } else if (command === 'lottery-records') {
    // 跳转到抽奖记录页面
    router.push('/records')
  } else if (command === 'donate-records') {
    // 切换到投喂记录页面
    activeTab.value = 'donateRecords'
    await loadData()
  } else if (command === 'quota-transfer') {
    // 跳转到额度划转页面
    router.push('/quota-transfer')
  }
}
</script>

<style scoped lang="scss">
@use './LuckyCode/_styles-override' as *;

.dashboard-container {
  @include lucky-page-shell;
  padding-top: 40px;
}

.main-content {
  margin-top: 28px;
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.panel-wrapper {
  @include glass-card;
  border: 1px solid rgba(212, 175, 55, 0.2);
  padding: 28px;
  background: rgba(15, 18, 28, 0.92);
  position: relative;

  @media (max-width: 768px) {
    padding: 20px;
  }
}

.panel-immersive {
  padding: 0;
  background: transparent;
  border: none;
  box-shadow: none;
}

/* 子模块暗金化 */
:deep(.donate-hub-container),
:deep(.records-container),
:deep(.lottery-station),
:deep(.leaderboard-view) {
  color: rgba(240, 240, 248, 0.9);
}

:deep(.donate-header),
:deep(.records-header) {
  background: rgba(16, 18, 30, 0.8) !important;
  border: 1px solid rgba(212, 175, 55, 0.22) !important;
  box-shadow: inset 0 0 0 1px rgba(255, 236, 179, 0.05) !important;
}

:deep(.method-card),
:deep(.records-card) {
  background: rgba(16, 20, 32, 0.92) !important;
  border: 1px solid rgba(212, 175, 55, 0.22) !important;
  box-shadow: 0 18px 34px rgba(0, 0, 0, 0.45) !important;
}

:deep(.method-desc),
:deep(.notice-text),
:deep(.records-header h2),
:deep(.stat-label),
:deep(.stat-value) {
  color: rgba(240, 240, 248, 0.85) !important;
}

:deep(.records-header .stat-item) {
  background: rgba(24, 26, 40, 0.7) !important;
  border: 1px solid rgba(212, 175, 55, 0.18) !important;
  border-radius: 999px;
}

:deep(.notice-dialog) {
  background: rgba(16, 18, 30, 0.95) !important;
  border: 1px solid rgba(212, 175, 55, 0.22) !important;
}

:deep(.el-dropdown-menu) {
  background: rgba(18, 20, 30, 0.95);
  border: 1px solid rgba(212, 175, 55, 0.18);
  box-shadow: 0 18px 38px rgba(0, 0, 0, 0.45);
}

:deep(.dropdown-user) {
  color: #ffeaa0;
}
</style>
