<template>
  <div class="sign-station">
    <div class="sign-info">
      <p class="info-text">每日修炼可获得 500-1000 灵石奖励</p>
      <el-button text @click="showRulesDialog = true" class="rules-btn">
        📋 查看规则
      </el-button>
    </div>

    <!-- 签到统计 -->
    <div class="sign-stats">
      <el-card class="stats-card" v-loading="loading">
        <div class="stats-grid">
          <div class="stat-item">
            <div class="stat-label">连续签到</div>
            <div class="stat-value">{{ signStats.current_streak }} 天</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">最长连续</div>
            <div class="stat-value">{{ signStats.max_streak }} 天</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">累计签到</div>
            <div class="stat-value">{{ signStats.total_signs }} 次</div>
          </div>
          <div class="stat-item">
            <div class="stat-label">本月补签</div>
            <div class="stat-value">{{ signStats.makeup_remaining }}/3 次</div>
          </div>
        </div>
      </el-card>
    </div>

    <div class="sign-action">
      <el-card class="sign-card">
        <div class="sign-content">
          <div class="sign-icon">
            <el-icon :size="80" :color="signData.today_signed ? '#67C23A' : '#409EFF'">
              <component :is="signData.today_signed ? 'CircleCheckFilled' : 'Calendar'" />
            </el-icon>
          </div>

          <div v-if="signData.today_signed" class="signed-info">
            <h3>✅ 今日已签到</h3>
            <p class="reward-text">获得灵石: {{ signData.today_reward }} 枚</p>
            <el-tag type="success" size="large">明日再来签到</el-tag>
            <div class="makeup-section">
              <el-button
                type="warning"
                size="default"
                @click="showMakeupDialog = true"
                :disabled="signStats.makeup_remaining <= 0"
              >
                💎 补签记录 ({{ signStats.makeup_remaining }}/3)
              </el-button>
            </div>
          </div>

          <div v-else class="unsigned-info">
            <h3>🎁 今日未签到</h3>
            <p>点击按钮完成今日签到</p>
            <el-button
              type="primary"
              size="large"
              :loading="signing"
              @click="handleSign"
            >
              立即签到
            </el-button>
            <div class="makeup-section">
              <el-button
                type="warning"
                size="default"
                @click="showMakeupDialog = true"
                :disabled="signStats.makeup_remaining <= 0"
              >
                💎 补签记录 ({{ signStats.makeup_remaining }}/3)
              </el-button>
            </div>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 签到历史 -->
    <div class="sign-history">
      <h3>📅 签到历史</h3>
      <div class="table-responsive">
      <el-table
        :data="paginatedHistory"
        class="sign-history-table"
        v-loading="loading"
        empty-text="暂无签到记录"
      >
        <el-table-column prop="sign_date" label="日期" min-width="100" />
        <el-table-column prop="reward" label="灵石" width="85" align="center">
          <template #default="{ row }">
            <el-tag type="success" size="small">{{ row.reward }}枚</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.is_makeup ? 'warning' : 'info'" size="small">
              {{ row.is_makeup ? '补签' : '签到' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="80" align="center">
          <template #default="{ row }">
            <el-tag :type="row.status === 'completed' ? 'success' : 'info'" size="small">
              {{ row.status === 'completed' ? '已完成' : '待处理' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>
      </div>

      <!-- 分页 -->
      <el-pagination
        v-if="totalRecords > pageSize"
        class="pagination"
        :current-page="currentPage"
        :page-size="pageSize"
        :total="totalRecords"
        layout="prev, pager, next"
        @current-change="handlePageChange"
      />
    </div>

    <!-- 补签弹窗 -->
    <el-dialog
      v-model="showMakeupDialog"
      title="💎 补签记录"
      width="650px"
      :close-on-click-modal="true"
      destroy-on-close
    >
      <div class="makeup-dialog-content">
        <div class="makeup-stats">
          <div class="stat-box">
            <span class="stat-icon">💎</span>
            <div class="stat-info">
              <span class="stat-label">补签费用</span>
              <span class="stat-value cost">77 灵石</span>
            </div>
          </div>
          <div class="stat-box">
            <span class="stat-icon">🎁</span>
            <div class="stat-info">
              <span class="stat-label">补签奖励</span>
              <span class="stat-value reward">30-60 灵石</span>
            </div>
          </div>
          <div class="stat-box">
            <span class="stat-icon">🔢</span>
            <div class="stat-info">
              <span class="stat-label">剩余次数</span>
              <span class="stat-value">{{ signStats.makeup_remaining }} / 3</span>
            </div>
          </div>
        </div>

        <el-form :model="makeupForm" class="makeup-form">
          <el-form-item label="📅 选择补签日期">
            <el-date-picker
              v-model="makeupForm.date"
              type="date"
              placeholder="选择要补签的日期"
              :disabled-date="disabledDate"
              value-format="YYYY-MM-DD"
              style="width: 100%"
            />
          </el-form-item>
        </el-form>

        <div class="makeup-tips">
          <div class="tips-header">
            <span class="tips-icon">💡</span>
            <span class="tips-title">补签说明</span>
          </div>
          <div class="tips-grid">
            <div class="tip-item">
              <span class="tip-dot"></span>
              <span>每月最多 <strong>3次</strong></span>
            </div>
            <div class="tip-item">
              <span class="tip-dot"></span>
              <span>限 <strong>最近30天</strong></span>
            </div>
            <div class="tip-item">
              <span class="tip-dot"></span>
              <span>恢复连续天数</span>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="makeup-footer">
          <el-button @click="showMakeupDialog = false" class="cancel-btn">取消</el-button>
          <el-button
            type="primary"
            @click="handleMakeup"
            :loading="makingUp"
            :disabled="!makeupForm.date || signStats.makeup_remaining <= 0"
            class="confirm-btn"
          >
            <span v-if="!makingUp">确认补签 (-77 灵石)</span>
            <span v-else>补签中...</span>
          </el-button>
        </div>
      </template>
    </el-dialog>

    <!-- 规则说明弹窗 -->
    <el-dialog
      v-model="showRulesDialog"
      title="📋 签到规则说明"
      width="680px"
      class="dark-gold-dialog"
      :close-on-click-modal="true"
      destroy-on-close
    >
      <div class="rules-content">
        <div class="rules-grid">
          <section class="rule-section">
            <div class="rule-header">
              <span class="rule-icon">🎁</span>
              <h4>每日修炼</h4>
            </div>
            <ul class="rule-list">
              <li>每天签到一次，随机 <span class="highlight">500-1000 灵石</span></li>
              <li>连续签到累积天数，触发福利</li>
              <li>断签后连续天数清零</li>
            </ul>
          </section>

          <section class="rule-section">
            <div class="rule-header">
              <span class="rule-icon">💰</span>
              <h4>补签功能</h4>
            </div>
            <ul class="rule-list">
              <li>费用：<span class="highlight-warn">77 灵石</span> / 限制：<span class="highlight-warn">3次/月</span></li>
              <li>时间：只能补签 <span class="highlight-warn">最近30天</span></li>
              <li>奖励：<span class="highlight">30-60 灵石</span> / 恢复连续天数</li>
            </ul>
          </section>
        </div>

        <section class="rule-section achievement-section">
          <div class="rule-header">
            <span class="rule-icon">🏆</span>
            <h4>连续签到成就</h4>
          </div>
          <div class="achievement-grid">
            <div class="achievement-item">
              <span class="days">7天</span>
              <span class="reward">200$</span>
            </div>
            <div class="achievement-item">
              <span class="days">15天</span>
              <span class="reward">500$</span>
            </div>
            <div class="achievement-item">
              <span class="days">30天</span>
              <span class="reward">1500$</span>
            </div>
            <div class="achievement-item special">
              <span class="days">100天</span>
              <span class="reward">10000$</span>
            </div>
          </div>
        </section>

        <section class="rule-section tips-section">
          <div class="rule-header">
            <span class="rule-icon">💡</span>
            <h4>温馨提示</h4>
          </div>
          <ul class="rule-list tips-list">
            <li>合理使用补签功能，维持连续签到天数</li>
            <li>每月初补签次数自动重置</li>
            <li>签到历史可在页面底部查看</li>
          </ul>
        </section>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { CircleCheckFilled, Calendar } from '@element-plus/icons-vue'
import { sign, makeupSign, getSignStats, checkTodaySign, getSignHistory } from '@/api/sign'
import { useDashboardStore } from '@/stores/dashboard'
import { useUserStore } from '@/stores/user'

const dashboardStore = useDashboardStore()
const userStore = useUserStore()
const signing = ref(false)
const makingUp = ref(false)
const showMakeupDialog = ref(false)
const showRulesDialog = ref(false)
const loading = ref(false)

const signData = computed(() => dashboardStore.signData)

// 签到统计
const signStats = ref({
  current_streak: 0,
  max_streak: 0,
  total_signs: 0,
  makeup_count_month: 0,
  makeup_remaining: 3,
  last_sign_date: null
})

// 补签表单
const makeupForm = ref({
  date: null
})

// 分页配置
const currentPage = ref(1)
const pageSize = ref(10)
const totalRecords = ref(0)

// 分页后的历史数据
const paginatedHistory = computed(() => {
  const history = signData.value.history || []
  totalRecords.value = history.length
  const start = (currentPage.value - 1) * pageSize.value
  const end = start + pageSize.value
  return history.slice(start, end)
})

// 分页改变
const handlePageChange = (page) => {
  currentPage.value = page
}

// 加载签到数据
const loadSignData = async () => {
  loading.value = true
  try {
    // 并行加载签到状态、历史和统计（加载最近30条记录）
    const [todayStatus, history, stats] = await Promise.all([
      checkTodaySign(),
      getSignHistory(30),
      getSignStats()
    ])

    // 更新签到数据
    dashboardStore.updateSignData({
      today_signed: todayStatus.signed,
      today_reward: todayStatus.reward || 0,
      history: history
    })

    // 更新统计
    signStats.value = stats
  } catch (error) {
    console.error('加载签到数据失败', error)
    ElMessage.error('加载签到数据失败，请刷新重试')
  } finally {
    loading.value = false
  }
}

// 加载签到统计
const loadSignStats = async () => {
  try {
    const response = await getSignStats()
    signStats.value = response
  } catch (error) {
    console.error('加载签到统计失败', error)
  }
}

// 禁用日期选择
const disabledDate = (time) => {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  thirtyDaysAgo.setHours(0, 0, 0, 0)

  // 禁用今天及以后的日期
  if (time.getTime() >= today.getTime()) {
    return true
  }

  // 禁用30天以前的日期
  if (time.getTime() < thirtyDaysAgo.getTime()) {
    return true
  }

  // 禁用已签到的日期
  const dateStr = time.toISOString().split('T')[0]
  const alreadySigned = signData.value.history?.some(
    record => record.sign_date === dateStr
  )

  return alreadySigned
}

const handleSign = async () => {
  signing.value = true
  try {
    const response = await sign()

    if (response.success) {
      ElMessage.success(response.message)

      // 更新数据
      dashboardStore.updateSignData({
        today_signed: true,
        today_reward: response.reward,
        history: response.sign_history
      })
      userStore.updateBalance(response.current_balance)

      // 重新加载签到统计
      await loadSignStats()
    }
  } catch (error) {
    const detail = error.response?.data?.detail
    if (detail && typeof detail === 'object') {
      ElMessage.warning(detail.message || '签到失败')

      // 如果已签到，更新状态
      if (detail.code === 'ALREADY_SIGNED') {
        dashboardStore.updateSignData({
          today_signed: true,
          today_reward: detail.reward,
          history: detail.sign_history || []
        })
      }
    } else {
      ElMessage.error('签到失败，请重试')
    }
  } finally {
    signing.value = false
  }
}

const handleMakeup = async () => {
  if (!makeupForm.value.date) {
    ElMessage.warning('请选择要补签的日期')
    return
  }

  try {
    await ElMessageBox.confirm(
      `确认补签 ${makeupForm.value.date}？将扣除 77$ 余额`,
      '确认补签',
      {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    makingUp.value = true
    const response = await makeupSign(makeupForm.value.date)

    if (response.success) {
      ElMessage.success(response.message)

      // 更新数据
      dashboardStore.updateSignData({
        today_signed: signData.value.today_signed,
        today_reward: signData.value.today_reward,
        history: response.sign_history
      })
      userStore.updateBalance(response.current_balance)

      // 更新统计
      await loadSignStats()

      // 关闭弹窗并重置表单
      showMakeupDialog.value = false
      makeupForm.value.date = null
    }
  } catch (error) {
    if (error === 'cancel') {
      return
    }

    const detail = error.response?.data?.detail
    if (detail && typeof detail === 'object') {
      ElMessage.error(detail.message || '补签失败')
    } else {
      ElMessage.error('补签失败，请重试')
    }
  } finally {
    makingUp.value = false
  }
}

onMounted(() => {
  // 加载完整的签到数据
  loadSignData()
})
</script>

<style scoped>
.sign-station {
  width: 100%;
  max-width: none;
  margin: 0;
}

.sign-info {
  text-align: center;
  margin-bottom: 1.5rem;
}

.info-text {
  color: #666;
  font-size: 0.95rem;
  line-height: 1.6;
  margin: 0 0 0.5rem 0;
}

.rules-btn {
  font-size: 0.9rem;
  color: #ffeaa0;
}

/* 签到统计 */
.sign-stats {
  margin-bottom: 1.5rem;
}

.stats-card {
  border-radius: 16px;
  background: rgba(15, 18, 30, 0.92);
  border: 1px solid rgba(212, 175, 55, 0.2);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 1rem;
}

.stat-item {
  text-align: center;
  padding: 0.5rem;
}

.stat-label {
  font-size: 0.85rem;
  color: rgba(240, 240, 248, 0.6);
  margin-bottom: 0.5rem;
}

.stat-value {
  font-size: 1.5rem;
  font-weight: bold;
  color: #ffeaa0;
}

.makeup-section {
  margin-top: 1rem;
}

/* 补签弹窗样式 */
.makeup-dialog-content {
  padding: 0.5rem 0;
}

.makeup-info {
  background: rgba(212, 175, 55, 0.1);
  padding: 1rem;
  border-radius: 8px;
  margin-bottom: 1.5rem;
}

.makeup-info p {
  margin: 0.5rem 0;
  color: rgba(240, 240, 248, 0.85);
}

.makeup-info .highlight {
  color: #ffeaa0;
  font-weight: bold;
  font-size: 1.1rem;
}

.makeup-tips {
  margin-top: 1.5rem;
  padding: 1rem;
  background: rgba(15, 18, 30, 0.5);
  border-radius: 8px;
}

.tip-title {
  font-weight: bold;
  color: #ffeaa0;
  margin-bottom: 0.5rem;
}

.makeup-tips ul {
  margin: 0;
  padding-left: 1.5rem;
  color: rgba(240, 240, 248, 0.75);
}

.makeup-tips li {
  margin: 0.5rem 0;
  line-height: 1.6;
}

/* 规则弹窗样式 */
.rules-content {
  padding: 0.5rem 0;
}

.rules-content section {
  margin-bottom: 1.5rem;
}

.rules-content h4 {
  color: #ffeaa0;
  margin-bottom: 0.75rem;
  font-size: 1.1rem;
}

.rules-content ul {
  margin: 0;
  padding-left: 1.5rem;
  color: rgba(240, 240, 248, 0.8);
}

.rules-content li {
  margin: 0.5rem 0;
  line-height: 1.8;
}

.sign-action {
  margin-bottom: 2rem;
}

.sign-card {
  border-radius: 12px;
}

.sign-content {
  text-align: center;
  padding: 2rem 0;
}

.sign-icon {
  margin-bottom: 1.5rem;
}

.signed-info h3,
.unsigned-info h3 {
  font-size: 1.5rem;
  margin-bottom: 1rem;
  color: #333;
}

.reward-text {
  font-size: 1.3rem;
  color: #67C23A;
  font-weight: bold;
  margin-bottom: 1rem;
}

.unsigned-info p {
  color: #666;
  margin-bottom: 1.5rem;
}

.sign-history {
  margin-top: 2rem;
  padding: 0 1rem;
}

.sign-history h3 {
  font-size: 1.3rem;
  margin-bottom: 1rem;
  color: #ffeaa0;
}

/* 暗金风格覆盖 */
.sign-station {
  color: rgba(240, 240, 248, 0.85);
}

.info-text {
  color: rgba(240, 240, 248, 0.65);
}

.sign-card {
  border-radius: 20px;
  background: rgba(15, 18, 30, 0.92);
  border: 1px solid rgba(212, 175, 55, 0.2);
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(255, 236, 179, 0.05);
}

.sign-content h3 {
  color: #f7f3dc;
}

.unsigned-info p {
  color: rgba(240, 240, 248, 0.7);
}

.reward-text {
  color: #ffeaa0;
}

.sign-history {
  color: rgba(240, 240, 248, 0.85);
  background: rgba(15, 18, 30, 0.85);
  padding: 1.5rem;
  border-radius: 16px;
  border: 1px solid rgba(212, 175, 55, 0.15);
}

.sign-history h3 {
  color: #ffeaa0;
}

.sign-history :deep(.el-table) {
  background: transparent;
  color: #e7ecf6;
  --el-table-border-color: rgba(255, 236, 179, 0.12);
  --el-table-row-hover-background-color: rgba(212, 175, 55, 0.12);
  --el-table-header-background-color: rgba(24, 26, 34, 0.9);
  --el-table-text-color: #e7ecf6;
  --el-table-header-text-color: #e5d9a3;
}

.sign-history :deep(.el-table th.el-table__cell) {
  background: rgba(24, 26, 34, 0.9);
  color: #e5d9a3;
  font-weight: 700;
  letter-spacing: 0.4px;
}

.sign-history :deep(.el-table tr.el-table__row) {
  background: rgba(20, 24, 34, 0.76);
}

.sign-history :deep(.el-table__inner-wrapper::before) {
  background-color: transparent;
}

.sign-history :deep(.el-table__header-wrapper thead),
.sign-history :deep(.el-table__header-wrapper thead tr),
.sign-history :deep(.el-table__header-wrapper thead th) {
  background: rgba(24, 26, 34, 0.9) !important;
}

.sign-history :deep(.el-table__body-wrapper) {
  background: rgba(20, 24, 34, 0.76);
}

.sign-history :deep(.el-table .cell) {
  font-size: 13px;
  letter-spacing: 0.2px;
}

.sign-history :deep(.el-tag) {
  border: none;
  background: rgba(42, 44, 64, 0.65);
  color: rgba(240, 240, 248, 0.85);
  font-weight: 600;
  letter-spacing: 0.3px;
}

.sign-history :deep(.el-tag.el-tag--success) {
  background: rgba(117, 241, 168, 0.18);
  color: #75f1a8;
}

.sign-history :deep(.el-tag.el-tag--warning) {
  background: rgba(255, 214, 120, 0.22);
  color: #ffd786;
}

.sign-history :deep(.el-tag.el-tag--info) {
  background: rgba(212, 175, 55, 0.18);
  color: #ffeaa0;
}

/* 分页样式 */
.sign-history .pagination {
  margin-top: 1.5rem;
  display: flex;
  justify-content: center;
}

.sign-history :deep(.el-pagination) {
  --el-pagination-bg-color: rgba(24, 26, 34, 0.8);
  --el-pagination-text-color: #e7ecf6;
  --el-pagination-button-bg-color: rgba(24, 26, 34, 0.8);
  --el-pagination-hover-color: #ffeaa0;
}

.sign-history :deep(.el-pagination .btn-prev),
.sign-history :deep(.el-pagination .btn-next),
.sign-history :deep(.el-pagination .el-pager li) {
  background: rgba(24, 26, 34, 0.8);
  color: rgba(240, 240, 248, 0.75);
  border: 1px solid rgba(212, 175, 55, 0.2);
}

.sign-history :deep(.el-pagination .el-pager li.is-active) {
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.85), rgba(122, 93, 36, 0.85));
  color: #1f1505;
  border-color: rgba(212, 175, 55, 0.6);
}

.sign-history :deep(.el-pagination .btn-prev:hover),
.sign-history :deep(.el-pagination .btn-next:hover),
.sign-history :deep(.el-pagination .el-pager li:hover) {
  color: #ffeaa0;
  border-color: rgba(212, 175, 55, 0.5);
}

/* 移动端适配 */
@media (max-width: 768px) {
  .sign-station {
    padding: 0.5rem;
  }

  .sign-info {
    margin-bottom: 1rem;
  }

  .info-text {
    font-size: 0.85rem;
  }

  .sign-action {
    margin-bottom: 1.5rem;
  }

  .sign-content {
    padding: 1.5rem 0.5rem;
  }

  .sign-icon :deep(.el-icon) {
    width: 60px !important;
    height: 60px !important;
    font-size: 60px !important;
  }

  .signed-info h3,
  .unsigned-info h3 {
    font-size: 1.2rem;
    margin-bottom: 0.75rem;
  }

  .reward-text {
    font-size: 1.1rem;
    margin-bottom: 0.75rem;
  }

  .unsigned-info p {
    font-size: 0.9rem;
    margin-bottom: 1rem;
  }

  /* 签到历史表格 */
  .sign-history {
    margin-top: 1.5rem;
    padding: 0 0.5rem;
  }

  .sign-history h3 {
    font-size: 1.1rem;
    margin-bottom: 0.75rem;
  }

  .sign-history-table :deep(.el-table) {
    font-size: 0.8rem;
  }

  .sign-history-table :deep(.el-table th) {
    padding: 0.5rem 0;
    font-size: 0.75rem;
    background-color: #f5f7fa;
  }

  .sign-history-table :deep(.el-table td) {
    padding: 0.6rem 0;
  }

  .sign-history-table :deep(.el-table .cell) {
    padding: 0 0.3rem;
    line-height: 1.4;
    word-break: keep-all;
  }

  .sign-history-table :deep(.el-tag) {
    padding: 0.15rem 0.35rem;
    font-size: 0.7rem;
    height: auto;
    line-height: 1.4;
    white-space: nowrap;
    display: inline-block;
  }

  .sign-history-table :deep(.el-table__cell) {
    overflow: visible;
  }

  .sign-history-table :deep(.el-empty) {
    padding: 2rem 1rem;
  }

  .sign-history-table :deep(.el-empty__description) {
    font-size: 0.85rem;
  }
}

/* 超小屏幕优化 */
@media (max-width: 375px) {
  .sign-history-table :deep(.el-table) {
    font-size: 0.75rem;
  }

  .sign-history-table :deep(.el-tag) {
    font-size: 0.65rem;
    padding: 0.1rem 0.3rem;
  }
}

/* 规则说明弹窗样式 */
.rules-content {
  padding: 0.5rem 0;
}

.rules-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-bottom: 1rem;
}

.rule-section {
  padding: 1rem;
  background: rgba(20, 24, 34, 0.5);
  border-radius: 12px;
  border: 1px solid rgba(212, 175, 55, 0.2);
}

.achievement-section,
.tips-section {
  margin-top: 1rem;
}

.rule-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.8rem;
}

.rule-icon {
  font-size: 1.3rem;
  line-height: 1;
}

.rule-header h4 {
  font-size: 1rem;
  margin: 0;
  color: #ffeaa0;
  font-weight: 600;
}

.rule-list {
  list-style: none;
  padding: 0;
  margin: 0;
}

.rule-list li {
  margin-bottom: 0.6rem;
  padding-left: 1.2rem;
  position: relative;
  color: rgba(240, 240, 248, 0.85);
  line-height: 1.6;
  font-size: 0.9rem;
}

.rule-list li:last-child {
  margin-bottom: 0;
}

.rule-list li::before {
  content: '▸';
  position: absolute;
  left: 0;
  color: rgba(212, 175, 55, 0.7);
  font-weight: bold;
}

.highlight {
  color: #75f1a8;
  font-weight: 600;
  padding: 0 0.2rem;
}

.highlight-warn {
  color: #ffd786;
  font-weight: 600;
  padding: 0 0.2rem;
}

/* 成就网格 */
.achievement-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.8rem;
}

.achievement-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.4rem;
  padding: 0.8rem;
  background: rgba(15, 18, 30, 0.6);
  border-radius: 8px;
  border: 1px solid rgba(212, 175, 55, 0.25);
  transition: all 0.3s ease;
}

