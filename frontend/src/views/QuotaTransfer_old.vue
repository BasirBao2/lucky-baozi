<template>
  <div class="quota-transfer-container">
    <!-- 顶部导航栏 -->
    <div class="header">
      <div class="header-content">
        <div class="logo" @click="goBack">
          <el-icon><Back /></el-icon>
          <span>包子公益</span>
        </div>
        
        <div class="page-title">
          <span class="title-icon">💸</span>
          <span class="title-text">额度划转</span>
        </div>

        <div class="header-icons">
          <div class="balance-display">
            <span class="balance-label">当前余额</span>
            <span class="balance-amount">${{ userStore.balance.toFixed(2) }}</span>
          </div>
          
          <el-dropdown @command="handleCommand" trigger="click">
            <el-avatar 
              class="user-avatar" 
              :size="36"
              :src="userStore.user?.avatar_url"
            >
              {{ userStore.user?.username?.charAt(0) }}
            </el-avatar>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item disabled>
                  <div class="dropdown-user">{{ userStore.user?.username }}</div>
                </el-dropdown-item>
                <el-dropdown-item command="dashboard">
                  <el-icon>🏠</el-icon>返回主页
                </el-dropdown-item>
                <el-dropdown-item command="logout">
                  <el-icon><SwitchButton /></el-icon>退出登录
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </div>
    </div>

    <!-- 主内容区 -->
    <div class="main-content">
      <el-card class="transfer-card">
        <template #header>
          <div class="card-header">
            <span class="header-subtitle">将 5202030.xyz 额度划转至 codeqaq.com</span>
          </div>
        </template>

      <!-- 额度信息展示 -->
      <el-row :gutter="20" class="quota-info">
        <el-col :span="12">
          <el-card shadow="hover" class="info-card donehub-card">
            <div class="card-content">
              <div class="platform-name">
                <span class="platform-icon">🎯</span>
                5202030.xyz
              </div>
              <div class="balance">
                <span class="amount">${{ quotaInfo.donehub_quota_dollars }}</span>
              </div>
              <div class="status">
                <el-tag v-if="quotaInfo.donehub_user_exists" type="success" size="small">账号存在</el-tag>
                <el-tag v-else type="danger" size="small">账号不存在</el-tag>
              </div>
            </div>
          </el-card>
        </el-col>

        <el-col :span="12">
          <el-card shadow="hover" class="info-card newapi-card">
            <div class="card-content">
              <div class="platform-name">
                <span class="platform-icon">🚀</span>
                codeqaq.com
              </div>
              <div class="balance">
                <span class="amount">${{ quotaInfo.newapi_quota_dollars }}</span>
              </div>
              <div class="status">
                <el-tag v-if="quotaInfo.newapi_user_exists" type="success" size="small">账号存在</el-tag>
                <el-tag v-else type="danger" size="small">账号不存在</el-tag>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 划转提示 -->
      <el-alert
        v-if="!canTransfer"
        :title="getAlertMessage()"
        type="warning"
        :closable="false"
        class="transfer-alert"
        show-icon
      />

      <!-- 划转表单 -->
      <el-form
        v-if="canTransfer"
        ref="formRef"
        :model="transferForm"
        :rules="rules"
        label-width="120px"
        class="transfer-form"
      >
        <el-form-item label="划转金额" prop="amount">
          <el-input-number
            v-model="transferForm.amount"
            :min="1"
            :max="quotaInfo.can_transfer_dollars"
            :step="10"
            placeholder="请输入划转金额（美元）"
            class="amount-input"
          />
          <div class="amount-info">
            <span>可划转: ${{ quotaInfo.can_transfer_dollars }}</span>
            <span class="quick-amount" @click="setMaxAmount">划转全部</span>
          </div>
        </el-form-item>

        <el-form-item label="划转说明">
          <div class="transfer-rules">
            <p>• 单次最多划转 {{ quotaInfo.max_transfer_amount }} 美元</p>
            <p>• codeqaq.com 账户余额不能超过 200 美元</p>
            <p>• 每日仅可划转 {{ quotaInfo.daily_limit }} 次</p>
            <p v-if="quotaInfo.has_transferred_today" class="warning-text">• 今日已划转，明天再来吧！</p>
          </div>
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            :loading="loading"
            :disabled="!canTransfer || quotaInfo.has_transferred_today"
            @click="handleTransfer"
            class="transfer-button"
          >
            <span v-if="!loading">立即划转</span>
            <span v-else>划转中...</span>
          </el-button>
        </el-form-item>
      </el-form>

      <!-- 划转历史 -->
      <div class="history-section">
        <div class="section-title">
          <span class="title-icon">📜</span>
          <span>划转历史</span>
        </div>

        <div class="table-responsive">
        <el-table
          :data="historyList"
          stripe
          style="width: 100%"
          v-loading="historyLoading"
        >
          <el-table-column prop="created_at" label="划转时间" width="180">
            <template #default="{ row }">
              {{ formatDateTime(row.created_at) }}
            </template>
          </el-table-column>
          <el-table-column prop="transfer_amount_dollars" label="划转金额" width="120">
            <template #default="{ row }">
              <span class="amount-text">${{ row.transfer_amount_dollars }}</span>
            </template>
          </el-table-column>
          <el-table-column label="5202030.xyz" width="150">
            <template #default="{ row }">
              <div class="balance-change">
                <span>${{ (row.donehub_before_quota / 500000).toFixed(2) }}</span>
                <span class="arrow">→</span>
                <span>${{ (row.donehub_after_quota / 500000).toFixed(2) }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="codeqaq.com" width="150">
            <template #default="{ row }">
              <div class="balance-change">
                <span>${{ (row.newapi_before_quota / 500000).toFixed(2) }}</span>
                <span class="arrow">→</span>
                <span>${{ (row.newapi_after_quota / 500000).toFixed(2) }}</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="100">
            <template #default="{ row }">
              <el-tag v-if="row.status === 'success'" type="success" size="small">成功</el-tag>
              <el-tag v-else-if="row.status === 'failed'" type="danger" size="small">失败</el-tag>
              <el-tag v-else-if="row.status === 'rollback'" type="warning" size="small">已回滚</el-tag>
              <el-tag v-else type="info" size="small">处理中</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="error_message" label="备注" show-overflow-tooltip>
            <template #default="{ row }">
              {{ row.error_message || '-' }}
            </template>
          </el-table-column>
        </el-table>
        </div>

        <el-pagination
          v-if="historyTotal > 0"
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :total="historyTotal"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          class="pagination"
          @current-change="loadHistory"
          @size-change="loadHistory"
        />
      </div>
    </el-card>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Back, SwitchButton } from '@element-plus/icons-vue'
