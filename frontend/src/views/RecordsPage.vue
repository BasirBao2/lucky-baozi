<template>
  <div class="records-page">
    <div class="records-container">
      <!-- 页面标题 -->
      <div class="page-header">
        <h1 class="page-title">🎰 抽奖记录</h1>
      </div>
      <!-- 统计卡片 -->
      <div class="overview-section" v-if="summary">
        <div class="section-title">
          <span class="icon">📊</span>
          <span>今日统计</span>
        </div>
        <div class="stats-grid">
          <div class="stat-card">
            <div class="stat-icon">🎰</div>
            <div class="stat-content">
              <div class="stat-value">{{ summary.spins_today }}</div>
              <div class="stat-label">今日抽奖</div>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon">🎯</div>
            <div class="stat-content">
              <div class="stat-value">{{ summary.remaining_attempts }}</div>
              <div class="stat-label">剩余次数</div>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon">🎟️</div>
            <div class="stat-content">
              <div class="stat-value">{{ summary.free_credits }}</div>
              <div class="stat-label">免费次数</div>
            </div>
          </div>

          <div class="stat-card">
            <div class="stat-icon">🛒</div>
            <div class="stat-content">
              <div class="stat-value">{{ summary.extra_purchases }}</div>
              <div class="stat-label">购买次数</div>
            </div>
          </div>
        </div>
      </div>

      <!-- 记录表格 -->
      <div class="table-section">
        <div class="section-header">
          <div class="section-title">
            <span class="icon">📜</span>
            <span>抽奖历史</span>
          </div>
          <div class="header-actions">
            <el-date-picker
              v-model="dateRange"
              type="daterange"
              range-separator="至"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              format="YYYY-MM-DD"
              value-format="YYYY-MM-DD"
              @change="handleDateChange"
              clearable
              class="date-filter"
            />
            <el-button 
              type="primary" 
              @click="loadRecords" 
              :loading="loading"
              class="refresh-btn"
            >
              <el-icon class="btn-icon"><Refresh /></el-icon>
              刷新
            </el-button>
          </div>
        </div>

        <div class="table-responsive">
          <el-table 
            :data="filteredRecords" 
            v-loading="loading"
            class="records-table"
            :row-class-name="getRowClass"
            empty-text="暂无抽奖记录"
          >
          <el-table-column prop="id" label="ID" width="80" align="center" />
          
          <el-table-column prop="attempt_number" label="抽奖次数" width="120" align="center">
            <template #default="{ row }">
              <div class="attempt-badge">第 {{ row.attempt_number }} 次</div>
            </template>
          </el-table-column>
          
          <el-table-column label="抽奖结果" width="200" align="center">
            <template #default="{ row }">
              <div class="quota-cell" :class="{
                'win': row.quota > 0,
                'lose': row.quota < 0,
                'zero': row.quota === 0
              }">
                <template v-if="row.quota > 0">
                  <span class="emoji">🎉</span>
                  <span class="amount">+${{ row.quota.toFixed(2) }}</span>
                </template>
                <template v-else-if="row.quota < 0">
                  <span class="emoji">💀</span>
                  <span class="amount">-${{ Math.abs(row.quota).toFixed(2) }}</span>
                </template>
                <template v-else>
                  <span class="neutral">未中奖</span>
                </template>
              </div>
            </template>
          </el-table-column>
          
          <el-table-column label="状态" width="120" align="center">
            <template #default="{ row }">
              <el-tag v-if="row.quota > 0" type="success" effect="dark" class="status-tag">
                🎉 中奖
              </el-tag>
              <el-tag v-else-if="row.quota === 0" type="info" class="status-tag">
                未中奖
              </el-tag>
              <el-tag v-else type="danger" effect="dark" class="status-tag">
                💀 惩罚
              </el-tag>
            </template>
          </el-table-column>
          
          <el-table-column prop="redemption_code" label="兑换码" min-width="200">
            <template #default="{ row }">
              <code class="code-cell">{{ row.redemption_code }}</code>
            </template>
          </el-table-column>
          
          <el-table-column prop="created_at" label="抽奖时间" min-width="160">
            <template #default="{ row }">
              {{ formatTime(row.created_at) }}
            </template>
          </el-table-column>
          </el-table>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import api from '@/api'

// 数据
const records = ref([])
const summary = ref(null)
const loading = ref(false)
const dateRange = ref(null)