.achievement-item:hover {
  border-color: rgba(212, 175, 55, 0.5);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(212, 175, 55, 0.15);
}

.achievement-item.special {
  background: rgba(212, 175, 55, 0.1);
  border-color: rgba(212, 175, 55, 0.4);
}

.achievement-item .days {
  font-size: 0.85rem;
  color: #ffeaa0;
  font-weight: 600;
}

.achievement-item .reward {
  font-size: 1rem;
  color: #75f1a8;
  font-weight: 700;
}

.achievement-item.special .days {
  font-size: 0.95rem;
  color: #ffd786;
}

.achievement-item.special .reward {
  font-size: 1.2rem;
  background: linear-gradient(135deg, #ffd786, #75f1a8);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* 提示列表 */
.tips-list {
  display: grid;
  grid-template-columns: 1fr 1fr 1fr;
  gap: 0.8rem;
}

.tips-list li {
  margin-bottom: 0;
}

/* 提示区域 */
.tips-section {
  background: rgba(212, 175, 55, 0.08);
  border-color: rgba(212, 175, 55, 0.25);
}

/* 规则弹窗 Dialog 覆盖样式 */
:deep(.el-dialog) {
  background: rgba(15, 18, 30, 0.95);
  border: 1px solid rgba(212, 175, 55, 0.3);
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.5);
}

:deep(.el-dialog__header) {
  padding: 1.2rem 1.5rem;
  border-bottom: 1px solid rgba(212, 175, 55, 0.2);
}

:deep(.el-dialog__title) {
  color: #ffeaa0;
  font-weight: 600;
  font-size: 1.1rem;
}

:deep(.el-dialog__body) {
  padding: 1.5rem;
  color: rgba(240, 240, 248, 0.85);
}

:deep(.el-dialog__close) {
  color: rgba(240, 240, 248, 0.6);
}

:deep(.el-dialog__close:hover) {
  color: #ffeaa0;
}

/* 补签弹窗样式 */
.makeup-dialog-content {
  padding: 0.5rem 0;
}

.makeup-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1rem;
  margin-bottom: 1.5rem;
}

