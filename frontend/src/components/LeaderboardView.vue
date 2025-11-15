<template>
  <div class="leaderboard-view">
    <div class="station-header">
      <h2>📜 仙榜</h2>
      <p class="subtitle">{{ headerText }}</p>
    </div>

    <!-- 控制按钮区域 -->
    <div class="control-panel">
      <el-radio-group v-model="leaderboardType" @change="handleTypeChange" class="type-selector">
        <el-radio-button label="lottery">气运榜</el-radio-button>
        <el-radio-button label="donate">功德榜</el-radio-button>
      </el-radio-group>

      <div v-if="leaderboardType === 'lottery'" class="lottery-filters">
        <el-radio-group v-model="period" @change="refreshAll">
          <el-radio-button label="today">今日</el-radio-button>
          <el-radio-button label="week">本周</el-radio-button>
          <el-radio-button label="total">累世</el-radio-button>
        </el-radio-group>
        <el-radio-group v-model="mode" @change="refreshAll" class="mode-selector">
          <el-radio-button label="net_gain">灵石净入</el-radio-button>
          <el-radio-button label="net_loss">灵石散尽</el-radio-button>
        </el-radio-group>
      </div>
    </div>

    <!-- 抽奖个人汇总 -->
    <el-card class="personal-summary" v-if="leaderboardType === 'lottery'">
      <h3>📊 我的修行（{{ periodLabel.trim() }}）</h3>
      <div class="my-rank" v-if="currentRank">
        我的道途：第 {{ currentRank }} 位（{{ mode === 'net_gain' ? '灵石净入' : '灵石散尽' }}）
      </div>
      <el-row :gutter="20">
        <el-col :xs="12" :sm="6">
          <div class="stat-item">
            <div class="stat-label">灵石所得</div>
            <div class="stat-value success">+{{ personalSummary.total_quota }}$</div>
          </div>
        </el-col>
        <el-col :xs="12" :sm="6">
          <div class="stat-item">
            <div class="stat-label">灵石奉献</div>
            <div class="stat-value danger">-{{ personalSummary.total_cost }}$</div>
            <div class="stat-note">购买 + 惩罚</div>
          </div>
        </el-col>
        <el-col :xs="12" :sm="6">
          <div class="stat-item">
            <div class="stat-label">灵石净入</div>
            <div class="stat-value" :class="personalSummary.net_change >= 0 ? 'success' : 'danger'">
              {{ personalSummary.net_change >= 0 ? '+' : '' }}{{ personalSummary.net_change }}$
            </div>
          </div>
        </el-col>
        <el-col :xs="12" :sm="6">
          <div class="stat-item">
            <div class="stat-label">试道次数</div>
            <div class="stat-value">{{ personalSummary.attempts }}次</div>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <!-- 抽奖排行榜 -->
    <el-card class="leaderboard-card" v-if="leaderboardType === 'lottery'">
      <h3>🥇 气运仙榜</h3>
      <div class="table-responsive">
      <el-table :data="leaderboard" stripe class="leaderboard-table">
        <el-table-column label="排名" width="55" align="center">
          <template #default="{ $index }">
            <span class="rank" :class="`rank-${$index + 1}`">
              {{ $index + 1 === 1 ? '🥇' : $index + 1 === 2 ? '🥈' : $index + 1 === 3 ? '🥉' : $index + 1 }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="username" label="道友" min-width="80" show-overflow-tooltip />
        <el-table-column label="灵石所得" width="95" align="center">
          <template #default="{ row }">
            <el-tag type="success" size="small">+{{ row.total_prize }}$</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="灵石奉献" width="95" align="center">
          <template #default="{ row }">
            <el-tag type="danger" size="small">-{{ row.total_cost }}$</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="净入" width="85" align="center">
          <template #default="{ row }">
            <el-tag :type="(row.net_change || 0) >= 0 ? 'success' : 'danger'" size="small">
              {{ (row.net_change || 0) >= 0 ? '+' : '' }}{{ row.net_change || 0 }}$
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
      </div>

      <el-empty v-if="leaderboard.length === 0" description="暂无排行数据" />
    </el-card>

    <!-- 投喂排行榜 -->
    <el-card class="leaderboard-card" v-if="leaderboardType === 'donate'">
      <h3>💝 功德榜</h3>
      <div class="table-responsive">
      <el-table :data="donateLeaderboard" stripe class="leaderboard-table">
        <el-table-column label="排名" width="55" align="center">
          <template #default="{ $index }">
            <span class="rank" :class="`rank-${$index + 1}`">
              {{ $index + 1 === 1 ? '🥇' : $index + 1 === 2 ? '🥈' : $index + 1 === 3 ? '🥉' : $index + 1 }}
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="username" label="道友" min-width="100" show-overflow-tooltip />
        <el-table-column label="功德次数" width="100" align="center">
          <template #default="{ row }">
            <el-tag type="primary" size="small">{{ row.donate_count }}次</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="功德灵石" width="110" align="center">
          <template #default="{ row }">
            <el-tag type="success" size="small">+{{ row.total_dollars }}$</el-tag>
          </template>
        </el-table-column>
      </el-table>
      </div>

      <el-empty v-if="donateLeaderboard.length === 0" description="暂无投喂数据" />
    </el-card>
  </div>
</template>

<script setup>
import { computed, ref, onMounted } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'
import { getLeaderboard, getPersonalSummary } from '@/api/leaderboard'
import request from '@/api/request'

const dashboardStore = useDashboardStore()

const leaderboard = computed(() => dashboardStore.leaderboard)
const personalSummary = computed(() => dashboardStore.personalSummary)

// 排行榜类型：lottery | donate
const leaderboardType = ref('lottery')
// 排序模式：net_gain | net_loss
const mode = ref('net_gain')
const period = ref('today')

// 投喂排行榜数据
const donateLeaderboard = ref([])

const periodLabel = computed(() => {
  return period.value === 'today' ? '今日' : period.value === 'week' ? '本周' : '累世'
})

const headerText = computed(() => {
  if (leaderboardType.value === 'donate') {
    return '功德榜·前二十'
  }
  const modeText = mode.value === 'net_gain' ? '灵石净入' : '灵石散尽'
  return `${periodLabel.value}·${modeText}·前二十`
})

const currentRank = computed(() => {
  const ps = personalSummary.value || {}
  return mode.value === 'net_gain' ? ps.rank_gain : ps.rank_loss
})

async function refreshLeaderboard() {
  try {
    const list = await getLeaderboard(20, mode.value, period.value)
    dashboardStore.leaderboard = list
  } catch (e) {
    // Silently handle error
  }
}

async function refreshSummary() {
  try {
    const summary = await getPersonalSummary(period.value)
    dashboardStore.personalSummary = summary
  } catch (e) {
    // Silently handle error
  }
}

async function refreshAll() {
  if (leaderboardType.value === 'lottery') {
    await Promise.all([refreshLeaderboard(), refreshSummary()])
  }
}

async function refreshDonateLeaderboard() {
  try {
    const response = await request.get('/donate/leaderboard', { params: { limit: 20 } })
    donateLeaderboard.value = response.data || []
  } catch (e) {
    // Silently handle error
  }
}

function handleTypeChange() {
  if (leaderboardType.value === 'lottery') {
    refreshAll()
  } else {
    refreshDonateLeaderboard()
  }
}

onMounted(() => {
  // 默认：今日 + 净收益 Top20
  mode.value = 'net_gain'
  period.value = 'today'
  leaderboardType.value = 'lottery'
  refreshAll()
})
</script>

<style scoped>
.leaderboard-view {
  max-width: 1000px;
  margin: 0 auto;
  padding: 1rem;
}

.station-header {
  text-align: center;
  margin: 0 auto 1.5rem auto;
  padding: 1.2rem 1.5rem;
  background: linear-gradient(135deg, rgba(26, 31, 46, 0.95), rgba(15, 20, 25, 0.95));
  border-radius: 16px;
  backdrop-filter: blur(12px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.5), 0 0 0 1.5px rgba(212, 175, 55, 0.3);
  max-width: 85%;
  border: 1.5px solid rgba(212, 175, 55, 0.4);
}

.control-panel {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  align-items: center;
  margin-bottom: 1.5rem;
  padding: 1rem;
  background: linear-gradient(135deg, rgba(26, 31, 46, 0.8), rgba(15, 20, 25, 0.8));
  border-radius: 12px;
  backdrop-filter: blur(8px);
  border: 1px solid rgba(212, 175, 55, 0.25);
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.3);
}