// 加载统计
const loadSummary = async () => {
  try {
    const response = await api.lottery.getSummary()
    summary.value = response
  } catch (error) {
    console.error('加载统计失败:', error)
  }
}

// 加载记录
const loadRecords = async () => {
  loading.value = true
  try {
    const response = await api.lottery.getHistory(100) // 加载最近100条
    records.value = response
  } catch (error) {
    console.error('加载记录失败:', error)
    ElMessage.error('加载记录失败')
  } finally {
    loading.value = false
  }
}

// 筛选后的记录
const filteredRecords = computed(() => {
  if (!dateRange.value || dateRange.value.length !== 2) {
    return records.value
  }
  
  const [startDate, endDate] = dateRange.value
  return records.value.filter(record => {
    const recordDate = record.created_at.split(' ')[0] // 获取日期部分 YYYY-MM-DD
    return recordDate >= startDate && recordDate <= endDate
  })
})

// 处理日期变化
const handleDateChange = () => {
  // 日期变化时自动筛选,computed会自动更新
}

// 获取行样式类名
const getRowClass = ({ row }) => {
  if (row.quota > 0) return 'win-row'
  if (row.quota < 0) return 'lose-row'
  return ''
}

// 格式化时间
const formatTime = (timeStr) => {
  if (!timeStr) return '-'
  try {
    const date = new Date(timeStr)
    return date.toLocaleString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  } catch (e) {
    return timeStr
  }
}

// 初始化
onMounted(() => {
  loadSummary()
  loadRecords()
})
</script>

<style scoped lang="scss">
.records-page {
  min-height: 100vh;
  position: relative;
}

/* 背景层（固定在视口） */
.records-page::before {
  content: '';
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: url('@/assets/wallpaper-04.jpg') center center / cover no-repeat;
  background-size: cover;
  pointer-events: none;
  z-index: -2;
}

/* 遮罩层（固定在视口） */
.records-page::after {
  content: '';
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(135deg, rgba(26, 22, 18, 0.85), rgba(16, 18, 28, 0.88));
  pointer-events: none;
  z-index: -1;
}

// 页面标题
.page-header {
  text-align: center;
  padding: 0 0 1.5rem;
  margin-bottom: 0.5rem;
}