.stat-box {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1.2rem;
  background: rgba(20, 24, 34, 0.5);
  border-radius: 10px;
  border: 1px solid rgba(212, 175, 55, 0.2);
  transition: all 0.3s ease;
}

.stat-box:hover {
  border-color: rgba(212, 175, 55, 0.4);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(212, 175, 55, 0.1);
}

.stat-icon {
  font-size: 2rem;
  line-height: 1;
}

.stat-info {
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.stat-label {
  font-size: 0.8rem;
  color: rgba(240, 240, 248, 0.6);
  letter-spacing: 0.3px;
}

.stat-value {
  font-size: 1.2rem;
  font-weight: 700;
  color: #ffeaa0;
  letter-spacing: 0.5px;
}

.stat-value.cost {
  color: #ffd786;
}

.stat-value.reward {
  color: #75f1a8;
}

.makeup-form {
  margin-bottom: 1.5rem;
}

.makeup-form :deep(.el-form-item__label) {
  color: #ffeaa0;
  font-weight: 600;
}

.makeup-form :deep(.el-date-editor) {
  --el-fill-color-blank: rgba(20, 24, 34, 0.8);
  --el-border-color: rgba(212, 175, 55, 0.3);
  --el-text-color-regular: #e7ecf6;
}

.makeup-form :deep(.el-input__inner) {
  background: rgba(20, 24, 34, 0.8);
  border-color: rgba(212, 175, 55, 0.3);
  color: #e7ecf6;
}

.makeup-form :deep(.el-input__inner:hover),
.makeup-form :deep(.el-input__inner:focus) {
  border-color: rgba(212, 175, 55, 0.5);
}



.makeup-tips {
  padding: 1.2rem;
  background: rgba(212, 175, 55, 0.08);
  border-radius: 10px;
  border: 1px solid rgba(212, 175, 55, 0.25);
}

.tips-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.8rem;
}