.type-selector {
  margin-bottom: 0;
}

.lottery-filters {
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
}

.mode-selector {
  margin: 0;
}

.station-header h2 {
  margin: 0 0 0.5rem 0;
  font-size: 1.8rem;
  font-weight: 800;
  background: linear-gradient(135deg, #ffd700 0%, #ffed4e 50%, #ffd700 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: 3px;
  filter: drop-shadow(0 2px 8px rgba(255, 215, 0, 0.5));
  line-height: 1.2;
}

.station-header p {
  font-size: 1rem;
  line-height: 1.4;
  margin: 0.5rem 0;
}

.subtitle {
  color: #ffd786 !important;
  font-weight: 600;
  text-shadow: 0 2px 6px rgba(255, 215, 0, 0.3);
  letter-spacing: 1px;
}

.personal-summary {
  margin-bottom: 2rem;
  background: linear-gradient(135deg, rgba(26, 31, 46, 0.9), rgba(15, 20, 25, 0.9));
  border: 1.5px solid rgba(212, 175, 55, 0.3);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
  border-radius: 16px;
}

.personal-summary :deep(.el-card__body) {
  background: transparent;
}

.personal-summary h3 {
  font-size: 1.3rem;
  margin-bottom: 1.5rem;
  color: #ffd700;
  font-weight: 700;
  text-shadow: 0 2px 8px rgba(255, 215, 0, 0.3);
}

.my-rank {
  margin-bottom: 0.5rem;
  color: #ffeaa0;
  font-weight: 600;
}

.stat-item {
  text-align: center;
  padding: 1rem;
  background: rgba(20, 24, 34, 0.6);
  border-radius: 10px;
  border: 1px solid rgba(212, 175, 55, 0.2);
  transition: all 0.3s ease;
}

.stat-item:hover {
  border-color: rgba(212, 175, 55, 0.4);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(212, 175, 55, 0.15);
}

.stat-label {
  font-size: 0.9rem;
  color: rgba(240, 240, 248, 0.7);
  margin-bottom: 0.5rem;
  letter-spacing: 0.3px;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: bold;
  color: #ffeaa0;
  letter-spacing: 0.5px;
}

.stat-value.success {
  color: #75f1a8;
  text-shadow: 0 2px 8px rgba(117, 241, 168, 0.3);
}

.stat-value.danger {
  color: #ff6b6b;
  text-shadow: 0 2px 8px rgba(255, 107, 107, 0.3);
}

.stat-note {
  font-size: 0.7rem;
  color: rgba(240, 240, 248, 0.5);
  margin-top: 0.3rem;
  font-weight: 400;
  letter-spacing: 0.3px;
}

.leaderboard-card {
  background: linear-gradient(135deg, rgba(26, 31, 46, 0.9), rgba(15, 20, 25, 0.9));
  border: 1.5px solid rgba(212, 175, 55, 0.3);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4);
  border-radius: 16px;
}

