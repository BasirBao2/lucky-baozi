<template>
  <div class="achievement-page">
    <!-- 页头 -->
    <div class="page-header">
      <h1 class="page-title">🏆 成就系统</h1>
      <p class="page-subtitle">解锁成就，获取专属奖励，提升你的游戏体验</p>
    </div>

    <!-- 主容器：左侧筛选 + 右侧内容 -->
    <div class="main-container">
      <!-- 左侧筛选栏 -->
      <aside class="sidebar" :class="{ collapsed: sidebarCollapsed }">
        <!-- 折叠按钮（移动端） -->
        <button class="sidebar-toggle" @click="toggleSidebar">
          <span>{{ sidebarCollapsed ? '📂' : '📁' }}</span>
        </button>

        <div class="sidebar-content">
          <!-- 统计卡片 -->
          <div class="stats-card">
            <div class="stats-header">
              <span class="stats-icon">📊</span>
              <span class="stats-title">我的成就</span>
            </div>
            <div class="stats-grid" v-if="stats">
              <div class="stat-item">
                <span class="stat-label">总数</span>
                <span class="stat-value">{{ stats.total_achievements || 0 }}</span>
              </div>
              <div class="stat-item highlight">
                <span class="stat-label">已解锁</span>
                <span class="stat-value">{{ stats.unlocked_achievements || 0 }}</span>
              </div>
              <div class="stat-item full-width">
                <span class="stat-label">完成度</span>
                <div class="progress-bar">
                  <div class="progress-fill" :style="{ width: `${stats.completion_rate || 0}%` }"></div>
                  <span class="progress-text">{{ (stats.completion_rate || 0).toFixed(1) }}%</span>
                </div>
              </div>
              <div class="stat-item highlight full-width">
                <span class="stat-label">总积分</span>
                <span class="stat-value large">{{ stats.total_points || 0 }}</span>
              </div>
            </div>
          </div>

          <!-- 分类筛选 -->
          <div class="filter-section">
            <div class="filter-title">
              <span class="icon">🎯</span>
              <span>成就分类</span>
            </div>
            <div class="category-list">
              <button
                v-for="(cat, key) in categoryList"
                :key="key"
                :class="['category-item', { active: selectedCategory === key }]"
                @click="selectCategory(key)"
              >
                <span class="category-icon">{{ cat.icon }}</span>
                <span class="category-name">{{ cat.name }}</span>
                <span class="category-count">{{ getCategoryCount(key) }}</span>
              </button>
            </div>
          </div>

          <!-- 状态筛选 -->
          <div class="filter-section">
            <div class="filter-title">
              <span class="icon">🔍</span>
              <span>解锁状态</span>
            </div>
            <div class="status-list">
              <button
                :class="['status-item', { active: selectedStatus === 'all' }]"
                @click="selectStatus('all')"
              >
                <span class="status-icon">🎮</span>
                <span class="status-name">全部</span>
              </button>
              <button
                :class="['status-item', { active: selectedStatus === 'unlocked' }]"
                @click="selectStatus('unlocked')"
              >
                <span class="status-icon">✅</span>
                <span class="status-name">已解锁</span>
              </button>
              <button
                :class="['status-item', { active: selectedStatus === 'locked' }]"
                @click="selectStatus('locked')"
              >
                <span class="status-icon">🔒</span>
                <span class="status-name">未解锁</span>
              </button>
            </div>
          </div>
        </div>
      </aside>

      <!-- 右侧成就列表 -->
      <main class="content-area">
        <div class="content-header">
          <div class="result-info">
            <span class="info-badge">共 {{ filteredAchievements.length }} 个成就</span>
            <span class="info-text">当前显示第 {{ (currentPage - 1) * pageSize + 1 }}-{{ Math.min(currentPage * pageSize, filteredAchievements.length) }} 个</span>
          </div>
          <div class="view-controls">
            <el-button
              type="primary"
              :loading="claimingAll"
              :disabled="claimingAll || claimableCount === 0"
              @click="handleClaimAll"
            >
              <template v-if="claimableCount > 0">
                一键领取 ({{ claimableCount }})
              </template>
              <template v-else>
                无可领取
              </template>
            </el-button>
            <el-select v-model="pageSize" @change="handleSizeChange" size="small" style="width: 120px;">
              <el-option :value="12" label="12 / 页" />
              <el-option :value="24" label="24 / 页" />
              <el-option :value="48" label="48 / 页" />
            </el-select>
          </div>
        </div>

        <div class="achievements-grid">
          <AchievementCard
            v-for="achievement in paginatedAchievements"
            :key="achievement.code || achievement.achievement_code"
            :achievement="achievement"
            :loading="claimingAchievementCode === (achievement.code || achievement.achievement_code)"
            @claim="handleClaim"
          />
        </div>

        <!-- 分页 -->
        <div class="pagination" v-if="totalPages > 1">
          <el-pagination
            v-model:current-page="currentPage"
            :page-size="pageSize"
            :total="filteredAchievements.length"
            layout="prev, pager, next, jumper"
            @current-change="handlePageChange"
          />
        </div>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import AchievementCard from '@/components/achievements/AchievementCard.vue'
