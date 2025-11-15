<template>
  <div class="redemption-code-page">
    <!-- 页面标题 -->
    <div class="page-header">
      <h1 class="page-title">🎫 兑换码充值</h1>
    </div>

    <!-- 兑换输入区域 -->
    <div class="redemption-section">
      <div class="section-header">
        <div class="section-title">
          <span class="icon">🔑</span>
          <span>账户充值</span>
        </div>
      </div>

      <div class="redemption-form">
        <el-input
          v-model="code"
          placeholder="请输入兑换码"
          size="large"
          clearable
          @keyup.enter="handleRedeem"
          class="code-input"
        >
          <template #prefix>
            <el-icon><Key /></el-icon>
          </template>
        </el-input>
        
        <el-button
          type="primary"
          size="large"
          :loading="loading"
          :disabled="!code"
          @click="handleRedeem"
          class="redeem-button"
        >
          <el-icon v-if="!loading" class="btn-icon"><CircleCheck /></el-icon>
          立即兑换
        </el-button>
      </div>

      <div class="tip">
        <el-icon><InfoFilled /></el-icon>
        <span>每个兑换码每个用户只能使用一次</span>
      </div>
    </div>

    <!-- 兑换历史 -->
    <div class="table-section" v-if="showHistory">
      <div class="section-header">
        <div class="section-title">
          <span class="icon">📜</span>
          <span>兑换历史</span>
        </div>
        <div class="header-actions">
          <el-button 
            type="primary" 
            @click="loadHistory" 
            :loading="historyLoading"
            class="refresh-btn"
          >
            <el-icon class="btn-icon"><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
      </div>

      <div class="table-responsive">
      <el-table 
        :data="history" 
        v-loading="historyLoading" 
        class="records-table"
        empty-text="暂无兑换记录"
      >
        <el-table-column prop="code" label="兑换码" width="200">
          <template #default="{ row }">
            <span class="code-text">{{ row.code }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="amount" label="金额" width="120" align="center">
          <template #default="{ row }">
            <el-tag type="success" size="small">+${{ row.amount }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="redeemed_at" label="兑换时间" width="165">
          <template #default="{ row }">
            <div style="font-size: 13px;">{{ formatTime(row.redeemed_at) }}</div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="100" align="center">
          <template>
            <el-tag type="success" size="small">已兑换</el-tag>
          </template>
        </el-table-column>
      </el-table>
      </div>

      <el-pagination
        v-if="total > pageSize"
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        @current-change="loadHistory"
        layout="total, prev, pager, next"
        class="pagination"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Key,
  CircleCheck,
  InfoFilled,
  Refresh
} from '@element-plus/icons-vue'
import { redeemCode, getUserRedemptionHistory } from '@/api/redemption'
import { useUserStore } from '@/stores/user'

const props = defineProps({
  showHistory: {
    type: Boolean,
    default: true
  }
})

const userStore = useUserStore()
const code = ref('')
const loading = ref(false)
const historyLoading = ref(false)
const history = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

// 兑换
const handleRedeem = async () => {
  const trimmedCode = code.value.trim()
  
  // 前端验证
  if (!trimmedCode) {
    ElMessage.warning('请输入兑换码')
    return
  }
  
  if (trimmedCode.length < 4) {
    ElMessage.warning('兑换码长度至少为4个字符')
    return
  }
  
  if (trimmedCode.length > 50) {
    ElMessage.warning('兑换码长度不能超过50个字符')
    return
  }

  loading.value = true
  try {
    // request.js 的响应拦截器已经返回了 response.data
    const res = await redeemCode(trimmedCode)
    const { amount, balance } = res

    ElMessage.success({
      message: `兑换成功！获得 ${amount} 灵石，当前灵石 ${balance} 枚`,
      duration: 3000,
      showClose: true
    })

    // 更新用户灵石并刷新用户信息，保证导航灵石同步
    userStore.updateBalance(balance)
    
    // 清空输入
    code.value = ''

    // 刷新历史记录
    if (props.showHistory) {
      await loadHistory()
    }
  } catch (error) {
    // 处理不同类型的错误响应
    let errorMsg = '兑换失败'
    
    if (error.response?.data) {
      const data = error.response.data
      
      // 处理验证错误 (422)
      if (data.errors && Array.isArray(data.errors)) {
        const firstError = data.errors[0]
        if (firstError.msg) {
          errorMsg = firstError.msg
          // 翻译常见的英文错误信息
          if (errorMsg.includes('at least')) {
            errorMsg = `兑换码长度至少为${firstError.ctx?.min_length || 4}个字符`
          } else if (errorMsg.includes('at most')) {
            errorMsg = `兑换码长度不能超过${firstError.ctx?.max_length || 50}个字符`
          }
        }
      } 
      // 处理业务逻辑错误 (400)
      else if (data.detail) {
        errorMsg = data.detail
      }
      // 处理自定义错误消息
      else if (data.message) {
        errorMsg = data.message
      }
    }
    
    ElMessage.error(errorMsg)
  } finally {
    loading.value = false
  }
}

// 加载兑换历史
const loadHistory = async () => {
  if (!props.showHistory) return

  historyLoading.value = true
  try {
    const res = await getUserRedemptionHistory({
      page: currentPage.value,
      page_size: pageSize.value
    })
    // 我们的 axios 封装已返回 response.data，这里直接读取顶层字段
    history.value = res.data
    total.value = res.total
  } catch (error) {
    console.error('加载兑换历史失败:', error)
  } finally {
    historyLoading.value = false
  }
}

// 格式化时间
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

// 初始化
onMounted(() => {
  if (props.showHistory) {
    loadHistory()
  }
})
</script>

<style scoped lang="scss">
.redemption-code-page {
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

// 兑换输入区域
.redemption-section {
  padding: 24px;
  background: rgba(16, 18, 28, 0.92);
  backdrop-filter: blur(15px);
  border: 1px solid rgba(212, 175, 55, 0.22);
  border-radius: 16px;
  box-shadow: 
    inset 0 0 0 1px rgba(255, 236, 179, 0.08),
    0 12px 32px rgba(0, 0, 0, 0.5);
  margin-bottom: 24px;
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

.redemption-form {
  display: flex;
  gap: 15px;
  align-items: center;
  margin-bottom: 20px;

  .code-input {
    flex: 1;

    :deep(.el-input__wrapper) {
      background: rgba(24, 26, 40, 0.9);
      border: 1px solid rgba(212, 175, 55, 0.3);
      box-shadow: 
        inset 0 2px 8px rgba(0, 0, 0, 0.3),
        0 0 0 1px rgba(255, 236, 179, 0.1);
      transition: all 0.3s ease;

      &:hover {
        border-color: rgba(212, 175, 55, 0.5);
        box-shadow: 
          inset 0 2px 8px rgba(0, 0, 0, 0.3),
          0 0 0 1px rgba(255, 236, 179, 0.2),
          0 4px 12px rgba(212, 175, 55, 0.2);
      }

      &.is-focus {
        border-color: #d4af37;
        box-shadow: 
          inset 0 2px 8px rgba(0, 0, 0, 0.3),
          0 0 0 2px rgba(212, 175, 55, 0.3),
          0 6px 16px rgba(212, 175, 55, 0.3);
      }
    }

    :deep(.el-input__inner) {
      color: #f0f0f8;
      font-size: 15px;
      font-weight: 500;

      &::placeholder {
        color: rgba(240, 240, 248, 0.4);
      }
    }

    :deep(.el-input__prefix) {
      color: #d4af37;
    }

    :deep(.el-input__suffix) {
      color: rgba(240, 240, 248, 0.6);
    }
  }

  .redeem-button {
    min-width: 140px;
    background: linear-gradient(135deg, #d4af37 0%, #7a5d24 100%);
    border: none;
    color: #1f1505;
    font-weight: 600;
    font-size: 15px;
    box-shadow: 0 4px 12px rgba(212, 175, 55, 0.3);
    transition: all 0.3s ease;

    &:hover:not(:disabled) {
      background: linear-gradient(135deg, #e5c048 0%, #8b6d2b 100%);
      transform: translateY(-2px);
      box-shadow: 0 6px 16px rgba(212, 175, 55, 0.4);
    }

    &:active:not(:disabled) {
      transform: translateY(0);
    }

    &:disabled {
      background: rgba(212, 175, 55, 0.3);
      color: rgba(31, 21, 5, 0.5);
      cursor: not-allowed;
      box-shadow: none;
    }

    .btn-icon {
      margin-right: 6px;
    }
  }
}

.tip {
  display: flex;
  align-items: center;
  gap: 8px;
  color: rgba(255, 236, 189, 0.8);
  font-size: 14px;
  padding: 12px 16px;
  background: rgba(212, 175, 55, 0.12);
  border-radius: 8px;
  border: 1px solid rgba(212, 175, 55, 0.2);

  .el-icon {
    font-size: 16px;
    color: #d4af37;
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

.code-text {
  font-family: 'Courier New', monospace;
  font-weight: 600;
  color: #80c8ff;
  font-size: 13px;
}

.pagination {
  margin-top: 20px;
  display: flex;
  justify-content: center;

  :deep(.el-pagination) {
    --el-pagination-bg-color: rgba(24, 26, 40, 0.8);
    --el-pagination-text-color: #e7ecf6;
    --el-pagination-button-bg-color: rgba(24, 26, 40, 0.8);
    --el-pagination-button-color: #e7ecf6;
    --el-pagination-hover-color: #d4af37;
  }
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

  .redemption-section,
  .table-section {
    padding: 16px;
  }
  
  .redemption-form {
    flex-direction: column;

    .code-input {
      width: 100%;
    }

    .redeem-button {
      width: 100%;
    }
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
}
</style>