.leaderboard-card :deep(.el-card__body) {
  background: transparent;
}

.leaderboard-card h3 {
  font-size: 1.3rem;
  margin-bottom: 1rem;
  color: #ffd700;
  font-weight: 700;
  text-shadow: 0 2px 8px rgba(255, 215, 0, 0.3);
}

.leaderboard-card :deep(.el-table) {
  background: transparent;
  color: #e7ecf6;
  --el-table-border-color: rgba(255, 236, 179, 0.12);
  --el-table-row-hover-background-color: rgba(212, 175, 55, 0.12);
  --el-table-header-background-color: rgba(24, 26, 34, 0.9);
  --el-table-text-color: #e7ecf6;
  --el-table-header-text-color: #e5d9a3;
}

.leaderboard-card :deep(.el-table th.el-table__cell) {
  background: rgba(24, 26, 34, 0.9);
  color: #e5d9a3;
  font-weight: 700;
  letter-spacing: 0.4px;
  border-bottom: 1px solid rgba(212, 175, 55, 0.2);
}

.leaderboard-card :deep(.el-table tr.el-table__row) {
  background: rgba(20, 24, 34, 0.76);
}

.leaderboard-card :deep(.el-table__inner-wrapper::before) {
  background-color: transparent;
}

.leaderboard-card :deep(.el-table__header-wrapper thead),
.leaderboard-card :deep(.el-table__header-wrapper thead tr),
.leaderboard-card :deep(.el-table__header-wrapper thead th) {
  background: rgba(24, 26, 34, 0.9) !important;
}

.leaderboard-card :deep(.el-table__body-wrapper) {
  background: rgba(20, 24, 34, 0.76);
}

.leaderboard-card :deep(.el-table .cell) {
  font-size: 13px;
  letter-spacing: 0.2px;
}

.leaderboard-card :deep(.el-table td) {
  background: transparent;
  border-bottom: 1px solid rgba(212, 175, 55, 0.1);
  color: #e7ecf6;
}

.leaderboard-card :deep(.el-table--striped .el-table__body tr.el-table__row--striped td) {
  background: rgba(20, 24, 34, 0.3);
}

.leaderboard-card :deep(.el-table__row:hover > td) {
  background: rgba(212, 175, 55, 0.12) !important;
}

.leaderboard-card :deep(.el-tag) {
  border: none;
  background: rgba(42, 44, 64, 0.65);
  color: rgba(240, 240, 248, 0.85);
  font-weight: 600;
  letter-spacing: 0.3px;
}