import { 
  getAchievements, 
  getAchievementStats,
  claimAchievementReward
} from '@/api/achievement'
import { useUserStore } from '@/stores/user'

// 数据
const achievements = ref([])
const stats = ref(null)
const selectedCategory = ref('all')
const selectedStatus = ref('all')
const currentPage = ref(1)
const pageSize = ref(12)
const sidebarCollapsed = ref(false)
const claimingAchievementCode = ref('')
const claimingAll = ref(false)
const userStore = useUserStore()

const isAchievementUnlocked = (achievement = {}) => {
  if (achievement.is_claimed) return true
  if (typeof achievement.is_unlocked === 'boolean') {
    return achievement.is_unlocked
  }
  if (achievement.unlocked_at) return true
  const current = Number(achievement.progress_current ?? achievement.current ?? 0)
  const target = Number(
    achievement.progress_target ??
    achievement.target ??
    achievement.condition_value ??
    0
  )
  return target > 0 && current >= target
}

const canClaimAchievement = (achievement = {}) => {
  return isAchievementUnlocked(achievement) && !achievement.is_claimed
}

const claimableCount = computed(() =>
  achievements.value.filter(canClaimAchievement).length
)

// 分类列表
const categoryList = {
  all: { name: '全部', icon: '🎯' },
  newbie: { name: '新手', icon: '👶' },
  sign_in: { name: '签到', icon: '✅' },
  lottery: { name: '抽奖', icon: '🎰' },
  lucky_code: { name: '幸运密码', icon: '🔐' },
  item: { name: '道具', icon: '🎁' },
  wealth: { name: '财富', icon: '💰' },
  fortune: { name: '财神', icon: '🎊' },
  rank: { name: '排行榜', icon: '🏆' },
  luck: { name: '时运', icon: '🍀' },
  unlucky: { name: '衰神', icon: '😢' }
}

// 获取分类数量
const getCategoryCount = (category) => {
  if (category === 'all') return achievements.value.length
  return achievements.value.filter(a => a.category === category).length
}

// 筛选成就
const filteredAchievements = computed(() => {
  let result = achievements.value

  // 分类筛选
  if (selectedCategory.value !== 'all') {
    result = result.filter(a => a.category === selectedCategory.value)
  }

  // 状态筛选
  if (selectedStatus.value === 'unlocked') {
    result = result.filter(a => a.is_unlocked)
  } else if (selectedStatus.value === 'locked') {
    result = result.filter(a => !a.is_unlocked)
  }

  return result
})

// 分页后的成就
const paginatedAchievements = computed(() => {
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return filteredAchievements.value.slice(start, end)
})

// 总页数
const totalPages = computed(() => {
  return Math.ceil(filteredAchievements.value.length / pageSize.value)
})

// 切换分类
const selectCategory = (category) => {
  selectedCategory.value = category
  currentPage.value = 1
}

// 切换状态
const selectStatus = (status) => {
  selectedStatus.value = status
  currentPage.value = 1
}