import { useUserStore } from '@/stores/user'
import { getQuotaInfo, executeTransfer, getTransferHistory } from '@/api/quotaTransfer'

const router = useRouter()
const userStore = useUserStore()

const loading = ref(false)
const historyLoading = ref(false)
const formRef = ref(null)

// 额度信息
const quotaInfo = ref({
  donehub_quota_dollars: 0,
  newapi_quota_dollars: 0,
  can_transfer_dollars: 0,
  has_transferred_today: false,
  donehub_user_exists: false,
  newapi_user_exists: false,
  daily_limit: 1,
  max_transfer_amount: 200
})

// 划转表单
const transferForm = ref({
  amount: 0
})

// 历史记录
const historyList = ref([])
const historyTotal = ref(0)
const currentPage = ref(1)
const pageSize = ref(20)

// 表单验证规则
const rules = {
  amount: [
    { required: true, message: '请输入划转金额', trigger: 'blur' },
    { 
      validator: (rule, value, callback) => {
        if (value <= 0) {
          callback(new Error('划转金额必须大于0'))
        } else if (value > quotaInfo.value.can_transfer_dollars) {
          callback(new Error(`超过可划转金额 $${quotaInfo.value.can_transfer_dollars}`))
        } else if (value > quotaInfo.value.max_transfer_amount) {
          callback(new Error(`超过单次最大划转金额 $${quotaInfo.value.max_transfer_amount}`))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ]
}

// 是否可以划转
const canTransfer = computed(() => {
  return quotaInfo.value.donehub_user_exists && 
         quotaInfo.value.newapi_user_exists && 
         quotaInfo.value.can_transfer_dollars > 0 &&
         !quotaInfo.value.has_transferred_today
})

// 获取提示信息
const getAlertMessage = () => {
  if (!quotaInfo.value.donehub_user_exists) {
    return '未找到 5202030.xyz 账号，无法进行划转'
  }
  if (!quotaInfo.value.newapi_user_exists) {
    return '未找到 codeqaq.com 账号，请先前往 codeqaq.com 注册账号'
  }
  if (quotaInfo.value.has_transferred_today) {
    return '今日已完成划转，每日仅可划转一次，明天再来吧！'
  }
  if (quotaInfo.value.can_transfer_dollars <= 0) {
    return '5202030.xyz 余额不足或 codeqaq.com 余额已达上限'
  }
  return '未知错误'
}

// 设置最大金额
const setMaxAmount = () => {
  transferForm.value.amount = quotaInfo.value.can_transfer_dollars
}

// 格式化日期时间
const formatDateTime = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

// 加载额度信息
const loadQuotaInfo = async () => {
  try {
    const res = await getQuotaInfo()
    quotaInfo.value = res
    
    // 初始化划转金额为可划转金额的一半（最小为10）
    if (quotaInfo.value.can_transfer_dollars > 0) {
      transferForm.value.amount = Math.max(10, Math.floor(quotaInfo.value.can_transfer_dollars / 2))
    }
  } catch (error) {
    ElMessage.error(error.message || '获取额度信息失败')
  }
}

// 加载历史记录
const loadHistory = async () => {
  historyLoading.value = true
  try {
    const res = await getTransferHistory(currentPage.value, pageSize.value)
    historyList.value = res.items
    historyTotal.value = res.total
  } catch (error) {
    ElMessage.error(error.message || '获取历史记录失败')
  } finally {
    historyLoading.value = false
  }
}

// 执行划转
const handleTransfer = async () => {
  if (!formRef.value) return
  
  await formRef.value.validate(async (valid) => {
    if (!valid) return
    
    try {
      await ElMessageBox.confirm(
        `确认将 $${transferForm.value.amount} 从 5202030.xyz 划转至 codeqaq.com？`,
        '确认划转',
        {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        }
      )
      
      loading.value = true
      const res = await executeTransfer(transferForm.value.amount)
      
      ElMessage.success(res.message || '划转成功')
      
      // 重新加载数据
      await loadQuotaInfo()
      await loadHistory()
      
      // 重置表单
      transferForm.value.amount = 0
      
    } catch (error) {
      if (error !== 'cancel') {
        ElMessage.error(error.message || '划转失败')
      }
    } finally {
      loading.value = false
    }
  })
}

// 返回主页
const goBack = () => {
  router.push('/dashboard')
}

// 处理下拉菜单命令
const handleCommand = (command) => {
  if (command === 'dashboard') {
    router.push('/dashboard')
  } else if (command === 'logout') {
    userStore.clearAuth()
    ElMessage.success('已退出登录')
    router.push('/')
  }
}

// 页面加载
onMounted(async () => {
  await loadQuotaInfo()
  await loadHistory()
})
</script>

<style scoped>
.quota-transfer-container {
  min-height: 100vh;
  background: url('@/assets/wallpaper-04.jpg') center center / cover no-repeat fixed;
  background-size: cover;
  position: relative;
  image-rendering: -webkit-optimize-contrast;
  image-rendering: crisp-edges;
}

.quota-transfer-container::before {
  content: '';
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(102, 126, 234, 0.15);
  z-index: 0;
  pointer-events: none;
}

/* 顶部导航栏样式 */
.header {
  background: rgba(102, 126, 234, 0.95);
  backdrop-filter: blur(20px);
  position: sticky;
  top: 0;
  z-index: 100;
  position: relative;
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 0.75rem 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 2rem;
}

.logo {
  font-size: 1.3rem;
  color: #ffffff;
  font-weight: 800;
  white-space: nowrap;
  flex-shrink: 0;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  letter-spacing: 1px;
  display: flex;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  transition: all 0.3s ease;
  background: linear-gradient(135deg, #ffffff 0%, rgba(255, 255, 255, 0.9) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.logo:hover {
  transform: translateX(-3px);
  opacity: 0.9;
}

.logo .el-icon {
  color: #ffffff;
  -webkit-text-fill-color: #ffffff;
}

.page-title {
  display: flex;
  align-items: center;
  gap: 10px;
  color: #ffffff;
  font-size: 1.2rem;
  font-weight: 600;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.title-icon {
  font-size: 1.5rem;
}

.header-icons {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.balance-display {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  padding: 0.5rem 1rem;
  background: rgba(255, 255, 255, 0.1);
  backdrop-filter: blur(10px);
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  transition: all 0.3s ease;
  white-space: nowrap;
}

.balance-display:hover {
  background: rgba(255, 255, 255, 0.15);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.balance-label {
  font-size: 0.85rem;
  font-weight: 500;
  color: rgba(255, 255, 255, 0.8);
  letter-spacing: 0.5px;
  margin-bottom: 2px;
}

.balance-amount {
  font-size: 0.95rem;
  font-weight: 900;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Helvetica Neue", Arial, sans-serif;
  background: linear-gradient(135deg, #ffd700 0%, #ffed4e 50%, #ffa500 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: 0.5px;
}

.user-avatar {
  cursor: pointer;
  transition: all 0.3s ease;
  border: 2px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
}

.user-avatar:hover {
  transform: scale(1.05);
  border-color: rgba(255, 255, 255, 0.5);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
}

.dropdown-user {
  font-weight: 600;
  color: #303133;
  padding: 4px 0;
}

/* 主内容区域 */
.main-content {
  padding: 20px;
  max-width: 1200px;
  margin: 0 auto;
  position: relative;
  z-index: 1;
}

.transfer-card {
  border-radius: 16px;
  background: linear-gradient(135deg, 
    rgba(255, 255, 255, 0.95) 0%,
    rgba(248, 250, 255, 0.95) 50%,
    rgba(240, 245, 255, 0.95) 100%
  );
  backdrop-filter: blur(15px);
  box-shadow: 0 8px 32px rgba(102, 126, 234, 0.25), 
              0 4px 16px rgba(0, 0, 0, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.8);
  transition: all 0.3s ease;
}

.transfer-card:hover {
  box-shadow: 0 12px 48px rgba(102, 126, 234, 0.35), 
              0 8px 24px rgba(0, 0, 0, 0.15);
  transform: translateY(-2px);
}

.card-header {
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, 
    rgba(102, 126, 234, 0.08) 0%,
    rgba(118, 75, 162, 0.05) 100%
  );
  margin: -20px -20px 20px -20px;
  padding: 20px;
  border-radius: 16px 16px 0 0;
}

.header-subtitle {
  font-size: 16px;
  font-weight: 600;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: 0.5px;
}

.quota-info {
  margin-bottom: 30px;
}

.info-card {
  border-radius: 12px;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  backdrop-filter: blur(10px);
  position: relative;
  overflow: hidden;
}

.info-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  border-radius: 12px;
  padding: 2px;
  background: linear-gradient(135deg, transparent 0%, rgba(255, 255, 255, 0.5) 100%);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}

.info-card:hover {
  transform: translateY(-8px) scale(1.02);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.18);
}

.donehub-card {
  background: linear-gradient(135deg, 
    rgba(64, 158, 255, 0.15) 0%,
    rgba(100, 180, 255, 0.08) 50%,
    rgba(255, 255, 255, 0.95) 100%
  );
  border: 2px solid rgba(64, 158, 255, 0.3);
  box-shadow: 0 4px 20px rgba(64, 158, 255, 0.2),
              inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.donehub-card:hover {
  border-color: rgba(64, 158, 255, 0.5);
  box-shadow: 0 12px 40px rgba(64, 158, 255, 0.35),
              inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.newapi-card {
  background: linear-gradient(135deg, 
    rgba(103, 194, 58, 0.15) 0%,
    rgba(130, 210, 80, 0.08) 50%,
    rgba(255, 255, 255, 0.95) 100%
  );
  border: 2px solid rgba(103, 194, 58, 0.3);
  box-shadow: 0 4px 20px rgba(103, 194, 58, 0.2),
              inset 0 1px 0 rgba(255, 255, 255, 0.8);
}

.newapi-card:hover {
  border-color: rgba(103, 194, 58, 0.5);
  box-shadow: 0 12px 40px rgba(103, 194, 58, 0.35),
              inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.card-content {
  text-align: center;
}

.platform-name {
  font-size: 16px;
  font-weight: bold;
  color: #606266;
  margin-bottom: 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.platform-icon {
  font-size: 24px;
}

.balance {
  margin-bottom: 15px;
}

.amount {
  font-size: 32px;
  font-weight: bold;
  color: #303133;
}

.status {
  margin-top: 10px;
}

.transfer-alert {
  margin-bottom: 20px;
}

.transfer-form {
  margin-top: 30px;
  padding: 24px;
  background: linear-gradient(135deg, 
    rgba(240, 242, 255, 0.6) 0%,
    rgba(245, 247, 252, 0.5) 50%,
    rgba(250, 251, 255, 0.6) 100%
  );
  border-radius: 12px;
  backdrop-filter: blur(8px);
  border: 1px solid rgba(102, 126, 234, 0.15);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.5),
              0 2px 8px rgba(102, 126, 234, 0.08);
}

.amount-input {
  width: 300px;
}

.amount-info {
  display: flex;
  align-items: center;
  gap: 15px;
  margin-top: 8px;
  font-size: 14px;
  color: #909399;
}

.quick-amount {
  color: #409eff;
  cursor: pointer;
  user-select: none;
}

.quick-amount:hover {
  text-decoration: underline;
}

.transfer-rules {
  font-size: 14px;
  color: #606266;
  line-height: 1.8;
}

.transfer-rules p {
  margin: 5px 0;
}

.warning-text {
  color: #e6a23c;
  font-weight: bold;
}

.transfer-button {
  width: 200px;
  height: 44px;
  font-size: 16px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  box-shadow: 0 4px 15px rgba(102, 126, 234, 0.4);
  transition: all 0.3s ease;
}

.transfer-button:hover {
  background: linear-gradient(135deg, #764ba2 0%, #667eea 100%);
  box-shadow: 0 6px 20px rgba(102, 126, 234, 0.5);
  transform: translateY(-2px);
}

.transfer-button:active {
  transform: translateY(0);
  box-shadow: 0 2px 10px rgba(102, 126, 234, 0.3);
}

.history-section {
  margin-top: 40px;
  padding-top: 30px;
  border-top: 2px solid transparent;
  border-image: linear-gradient(90deg, 
    transparent 0%,
    rgba(102, 126, 234, 0.3) 20%,
    rgba(102, 126, 234, 0.5) 50%,
    rgba(102, 126, 234, 0.3) 80%,
    transparent 100%
  ) 1;
}

.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 20px;
}

.title-icon {
  font-size: 24px;
}

.amount-text {
  font-weight: bold;
  color: #409eff;
}

.balance-change {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
}

.arrow {
  color: #909399;
}

.pagination {
  margin-top: 20px;
  justify-content: center;
}
</style>
