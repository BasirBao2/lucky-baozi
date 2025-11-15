<template>
  <div class="achievement-page">
    <!-- 页头 -->
    <div class="page-header">
      <h1 class="page-title">🏆 成就系统</h1>
      <div class="stats-summary" v-if="stats">
        <div class="stat-item">
          <span class="stat-label">总成就</span>
          <span class="stat-value">{{ stats.total_achievements || 0 }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">已解锁</span>
          <span class="stat-value highlight">{{ stats.unlocked_achievements || 0 }}</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">完成度</span>
          <span class="stat-value">{{ (stats.completion_rate || 0).toFixed(1) }}%</span>
        </div>
        <div class="stat-item">
          <span class="stat-label">总积分</span>
          <span class="stat-value highlight">{{ stats.total_points || 0 }}</span>
        </div>
      </div>
    </div>
    
    <!-- 分类筛选 -->
    <div class="category-tabs">
      <button
        v-for="(cat, key) in categoryList"
        :key="key"
        :class="['tab-btn', { active: selectedCategory === key }]"
        @click="selectCategory(key)"
      >
        <span class="icon">{{ cat.icon }}</span>
        <span class="name">{{ cat.name }}</span>
        <span class="count">({{ getCategoryCount(key) }})</span>
      </button>
    </div>

    <!-- 状态筛选 -->
    <div class="status-filter">
      <button
        :class="['status-btn', { active: selectedStatus === 'all' }]"
        @click="selectStatus('all')"
      >
        全部
      </button>
      <button
        :class="['status-btn', { active: selectedStatus === 'unlocked' }]"
        @click="selectStatus('unlocked')"
      >
        ✅ 已解锁
      </button>
      <button
        :class="['status-btn', { active: selectedStatus === 'locked' }]"
        @click="selectStatus('locked')"
      >
        🔒 未解锁
      </button>
    </div>

    <!-- 成就列表 -->
    <div class="achievements-container">
      <div class="result-info">
        <span>共 {{ filteredAchievements.length }} 个成就</span>
        <span>当前显示第 {{ (currentPage - 1) * pageSize + 1 }}-{{ Math.min(currentPage * pageSize, filteredAchievements.length) }} 个</span>
      </div>

      <div class="achievements-grid">
        <AchievementCard
          v-for="achievement in paginatedAchievements"
          :key="achievement.code || achievement.achievement_code"
          :achievement="achievement"
          @claim="handleClaim"
        />
      </div>

      <!-- 分页 -->
      <div class="pagination" v-if="totalPages > 1">
        <el-pagination
          v-model:current-page="currentPage"
          :page-size="pageSize"
          :total="filteredAchievements.length"
          :page-sizes="[12, 24, 48, 96]"
          layout="prev, pager, next, sizes, total"
          @current-change="handlePageChange"
          @size-change="handleSizeChange"
        />
      </div>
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
const userStore = useUserStore()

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
      return {
        ...item,
        code: item.achievement_code || item.code || '',
        is_unlocked: unlocked || claimed,
        is_claimed: claimed,
      }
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

// 领取奖励
const handleClaim = async (achievement) => {
  const achievementCode = achievement?.code || achievement?.achievement_code
  if (!achievementCode) {
    ElMessage.error('未找到成就编号，无法领取')
    return
  }
  try {
    const res = await claimAchievementReward(achievementCode)
    if (res.success) {
      ElMessage.success('奖励领取成功！')
      await Promise.all([
        loadAchievements(),
        loadStats()
      ])
    
    }
  } catch (error) {
    ElMessage.error('领取奖励失败')
  }
}

// 初始化
onMounted(async () => {
  await Promise.all([loadAchievements(), loadStats()])
})
</script>

<style scoped>
.achievement-page {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  min-height: 100vh;
}

.page-header {
  margin-bottom: 30px;
}

.page-title {
  font-size: 36px;
  font-weight: bold;
  color: white;
  margin-bottom: 20px;
  text-align: center;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.2);
}

.stats-summary {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 15px;
}

.stat-item {
  background: rgba(255, 255, 255, 0.15);
  backdrop-filter: blur(10px);
  padding: 20px;
  border-radius: 12px;
  text-align: center;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.stat-label {
  display: block;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.8);
  margin-bottom: 8px;
}

.stat-value {
  display: block;
  font-size: 28px;
  font-weight: bold;
  color: white;
}

.stat-value.highlight {
  color: #ffd700;
}

.category-tabs {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 12px;
  margin-bottom: 20px;
}