// 切换页码
const handlePageChange = (page) => {
  currentPage.value = page
  window.scrollTo({ top: 0, behavior: 'smooth' })
}

// 切换每页显示数量
const handleSizeChange = (size) => {
  pageSize.value = size
  currentPage.value = 1
}

// 切换侧边栏折叠状态
const toggleSidebar = () => {
  sidebarCollapsed.value = !sidebarCollapsed.value
}

// 加载成就
const loadAchievements = async () => {
  try {
    const res = await getAchievements()
    const list = res?.achievements || []
    achievements.value = list.map((item) => {
      const unlocked = typeof item?.is_unlocked === 'boolean'
        ? item.is_unlocked
        : Boolean(item?.unlocked_at)
      const claimed = typeof item?.is_claimed === 'boolean'
        ? item.is_claimed
        : Boolean(item?.claimed_at)
      const normalized = {
        ...item,
        code: item.achievement_code || item.code || '',
        progress_current: item.progress_current ?? 0,
        progress_target: item.progress_target ?? item.condition_value ?? 0,
        is_unlocked: unlocked || claimed,
        is_claimed: claimed,
      }
      normalized.is_unlocked = isAchievementUnlocked(normalized)
      return normalized
    })
  } catch (error) {
    console.error('加载成就失败:', error)
    ElMessage.error('加载成就列表失败')
  }
}

// 加载统计
const loadStats = async () => {
  try {
    stats.value = await getAchievementStats()
  } catch (error) {
    console.error('加载统计失败:', error)
  }
}

const refreshAchievementData = async () => {
  await Promise.all([
    loadAchievements(),
    loadStats()
  ])
}

const claimAchievementCode = async (achievementCode) => {
  const res = await claimAchievementReward(achievementCode)
  if (!res?.success) {
    const msg = res?.message || '领取失败，请稍后再试'
    throw new Error(msg)
  }
  return res
}

// 领取奖励
const handleClaim = async (achievement) => {
  const achievementCode = achievement?.code || achievement?.achievement_code
  if (!achievementCode) {
    ElMessage.error('未找到成就编号，无法领取')
    return
  }
  
  // 检查是否已解锁
  if (!isAchievementUnlocked(achievement)) {
    ElMessage.warning('该成就尚未解锁')
    return
  }
  
  // 检查是否已领取
  if (achievement.is_claimed) {
    ElMessage.info('该成就奖励已领取')
    return
  }
  
  if (claimingAchievementCode.value === achievementCode) {
    return
  }
  
  try {
    claimingAchievementCode.value = achievementCode
    const res = await claimAchievementCode(achievementCode)
    ElMessage.success(res.message || '奖励领取成功！')
    await refreshAchievementData()
    
  } catch (error) {
    const serverMsg = error?.response?.data?.detail || error?.response?.data?.message || error?.message
    ElMessage.error(serverMsg || '领取奖励失败')
  } finally {
    if (claimingAchievementCode.value === achievementCode) {
      claimingAchievementCode.value = ''
    }
  }
}

const handleClaimAll = async () => {
  const targets = achievements.value.filter(canClaimAchievement)
  if (!targets.length) {
    ElMessage.info('当前没有可领取的成就')
    return
  }

  claimingAll.value = true
  let successCount = 0
  let failCount = 0

  for (const achievement of targets) {
    const achievementCode = achievement?.code || achievement?.achievement_code
    if (!achievementCode) {
      failCount += 1
      continue
    }

    try {
      claimingAchievementCode.value = achievementCode
      await claimAchievementCode(achievementCode)
      successCount += 1
    } catch (error) {
      failCount += 1
      console.error(`领取成就 ${achievementCode} 失败:`, error)
    }
  }

  claimingAchievementCode.value = ''
  claimingAll.value = false

  await refreshAchievementData()
    

  if (successCount > 0) {
    ElMessage.success(`成功领取 ${successCount} 个成就奖励`)
  }
  if (failCount > 0) {
    ElMessage.warning(`${failCount} 个成就领取失败，请稍后重试`)
  }
}

// 初始化
onMounted(async () => {
  await Promise.all([loadAchievements(), loadStats()])
})
</script>