.tips-icon {
  font-size: 1.2rem;
  line-height: 1;
}

.tips-title {
  font-size: 0.95rem;
  font-weight: 600;
  color: #ffeaa0;
}

.tips-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.8rem;
}

.tip-item {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-size: 0.9rem;
  color: rgba(240, 240, 248, 0.85);
}

.tip-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: rgba(212, 175, 55, 0.7);
  flex-shrink: 0;
}

.tip-item strong {
  color: #ffd786;
}

.makeup-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.8rem;
}

.makeup-footer .cancel-btn {
  background: rgba(20, 24, 34, 0.8);
  border-color: rgba(212, 175, 55, 0.3);
  color: rgba(240, 240, 248, 0.85);
}

.makeup-footer .cancel-btn:hover {
  border-color: rgba(212, 175, 55, 0.5);
  color: #ffeaa0;
}

.makeup-footer .confirm-btn {
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.85), rgba(122, 93, 36, 0.85));
  border-color: rgba(212, 175, 55, 0.5);
  color: #1f1505;
  font-weight: 600;
}

.makeup-footer .confirm-btn:hover:not(:disabled) {
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.95), rgba(122, 93, 36, 0.95));
  transform: translateY(-1px);
  box-shadow: 0 4px 12px rgba(212, 175, 55, 0.3);
}

.makeup-footer .confirm-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

/* Loading 样式优化 */
.stats-card :deep(.el-loading-mask) {
  background-color: rgba(15, 18, 30, 0.85) !important;
}

.sign-history :deep(.el-loading-mask) {
  background-color: rgba(15, 18, 30, 0.85) !important;
}

:deep(.el-loading-spinner) {
  color: #ffeaa0 !important;
}

:deep(.el-loading-spinner .path) {
  stroke: #ffeaa0 !important;
}

:deep(.el-loading-spinner .el-loading-text) {
  color: #ffeaa0 !important;
}
</style>