.tab-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 16px 12px;
  background: rgba(255, 255, 255, 0.15);
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 12px;
  color: white;
  cursor: pointer;
  transition: all 0.3s ease;
  backdrop-filter: blur(10px);
  position: relative;
  overflow: hidden;
}

.tab-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.1), transparent);
  opacity: 0;
  transition: opacity 0.3s;
}

.tab-btn:hover::before {
  opacity: 1;
}

.tab-btn:hover {
  background: rgba(255, 255, 255, 0.25);
  transform: translateY(-3px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.3);
}

.tab-btn.active {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0.2));
  border-color: rgba(255, 215, 0, 0.6);
  box-shadow: 0 6px 24px rgba(255, 215, 0, 0.4);
  transform: translateY(-2px);
}

.tab-btn:active {
  transform: translateY(-1px);
}

.tab-btn .icon {
  font-size: 32px;
  line-height: 1;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
  transition: transform 0.3s;
}

.tab-btn:hover .icon {
  transform: scale(1.1);
}

.tab-btn.active .icon {
  transform: scale(1.15);
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1.15);
  }
  50% {
    transform: scale(1.2);
  }
}

.tab-btn .name {
  font-size: 14px;
  font-weight: 600;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  letter-spacing: 0.5px;
}

.tab-btn .count {
  font-size: 12px;
  opacity: 0.85;
  background: rgba(0, 0, 0, 0.2);
  padding: 2px 8px;
  border-radius: 10px;
  font-weight: 500;
}

.status-filter {
  display: flex;
  gap: 12px;
  justify-content: center;
  margin-bottom: 25px;
}

.status-btn {
  padding: 12px 28px;
  background: rgba(255, 255, 255, 0.12);
  border: 2px solid rgba(255, 255, 255, 0.25);
  border-radius: 24px;
  color: white;
  cursor: pointer;
  transition: all 0.3s ease;
  backdrop-filter: blur(10px);
  font-size: 15px;
  font-weight: 600;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  position: relative;
  overflow: hidden;
}

.status-btn::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: radial-gradient(circle at center, rgba(255, 255, 255, 0.15), transparent);
  opacity: 0;
  transition: opacity 0.3s;
}

.status-btn:hover::before {
  opacity: 1;
}

.status-btn:hover {
  background: rgba(255, 255, 255, 0.22);
  transform: translateY(-2px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.25);
}

.status-btn.active {
  background: linear-gradient(135deg, rgba(255, 215, 0, 0.35), rgba(255, 255, 255, 0.3));
  border-color: rgba(255, 215, 0, 0.7);
  box-shadow: 0 4px 20px rgba(255, 215, 0, 0.5);
  transform: translateY(-1px);
}

.status-btn:active {
  transform: translateY(0);
}

.achievements-container {
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border-radius: 16px;
  padding: 20px;
}

.result-info {
  display: flex;
  justify-content: space-between;
  color: white;
  font-size: 14px;
  margin-bottom: 15px;
  opacity: 0.9;
}

.achievements-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 16px;
  min-height: 400px;
  margin-bottom: 20px;
}

.pagination {
  display: flex;
  justify-content: center;
  padding: 20px 0;
}

.pagination :deep(.el-pagination) {
  background: rgba(255, 255, 255, 0.1);
  padding: 12px 20px;
  border-radius: 12px;
}

.pagination :deep(.el-pager li),
.pagination :deep(.btn-prev),
.pagination :deep(.btn-next),
.pagination :deep(.el-pagination__sizes .el-select) {
  background: rgba(255, 255, 255, 0.1);
  color: white;
  border: none;
}

.pagination :deep(.el-pager li.is-active) {
  background: rgba(255, 255, 255, 0.3);
}

.pagination :deep(.el-pagination__total),
.pagination :deep(.el-pagination__jump) {
  color: white;
}

@media (max-width: 768px) {
  .achievement-page {
    padding: 10px;
  }

  .page-title {
    font-size: 24px;
  }

  .category-tabs {
    grid-template-columns: repeat(auto-fill, minmax(90px, 1fr));
    gap: 8px;
  }

  .tab-btn {
    padding: 12px 8px;
    gap: 4px;
  }

  .tab-btn .icon {
    font-size: 28px;
  }

  .tab-btn .name {
    font-size: 12px;
  }

  .tab-btn .count {
    font-size: 10px;
    padding: 1px 6px;
  }

  .status-filter {
    flex-wrap: wrap;
    gap: 8px;
  }

  .status-btn {
    padding: 10px 20px;
    font-size: 14px;
  }

  .achievements-grid {
    grid-template-columns: 1fr;
  }
}
</style>