<style scoped lang="scss">
@use './LuckyCode/_styles-override' as *;

.achievement-page {
  @include lucky-page-shell;
  padding-top: 30px;
}

.page-header {
  text-align: center;
  margin-bottom: 32px;
}

.page-title {
  @include section-title;
  font-size: 42px;
  margin-bottom: 12px;
}

.page-subtitle {
  font-size: 15px;
  color: rgba(240, 240, 248, 0.7);
  letter-spacing: 0.5px;
  margin: 0;
}

// 主容器：左右分栏布局
.main-container {
  display: flex;
  gap: 24px;
  align-items: flex-start;
}

// ========== 左侧筛选栏 ==========
.sidebar {
  flex-shrink: 0;
  width: 320px;
  position: sticky;
  top: 30px;
  transition: all 0.4s $transition;
  
  @media (max-width: 1024px) {
    width: 280px;
  }
  
  @media (max-width: 768px) {
    position: fixed;
    top: 0;
    left: 0;
    bottom: 0;
    width: 300px;
    z-index: 1000;
    background: rgba(12, 15, 25, 0.98);
    backdrop-filter: blur(20px);
    padding: 20px;
    box-shadow: 4px 0 32px rgba(0, 0, 0, 0.5);
    transform: translateX(0);
    
    &.collapsed {
      transform: translateX(-100%);
    }
  }
}

.sidebar-toggle {
  display: none;
  
  @media (max-width: 768px) {
    display: flex;
    align-items: center;
    justify-content: center;
    position: absolute;
    top: 20px;
    right: -50px;
    width: 44px;
    height: 44px;
    background: rgba(212, 175, 55, 0.2);
    border: 1px solid rgba(212, 175, 55, 0.3);
    border-radius: 0 12px 12px 0;
    backdrop-filter: blur(10px);
    font-size: 20px;
    cursor: pointer;
    transition: $transition;
    
    &:hover {
      background: rgba(212, 175, 55, 0.3);
    }
  }
}

.sidebar-content {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

// 统计卡片
.stats-card {
  @include glass-card;
  padding: 20px;
  border: 1px solid rgba(212, 175, 55, 0.22);
}

.stats-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  
  .stats-icon {
    font-size: 24px;
  }
  
  .stats-title {
    font-size: 18px;
    font-weight: 700;
    color: #f5edd8;
    letter-spacing: 0.5px;
  }
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 14px;
  background: rgba(24, 26, 40, 0.6);
  border: 1px solid rgba(212, 175, 55, 0.18);
  border-radius: 12px;
  text-align: center;
  
  &.full-width {
    grid-column: 1 / -1;
  }
  
  &.highlight {
    background: rgba(212, 175, 55, 0.12);
    border-color: rgba(212, 175, 55, 0.3);
  }
  
  .stat-label {
    font-size: 12px;
    color: rgba(240, 240, 248, 0.65);
    letter-spacing: 0.5px;
    text-transform: uppercase;
  }
  
  .stat-value {
    font-size: 24px;
    font-weight: 800;
    color: #ffeaa0;
    letter-spacing: 0.5px;
    
    &.large {
      font-size: 28px;
      background: linear-gradient(135deg, #ffeaa0, #d4af37);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
    }
  }
  
  .progress-bar {
    position: relative;
    height: 24px;
    background: rgba(0, 0, 0, 0.3);
    border-radius: 12px;
    overflow: hidden;
    margin-top: 4px;
  }
  
  .progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #d4af37, #7a5d24);
    border-radius: 12px;
    transition: width 0.6s ease;
  }
  
  .progress-text {
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    font-size: 13px;
    font-weight: 700;
    color: #fff;
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
  }
}

// 筛选区块
.filter-section {
  @include glass-card;
  padding: 18px;
  border: 1px solid rgba(212, 175, 55, 0.18);
}

.filter-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  font-size: 15px;
  font-weight: 700;
  color: #f5edd8;
  letter-spacing: 0.5px;
  
  .icon {
    font-size: 18px;
  }
}