.page-title {
  margin: 0;
  font-size: 2.5rem;
  font-weight: 800;
  background: linear-gradient(135deg, #ffeaa0, #d4af37);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: 2px;
  text-shadow: 0 4px 12px rgba(212, 175, 55, 0.3);
}

// 主内容区
.records-container {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px 24px 24px;
  position: relative;
  z-index: 1;
}

// 统计卡片
.overview-section {
  margin-bottom: 24px;
  padding: 24px;
  background: rgba(16, 18, 28, 0.92);
  backdrop-filter: blur(15px);
  border: 1px solid rgba(212, 175, 55, 0.22);
  border-radius: 16px;
  box-shadow: 
    inset 0 0 0 1px rgba(255, 236, 179, 0.08),
    0 12px 32px rgba(0, 0, 0, 0.5);
  
  .section-title {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 20px;
    font-size: 1.3rem;
    color: #ffeebd;
    font-weight: 700;
    letter-spacing: 0.5px;
    text-shadow: 0 2px 8px rgba(255, 236, 179, 0.3);
    
    .icon {
      font-size: 1.5rem;
      filter: drop-shadow(0 2px 6px rgba(255, 236, 179, 0.4));
    }
  }
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

.stat-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: rgba(255, 240, 182, 0.08);
  border: 1px solid rgba(255, 236, 179, 0.18);
  border-radius: 12px;
  transition: all 0.3s ease;
  box-shadow: inset 0 0 0 1px rgba(255, 236, 179, 0.05);
  
  &:hover {
    background: rgba(255, 240, 182, 0.14);
    border-color: rgba(255, 236, 179, 0.28);
    transform: translateY(-2px);
    box-shadow: 
      inset 0 0 0 1px rgba(255, 236, 179, 0.1),
      0 8px 24px rgba(0, 0, 0, 0.3);
  }
  
  .stat-icon {
    font-size: 2.5rem;
    filter: drop-shadow(0 2px 6px rgba(255, 236, 179, 0.4));
  }
  
  .stat-content {
    flex: 1;
  }
  
  .stat-value {
    font-size: 1.8rem;
    font-weight: 700;
    color: #ffeebd;
    margin-bottom: 4px;
    text-shadow: 0 2px 8px rgba(255, 236, 179, 0.3);
  }
  
  .stat-label {
    font-size: 0.9rem;
    color: rgba(255, 240, 200, 0.7);
  }
}

// 表格区域
.table-section {
  padding: 24px;
  background: rgba(16, 18, 28, 0.92);
  backdrop-filter: blur(15px);
  border: 1px solid rgba(212, 175, 55, 0.22);
  border-radius: 16px;
  box-shadow: 
    inset 0 0 0 1px rgba(255, 236, 179, 0.08),
    0 12px 32px rgba(0, 0, 0, 0.5);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 16px;
  
  .section-title {
    display: flex;
    align-items: center;
    gap: 10px;
    font-size: 1.3rem;
    color: #ffeebd;
    font-weight: 700;
    letter-spacing: 0.5px;
    text-shadow: 0 2px 8px rgba(255, 236, 179, 0.3);
    
    .icon {
      font-size: 1.5rem;
      filter: drop-shadow(0 2px 6px rgba(255, 236, 179, 0.4));
    }
  }
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  
  .date-filter {
    :deep(.el-input__wrapper) {
      background: rgba(26, 22, 18, 0.6);
      border: 1px solid rgba(212, 175, 55, 0.22);
      box-shadow: inset 0 0 0 1px rgba(255, 236, 179, 0.05);
      
      &:hover {
        border-color: rgba(212, 175, 55, 0.35);
      }
    }
    
    :deep(.el-input__inner) {
      color: #e7ecf6;
    }
    
    :deep(.el-input__prefix),
    :deep(.el-input__suffix) {
      color: #e5d9a3;
    }
    
    :deep(.el-range-separator) {
      color: #e5d9a3;
    }
    
    :deep(input::placeholder) {
      color: rgba(229, 217, 163, 0.5);
    }
  }
  
  .refresh-btn {
    background: linear-gradient(135deg, #d4af37 0%, #7a5d24 100%);
    border: none;
    color: #1f1505;
    font-weight: 600;
    box-shadow: 0 4px 12px rgba(212, 175, 55, 0.3);
    transition: all 0.3s ease;
    
    &:hover {
      background: linear-gradient(135deg, #e5c048 0%, #8b6d2b 100%);
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(212, 175, 55, 0.4);
    }
    
    .btn-icon {
      margin-right: 4px;
    }
  }
}

// 表格样式 (完全复刻彩票页面)
:deep(.el-table) {
  background: transparent;
  color: #e7ecf6;
  --el-table-border-color: rgba(255, 236, 179, 0.12);
  --el-table-row-hover-background-color: rgba(212, 175, 55, 0.12);
  --el-table-header-background-color: rgba(24, 26, 34, 0.9);
  --el-table-text-color: #e7ecf6;
  --el-table-header-text-color: #e5d9a3;
  
  // 移除默认边框
  &::before {
    display: none;
  }
}

:deep(.el-table__inner-wrapper) {
  &::before {
    display: none;
  }
}

:deep(.el-table th.el-table__cell) {
  background: rgba(24, 26, 34, 0.9) !important;
  color: #e5d9a3 !important;
  font-weight: 700;
  letter-spacing: 0.4px;
  border-bottom: 1px solid rgba(255, 236, 179, 0.12) !important;
  padding: 14px 0;
}

:deep(.el-table td.el-table__cell) {
  background: transparent;
  border-bottom: 1px solid rgba(255, 236, 179, 0.12);
  padding: 12px 0;
}

:deep(.el-table tr.el-table__row) {
  background: rgba(20, 24, 34, 0.76);
  transition: background 0.3s ease;
  
  &:hover {
    background: rgba(212, 175, 55, 0.12) !important;
    
    td {
      background: transparent !important;
    }
  }
  
  &.win-row {
    background: rgba(103, 194, 58, 0.12);
    
    &:hover {
      background: rgba(103, 194, 58, 0.2) !important;
    }
  }
  
  &.lose-row {
    background: rgba(245, 108, 108, 0.12);
    
    &:hover {
      background: rgba(245, 108, 108, 0.2) !important;
    }
  }
}

// 表格单元格样式
.quota-cell {
  font-size: 1.2rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px 0;
  
  .emoji {
    font-size: 1.4rem;
    filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
  }
  
  .amount {
    font-weight: 700;
    letter-spacing: 0.5px;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  }
  
  .neutral {
    color: #909399;
    font-size: 1rem;
    font-weight: 600;
  }
  
  &.win {
    .amount {
      color: #67c23a;
      text-shadow: 0 2px 6px rgba(103, 194, 58, 0.4);
    }
  }
  
  &.lose {
    .amount {
      color: #f56c6c;
      text-shadow: 0 2px 6px rgba(245, 108, 108, 0.4);
    }
  }
}

.code-cell {
  font-family: 'Courier New', monospace;
  background: rgba(255, 236, 179, 0.15);
  padding: 6px 12px;
  border-radius: 6px;
  color: #ffeebd;
  font-size: 0.9rem;
  font-weight: 600;
  box-shadow: 
    inset 0 0 0 1px rgba(255, 236, 179, 0.12),
    0 2px 4px rgba(0, 0, 0, 0.15);
  display: inline-block;
}

// 抽奖次数徽章样式
.attempt-badge {
  display: inline-block;
  padding: 6px 12px;
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.2), rgba(122, 93, 36, 0.2));
  border: 1px solid rgba(212, 175, 55, 0.4);
  border-radius: 6px;
  font-size: 0.9rem;
  font-weight: 600;
  color: #ffd700;
  letter-spacing: 0.5px;
  box-shadow: 0 2px 6px rgba(212, 175, 55, 0.2);
  transition: all 0.3s ease;
  
  &:hover {
    background: linear-gradient(135deg, rgba(212, 175, 55, 0.3), rgba(122, 93, 36, 0.3));
    border-color: rgba(212, 175, 55, 0.6);
    transform: translateY(-1px);
    box-shadow: 0 4px 8px rgba(212, 175, 55, 0.3);
  }
}

// Tag样式优化
.status-tag {
  border: none !important;
  font-weight: 600;
  letter-spacing: 0.3px;
  padding: 6px 12px;
}

:deep(.el-tag) {
  border: none;
  font-weight: 600;
  letter-spacing: 0.3px;
  
  &.el-tag--success {
    background: linear-gradient(135deg, rgba(103, 194, 58, 0.25), rgba(103, 194, 58, 0.15));
    color: #67c23a;
    box-shadow: 0 2px 6px rgba(103, 194, 58, 0.2);
    
    &.is-dark {
      background: linear-gradient(135deg, rgba(103, 194, 58, 0.9), rgba(82, 155, 46, 0.85));
      color: #fff;
    }
  }
  
  &.el-tag--danger {
    background: linear-gradient(135deg, rgba(245, 108, 108, 0.25), rgba(245, 108, 108, 0.15));
    color: #f56c6c;
    box-shadow: 0 2px 6px rgba(245, 108, 108, 0.2);
    
    &.is-dark {
      background: linear-gradient(135deg, rgba(245, 108, 108, 0.9), rgba(196, 86, 86, 0.85));
      color: #fff;
    }
  }
  
  &.el-tag--info {
    background: linear-gradient(135deg, rgba(144, 147, 153, 0.25), rgba(144, 147, 153, 0.15));
    color: #909399;
    box-shadow: 0 2px 6px rgba(144, 147, 153, 0.2);
  }
}

// 响应式设计
@media (max-width: 768px) {
  .records-container {
    padding: 16px 12px 16px;
  }
  
  .page-header {
    padding: 0 0 1rem;
  }
  
  .page-title {
    font-size: 1.8rem;
  }
  
  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
    gap: 12px;
  }
  
  .stat-card {
    padding: 16px 12px;
    
    .stat-icon {
      font-size: 2rem;
    }
    
    .stat-value {
      font-size: 1.5rem;
    }
  }
  
  .section-header {
    flex-direction: column;
    align-items: flex-start;
    
    .header-actions {
      width: 100%;
      
      .date-filter {
        flex: 1;
        min-width: 0;
      }
      
      .refresh-btn {
        flex-shrink: 0;
      }
    }
  }
  
  :deep(.el-table) {
    font-size: 12px;
    
    .el-table__cell {
      padding: 8px 4px;
    }
  }
  
  .quota-cell {
    font-size: 1rem;
    gap: 6px;
    
    .emoji {
      font-size: 1.2rem;
    }
  }
  
  .code-cell {
    font-size: 0.8rem;
    padding: 4px 8px;
  }
  
  .attempt-badge {
    padding: 4px 8px;
    font-size: 0.8rem;
  }
}
</style>
