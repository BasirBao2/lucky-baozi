<template>
  <div class="donate-records-page">
    <!-- 页面标题 -->
    <div class="page-header">
      <h1 class="page-title">🎁 投喂记录</h1>
    </div>

    <!-- 记录表格 -->
    <div class="table-section">
      <div class="section-header">
        <div class="section-title">
          <span class="icon">📜</span>
          <span>投喂历史</span>
        </div>
        <div class="header-actions">
          <el-button 
            type="primary" 
            @click="fetchRecords" 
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
        :data="records" 
        v-loading="loading" 
        class="records-table"
        empty-text="暂无投喂记录"
      >
      <el-table-column prop="created_at" label="时间" width="165">
        <template #default="{ row }">
          <div style="font-size: 13px;">{{ formatTime(row.created_at) }}</div>
        </template>
      </el-table-column>
      <el-table-column prop="channel_name" label="分组" width="120">
        <template #default="{ row }">
          <div style="font-weight: 500;">{{ row.channel_name }}</div>
        </template>
      </el-table-column>
      <el-table-column prop="channel_id" label="ID" width="70" align="center">
        <template #default="{ row }">
          <el-tag size="small" type="info">{{ row.channel_id }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="award_dollars" label="奖励($)" width="90" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.award_dollars > 0" type="success" size="small">+${{ row.award_dollars }}</el-tag>
          <span v-else style="color: #909399;">-</span>
        </template>
      </el-table-column>
      <el-table-column prop="award_free_lottery" label="免费抽奖" width="90" align="center">
        <template #default="{ row }">
          <el-tag v-if="(row.award_free_lottery||0) > 0" type="warning" size="small">+{{ row.award_free_lottery }}次</el-tag>
          <span v-else style="color: #909399;">-</span>
        </template>
      </el-table-column>
      <el-table-column prop="status" label="状态" width="80" align="center">
        <template #default="{ row }">
          <el-tag v-if="row.status==='success'" type="success" size="small">成功</el-tag>
          <el-tag v-else-if="row.status==='skipped'" type="warning" size="small">跳过</el-tag>
          <el-tag v-else type="danger" size="small">失败</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="Key统计" min-width="280">
        <template #default="{ row }">
          <div class="stats-row">
            <span class="stat-item stat-valid">
              <span class="stat-label">通过:</span>
              <span class="stat-value">{{ parseCounts(row).valid }}</span>
            </span>
            <span class="stat-item stat-invalid">
              <span class="stat-label">失败:</span>
              <span class="stat-value">{{ parseCounts(row).invalid }}</span>
            </span>
            <span class="stat-item stat-ignored">
              <span class="stat-label">忽略:</span>
              <span class="stat-value">{{ parseCounts(row).ignored }}</span>
            </span>
            <span class="stat-item stat-exist">
              <span class="stat-label">已存在:</span>
              <span class="stat-value">{{ parseCounts(row).pre_exist }}</span>
            </span>
          </div>
        </template>
      </el-table-column>
      </el-table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { Refresh } from '@element-plus/icons-vue'
import { getDonateRecords } from '@/api/donate'

const records = ref([])
const loading = ref(false)

const formatTime = (timeStr) => {
  if (!timeStr) return '-'
  try {
    const d = new Date(timeStr)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const hour = String(d.getHours()).padStart(2, '0')
    const minute = String(d.getMinutes()).padStart(2, '0')
    const second = String(d.getSeconds()).padStart(2, '0')
    
    return `${year}-${month}-${day} ${hour}:${minute}:${second}`
  } catch (e) {
    return timeStr.substring(0, 19).replace('T', ' ')
  }
}

const parseCounts = (row) => {
  const msg = row?.message || ''
  const get = (name) => {
    const m = msg.match(new RegExp(name + "=([0-9]+)"))
    return m ? parseInt(m[1]) : 0
  }
  return {
    valid: get('valid'),
    invalid: get('invalid'),
    ignored: get('ignored'),
    pre_exist: get('pre_exist')
  }
}

const fetchRecords = async () => {
  try {
    loading.value = true
    const res = await getDonateRecords(50)
    if (res?.success) {
      records.value = res.data || []
    } else {
      ElMessage.error(res?.message || '获取投喂记录失败')
    }
  } catch (e) {
    ElMessage.error('获取投喂记录失败')
  } finally {
    loading.value = false
  }
}

onMounted(fetchRecords)
</script>

<style scoped lang="scss">
.donate-records-page {
  width: 100%;
  max-width: none;
  margin: 0;
  padding: 0;
  color: rgba(240, 240, 248, 0.85);
}

// 页面标题
.page-header {
  text-align: center;
  padding: 0 0 1.5rem;
  margin-bottom: 1.5rem;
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

.stats-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  line-height: 1.5;
}

.stat-item {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
  padding: 4px 12px;
  border-radius: 999px;
  background-color: rgba(24, 26, 40, 0.75);
  border: 1px solid rgba(212, 175, 55, 0.18);
}

.stat-label {
  color: rgba(240, 240, 248, 0.6);
  font-weight: 500;
}

.stat-value {
  font-weight: 600;
  font-size: 14px;
  color: #f7f3dc;
}

.stat-valid .stat-value {
  color: #75f1a8;
}

.stat-invalid .stat-value {
  color: #ff9c9c;
}

.stat-ignored .stat-value {
  color: rgba(240, 240, 248, 0.55);
}

.stat-exist .stat-value {
  color: #80c8ff;
}

// 表格样式
:deep(.el-table) {
  background: transparent;
  color: #e7ecf6;
  font-size: 13px;
  --el-table-border-color: rgba(255, 236, 179, 0.12);
  --el-table-row-hover-background-color: rgba(212, 175, 55, 0.12);
  --el-table-header-background-color: rgba(24, 26, 34, 0.9);
  --el-table-text-color: #e7ecf6;
  --el-table-header-text-color: #e5d9a3;
  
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
}

// 响应式设计
@media (max-width: 768px) {
  .page-title {
    font-size: 1.8rem;
  }
  
  .section-header {
    flex-direction: column;
    align-items: flex-start;
    
    .header-actions {
      width: 100%;
      
      .refresh-btn {
        width: 100%;
      }
    }
  }
  
  :deep(.el-table) {
    font-size: 12px;
    
    .el-table__cell {
      padding: 8px 4px;
    }
  }
  
  .stat-item {
    padding: 3px 8px;
    font-size: 11px;
  }
}
</style>