// 分类列表
.category-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.category-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: rgba(24, 26, 40, 0.5);
  border: 1px solid rgba(212, 175, 55, 0.12);
  border-radius: 10px;
  color: rgba(240, 240, 248, 0.8);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: $transition;
  
  &:hover {
    background: rgba(212, 175, 55, 0.15);
    border-color: rgba(212, 175, 55, 0.25);
    transform: translateX(4px);
  }
  
  &.active {
    background: linear-gradient(135deg, rgba(212, 175, 55, 0.25), rgba(122, 93, 36, 0.2));
    border-color: rgba(212, 175, 55, 0.4);
    color: #ffeaa0;
    box-shadow: 0 4px 12px rgba(212, 175, 55, 0.2);
  }
  
  .category-icon {
    font-size: 20px;
  }
  
  .category-name {
    flex: 1;
  }
  
  .category-count {
    padding: 2px 8px;
    background: rgba(0, 0, 0, 0.25);
    border-radius: 8px;
    font-size: 12px;
    font-weight: 700;
  }
}

// 状态列表
.status-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  background: rgba(24, 26, 40, 0.5);
  border: 1px solid rgba(212, 175, 55, 0.12);
  border-radius: 10px;
  color: rgba(240, 240, 248, 0.8);
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: $transition;
  
  &:hover {
    background: rgba(212, 175, 55, 0.15);
    border-color: rgba(212, 175, 55, 0.25);
    transform: translateX(4px);
  }
  
  &.active {
    background: linear-gradient(135deg, rgba(212, 175, 55, 0.25), rgba(122, 93, 36, 0.2));
    border-color: rgba(212, 175, 55, 0.4);
    color: #ffeaa0;
    box-shadow: 0 4px 12px rgba(212, 175, 55, 0.2);
  }
  
  .status-icon {
    font-size: 18px;
  }
  
  .status-name {
    flex: 1;
  }
}

// ========== 右侧内容区域 ==========
.content-area {
  flex: 1;
  min-width: 0; // 防止 flex 子元素溢出
}

.content-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 20px;
  padding: 16px 20px;
  @include glass-card;
  border: 1px solid rgba(212, 175, 55, 0.2);
  
  @media (max-width: 768px) {
    flex-direction: column;
    gap: 12px;
    align-items: stretch;
  }
}

.result-info {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  
  .info-badge {
    @include pill-badge(linear-gradient(135deg, rgba(212, 175, 55, 0.3), rgba(122, 93, 36, 0.2)));
  }
  
  .info-text {
    font-size: 13px;
    color: rgba(240, 240, 248, 0.7);
  }
}

.view-controls {
  display: flex;
  align-items: center;
  gap: 12px;
}

.achievements-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 18px;
  min-height: 300px;
  
  @media (max-width: 1200px) {
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  }
  
  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
}

.pagination {
  display: flex;
  justify-content: center;
  padding: 24px 0 0;
  margin-top: 24px;
  border-top: 1px solid rgba(212, 175, 55, 0.15);
}

// Element Plus 样式覆盖
:deep(.el-pagination) {
  .btn-prev,
  .btn-next,
  .el-pager li {
    background: rgba(24, 26, 40, 0.6);
    border: 1px solid rgba(212, 175, 55, 0.18);
    color: rgba(240, 240, 248, 0.9);
    
    &:hover {
      background: rgba(212, 175, 55, 0.2);
      border-color: rgba(212, 175, 55, 0.3);
    }
    
    &.is-active {
      background: linear-gradient(135deg, rgba(212, 175, 55, 0.35), rgba(122, 93, 36, 0.25));
      border-color: rgba(212, 175, 55, 0.5);
      color: #ffeaa0;
    }
  }
  
  .el-pagination__jump {
    color: rgba(240, 240, 248, 0.8);
  }
}

// 响应式布局
@media (max-width: 1024px) {
  .main-container {
    gap: 20px;
  }
}

@media (max-width: 768px) {
  .achievement-page {
    padding: 15px 10px;
  }
  
  .page-title {
    font-size: 32px;
  }
  
  .page-subtitle {
    font-size: 14px;
  }
  
  .main-container {
    gap: 0;
  }
  
  .content-area {
    width: 100%;
  }
}
</style>