.leaderboard-card :deep(.el-tag--success) {
  background: rgba(117, 241, 168, 0.18);
  color: #75f1a8;
}

.leaderboard-card :deep(.el-tag--danger) {
  background: rgba(255, 107, 107, 0.15);
  color: #ff6b6b;
}

.leaderboard-card :deep(.el-tag--primary) {
  background: rgba(212, 175, 55, 0.18);
  color: #ffeaa0;
}

.leaderboard-card :deep(.el-empty) {
  background: transparent;
}

.leaderboard-card :deep(.el-empty__description p) {
  color: rgba(240, 240, 248, 0.6);
}

.rank {
  font-size: 1.2rem;
  font-weight: bold;
}

.rank-1,
.rank-2,
.rank-3 {
  font-size: 1.5rem;
}

/* 桌面端适配 */
@media (min-width: 768px) {
  .station-header {
    margin: 0 auto 1.8rem auto;
    padding: 1.5rem 2rem;
    max-width: 600px;
  }

  .station-header h2 {
    font-size: 2.2rem;
    letter-spacing: 4px;
    margin-bottom: 0.8rem;
  }

  .station-header p {
    font-size: 1.15rem;
    letter-spacing: 1.5px;
  }
}

@media (min-width: 1200px) {
  .station-header {
    max-width: 650px;
  }
}

/* 移动端适配 */
@media (max-width: 768px) {
  .leaderboard-view {
    padding: 0.75rem;
  }

  .station-header {
    margin-bottom: 1rem;
  }

  .control-panel {
    padding: 0.75rem;
    margin-bottom: 1rem;
  }

  .lottery-filters {
    gap: 0.5rem;
  }

  .control-panel :deep(.el-radio-group) {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
  }

  .control-panel :deep(.el-radio-button) {
    margin-bottom: 0.25rem;
  }

  /* 个人汇总卡片 */
  .personal-summary {
    margin-bottom: 1.5rem;
  }

  .personal-summary h3 {
    font-size: 1.1rem;
    margin-bottom: 1rem;
  }

  .personal-summary :deep(.el-card__body) {
    padding: 1rem;
  }

  .personal-summary :deep(.el-row) {
    margin-left: -8px !important;
    margin-right: -8px !important;
  }

  .personal-summary :deep(.el-col) {
    padding-left: 8px !important;
    padding-right: 8px !important;
    margin-bottom: 0.75rem;
  }

  .stat-item {
    padding: 0.75rem 0.5rem;
  }

  .stat-label {
    font-size: 0.75rem;
    margin-bottom: 0.4rem;
    white-space: nowrap;
  }

  .stat-value {
    font-size: 1.1rem;
    word-break: keep-all;
  }

  /* 排行榜卡片 */
  .leaderboard-card {
    margin-bottom: 1.5rem;
  }

  .leaderboard-card h3 {
    font-size: 1.1rem;
    margin-bottom: 0.75rem;
  }

  .leaderboard-card :deep(.el-card__body) {
    padding: 1rem;
  }

  /* 表格样式优化 */
  .leaderboard-card :deep(.el-table) {
    font-size: 0.8rem;
  }

  .leaderboard-card :deep(.el-table th) {
    padding: 0.5rem 0;
    font-size: 0.75rem;
  }

  .leaderboard-card :deep(.el-table td) {
    padding: 0.6rem 0;
  }

  .leaderboard-card :deep(.el-table .cell) {
    padding: 0 0.3rem;
    line-height: 1.4;
    word-break: keep-all;
  }

  .leaderboard-card :deep(.el-tag) {
    padding: 0.15rem 0.35rem;
    font-size: 0.7rem;
    height: auto;
    line-height: 1.4;
    white-space: nowrap;
    display: inline-block;
  }

  /* 确保标签列有足够空间 */
  .leaderboard-card :deep(.el-table__cell) {
    overflow: visible;
  }

  .rank {
    font-size: 1rem;
  }

  .rank-1,
  .rank-2,
  .rank-3 {
    font-size: 1.2rem;
  }

  .leaderboard-card :deep(.el-empty) {
    padding: 2rem 1rem;
  }

  .leaderboard-card :deep(.el-empty__description) {
    font-size: 0.85rem;
  }
}

/* 超小屏幕优化 */
@media (max-width: 375px) {
  .stat-label {
    font-size: 0.7rem;
  }

  .stat-value {
    font-size: 1rem;
  }

  .leaderboard-card :deep(.el-table) {
    font-size: 0.75rem;
  }

  .leaderboard-card :deep(.el-tag) {
    font-size: 0.65rem;
    padding: 0.1rem 0.3rem;
  }
}
</style>
