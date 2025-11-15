<template>
  <div class="quota-transfer-page">
  <div class="quota-transfer-container">
    <!-- 顶部导航栏 -->
    <div class="header">
      <div class="header-content">
        <div class="page-title">
          <span class="title-icon">💸</span>
          <span class="title-text">额度划转</span>
        </div>
        <div class="header-actions">
          <el-button type="primary" size="small" @click="openBindingDialog">
            绑定外部账号
          </el-button>
        </div>
      </div>
    </div>

    <!-- 主内容区 -->
    <div class="main-content">
      <!-- 提示信息 -->
      <el-alert
        v-if="quotaInfo.has_donated"
        :title="`🎁 投喂用户特权：您每日可额外划转 ${quotaInfo.donehub.donated_bonus || 0} 美元到DoneHub，${quotaInfo.newapi.donated_bonus || 0} 美元到NewAPI`"
        type="success"
        :closable="false"
        class="privilege-alert"
        show-icon
      />

      <!-- 划转卡片区 -->
      <el-row :gutter="24" class="transfer-cards">
        <!-- DoneHub 划转卡片 -->
        <el-col :span="12">
          <el-card class="transfer-card donehub-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <span class="platform-icon">🎯</span>
                <div class="platform-info">
                  <div class="platform-name">DoneHub</div>
                  <div class="platform-url">5202030.xyz</div>
                </div>
              </div>
            </template>

            <div class="card-body">
              <!-- 灵石信息 -->
              <div class="balance-section">
                <div class="balance-item">
                  <span class="label">当前灵石</span>
                  <span class="value">{{ quotaInfo.donehub.target_balance_dollars }} 枚</span>
                </div>
                <div class="balance-item">
                  <span class="label">今日可划转</span>
                  <span class="value highlight">${{ quotaInfo.donehub.can_transfer_dollars }}</span>
                </div>
              </div>

              <!-- 状态标签 -->
              <div class="status-tags">
                <el-tag v-if="quotaInfo.donehub.user_exists" type="success" size="small">账号已绑定</el-tag>
                <el-tag v-else type="danger" size="small">账号未找到</el-tag>
                <el-tag v-if="quotaInfo.donehub.has_transferred_today" type="warning" size="small">今日已划转</el-tag>
              </div>

              <!-- 划转表单 -->
              <div class="transfer-form" v-if="canTransferDoneHub">
                <el-input-number
                  v-model="donehubAmount"
                  :min="1"
                  :max="quotaInfo.donehub.can_transfer_dollars"
                  :step="10"
                  placeholder="输入金额"
                  class="amount-input"
                />
                <div class="quick-buttons">
                  <el-button size="small" @click="setDonehubAmount(50)">50</el-button>
                  <el-button size="small" @click="setDonehubAmount(100)">100</el-button>
                  <el-button size="small" @click="setDonehubAmount(200)">200</el-button>
                  <el-button size="small" type="primary" @click="setDonehubAmount(quotaInfo.donehub.can_transfer_dollars)">最大</el-button>
                </div>
                <el-button
                  type="primary"
                  :loading="donehubLoading"
                  :disabled="!donehubAmount || donehubAmount <= 0"
                  @click="handleTransfer('donehub')"
                  class="transfer-btn"
                  block
                >
                  立即划转 ${{ donehubAmount || 0 }}
                </el-button>
              </div>

              <!-- 不可划转提示 -->
              <el-alert
                v-else
                :title="getDonehubAlertMessage()"
                type="warning"
                :closable="false"
                show-icon
              />

              <!-- 规则说明 -->
              <div class="rules">
                <div class="rule-title">划转规则</div>
                <div class="rule-item">• 每日最多: ${{ quotaInfo.donehub.max_daily_amount }}</div>
                <div class="rule-item">• 每日限制: {{ quotaInfo.donehub.daily_limit }} 次</div>
              </div>
            </div>
          </el-card>
        </el-col>

        <!-- NewAPI 划转卡片 -->
        <el-col :span="12">
          <el-card class="transfer-card newapi-card" shadow="hover">
            <template #header>
              <div class="card-header">
                <span class="platform-icon">🚀</span>
                <div class="platform-info">
                  <div class="platform-name">NewAPI</div>
                  <div class="platform-url">codeqaq.com</div>
                </div>
              </div>
            </template>

            <div class="card-body">
              <!-- 灵石信息 -->
              <div class="balance-section">
                <div class="balance-item">
                  <span class="label">当前灵石</span>
                  <span class="value">{{ quotaInfo.newapi.target_balance_dollars }} 枚</span>
                </div>
                <div class="balance-item">
                  <span class="label">今日可划转</span>
                  <span class="value highlight">${{ quotaInfo.newapi.can_transfer_dollars }}</span>
                </div>
              </div>

              <!-- 状态标签 -->
              <div class="status-tags">
                <el-tag v-if="quotaInfo.newapi.user_exists" type="success" size="small">账号已绑定</el-tag>
                <el-tag v-else type="danger" size="small">账号未找到</el-tag>
                <el-tag v-if="quotaInfo.newapi.has_transferred_today" type="warning" size="small">今日已划转</el-tag>
              </div>

              <!-- 划转表单 -->
              <div class="transfer-form" v-if="canTransferNewAPI">
                <el-input-number
                  v-model="newapiAmount"
                  :min="1"
                  :max="quotaInfo.newapi.can_transfer_dollars"
                  :step="10"
                  placeholder="输入金额"
                  class="amount-input"
                />
                <div class="quick-buttons">
                  <el-button size="small" @click="setNewapiAmount(50)">50</el-button>
                  <el-button size="small" @click="setNewapiAmount(100)">100</el-button>
                  <el-button size="small" @click="setNewapiAmount(200)">200</el-button>
                  <el-button size="small" type="primary" @click="setNewapiAmount(quotaInfo.newapi.can_transfer_dollars)">最大</el-button>
                </div>
                <el-button
                  type="primary"
                  :loading="newapiLoading"
                  :disabled="!newapiAmount || newapiAmount <= 0"
                  @click="handleTransfer('newapi')"
                  class="transfer-btn"
                  block
                >
                  立即划转 ${{ newapiAmount || 0 }}
                </el-button>
              </div>

              <!-- 不可划转提示 -->
              <el-alert
                v-else
                :title="getNewapiAlertMessage()"
                type="warning"
                :closable="false"
                show-icon
              />

              <!-- 规则说明 -->
              <div class="rules">
                <div class="rule-title">划转规则</div>
                <div class="rule-item">• 每日最多: ${{ quotaInfo.newapi.max_daily_amount }}</div>
                <div class="rule-item">• 每日限制: {{ quotaInfo.newapi.daily_limit }} 次</div>
              </div>
            </div>
          </el-card>
        </el-col>
      </el-row>

      <!-- 划转历史 -->
      <el-card class="history-card" shadow="hover">
        <template #header>
          <div class="history-header">
            <div class="title">
              <span class="icon">📜</span>
              <span>划转历史</span>
            </div>
            <el-radio-group v-model="historyFilter" size="small" @change="loadHistory">
              <el-radio-button label="all">全部</el-radio-button>
              <el-radio-button label="donehub">DoneHub</el-radio-button>
              <el-radio-button label="newapi">NewAPI</el-radio-button>
            </el-radio-group>
          </div>
        </template>

        <div class="table-responsive">
        <el-table
          :data="historyList"
          style="width: 100%"
          v-loading="historyLoading"
        >
          <el-table-column prop="created_at" label="划转时间" width="180">
            <template #default="{ row }">
              {{ formatDateTime(row.created_at) }}
            </template>
          </el-table-column>
          <el-table-column prop="target_system" label="目标系统" width="120">
            <template #default="{ row }">
              <el-tag v-if="row.target_system === 'donehub'" type="primary" size="small">DoneHub</el-tag>
              <el-tag v-else type="success" size="small">NewAPI</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="transfer_amount_dollars" label="划转金额" width="120">
            <template #default="{ row }">
              <span class="amount-text">${{ row.transfer_amount_dollars }}</span>
            </template>
          </el-table-column>
          <el-table-column label="本系统灵石变化" width="180">
            <template #default="{ row }">
              <div class="balance-change">
                <span>{{ (row.source_balance_before / 500000).toFixed(0) }} 枚</span>
                <span class="arrow">→</span>
                <span>{{ (row.source_balance_after / 500000).toFixed(0) }} 枚</span>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="目标系统余额变化" width="180">
            <template #default="{ row }">
              <div class="balance-change" v-if="row.target_system === 'donehub' && row.donehub_before_quota">
                <span>${{ (row.donehub_before_quota / 500000).toFixed(2) }}</span>
                <span class="arrow">→</span>
                <span>${{ (row.donehub_after_quota / 500000).toFixed(2) }}</span>
              </div>
              <div class="balance-change" v-else-if="row.target_system === 'newapi' && row.newapi_before_quota">
                <span>${{ (row.newapi_before_quota / 500000).toFixed(2) }}</span>
                <span class="arrow">→</span>
                <span>${{ (row.newapi_after_quota / 500000).toFixed(2) }}</span>
              </div>
              <span v-else>-</span>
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
      </el-card>
    </div>
  </div>

  <!-- 外部账号绑定弹窗 -->
  <el-dialog
    v-model="bindingDialogVisible"
    title="绑定划转目标系统账号"
    width="420px"
    class="dark-gold-dialog"
  >
    <p style="margin-bottom: 12px; font-size: 13px; color: rgba(255, 255, 255, 0.7)">
      {{ bindingHint || '请填写在 DoneHub / NewAPI 系统中使用的用户名，用于匹配目标账号后再进行额度划转。' }}
    </p>
    <el-form :model="bindingForm" label-width="140px">
      <el-form-item label="DoneHub 用户名">
        <el-input
          v-model="bindingForm.donehub_username"
          placeholder="例如：你在 DoneHub 站点的用户名"
          clearable
        />
      </el-form-item>
      <el-form-item label="NewAPI 用户名">
        <el-input
          v-model="bindingForm.newapi_username"
          placeholder="例如：你在 codeqaq.com 的用户名"
          clearable
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="bindingDialogVisible = false">取消</el-button>
      <el-button type="primary" :loading="bindingSaving" @click="submitBinding">
        保存绑定
      </el-button>
    </template>
  </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useUserStore } from '@/stores/user'
import {
  getQuotaInfo,
  executeTransfer,
  getTransferHistory,
  getQuotaBinding,
  updateQuotaBinding
} from '@/api/quotaTransfer'

const userStore = useUserStore()

const donehubLoading = ref(false)
const newapiLoading = ref(false)
const historyLoading = ref(false)

// 额度信息
const quotaInfo = ref({
  source_balance_dollars: 0,
  has_donated: false,
  donehub: {
    target_balance_dollars: 0,
    can_transfer_dollars: 0,
    has_transferred_today: false,
    max_daily_amount: 200,
    donated_bonus: 0,
    daily_limit: 1,
    user_exists: false
  },
  newapi: {
    target_balance_dollars: 0,
    can_transfer_dollars: 0,
    has_transferred_today: false,
    max_daily_amount: 200,
    donated_bonus: 0,
    daily_limit: 1,
    user_exists: false
  }
})

// 划转金额
const donehubAmount = ref(0)
const newapiAmount = ref(0)

// 历史记录
const historyList = ref([])
const historyTotal = ref(0)
const currentPage = ref(1)
const pageSize = ref(20)
const historyFilter = ref('all')

// 外部账号绑定
const bindingDialogVisible = ref(false)
const bindingSaving = ref(false)
const bindingForm = ref({
  donehub_username: '',
  newapi_username: ''
})
const bindingHint = ref('')

const openBindingDialog = () => {
  bindingHint.value = '请填写在 DoneHub / NewAPI 系统中使用的用户名，用于匹配目标账号后再进行额度划转。'
  bindingDialogVisible.value = true
}

// 是否可以划转
const canTransferDoneHub = computed(() => {
  return quotaInfo.value.donehub.user_exists && 
         quotaInfo.value.donehub.can_transfer_dollars > 0 &&
         !quotaInfo.value.donehub.has_transferred_today
})

const canTransferNewAPI = computed(() => {
  return quotaInfo.value.newapi.user_exists && 
         quotaInfo.value.newapi.can_transfer_dollars > 0 &&
         !quotaInfo.value.newapi.has_transferred_today
})

// 获取提示信息
const getDonehubAlertMessage = () => {
  if (!quotaInfo.value.donehub.user_exists) {
    return '未绑定 DoneHub 账号，请先在上方弹窗中绑定用户名'
  }
  if (quotaInfo.value.donehub.has_transferred_today) {
    return '今日已完成划转，明天再来吧！'
  }
  if (quotaInfo.value.donehub.can_transfer_dollars <= 0) {
    return '本系统余额不足或目标系统余额已达上限'
  }
  return '未知错误'
}

const getNewapiAlertMessage = () => {
  if (!quotaInfo.value.newapi.user_exists) {
    return '未绑定 NewAPI 账号，请先在上方弹窗中绑定用户名'
  }
  if (quotaInfo.value.newapi.has_transferred_today) {
    return '今日已完成划转，明天再来吧！'
  }
  if (quotaInfo.value.newapi.can_transfer_dollars <= 0) {
    return '本系统余额不足或目标系统余额已达上限'
  }
  return '未知错误'
}

// 设置金额
const setDonehubAmount = (amount) => {
  donehubAmount.value = Math.min(amount, quotaInfo.value.donehub.can_transfer_dollars)
}

const setNewapiAmount = (amount) => {
  newapiAmount.value = Math.min(amount, quotaInfo.value.newapi.can_transfer_dollars)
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
    
    // 初始化划转金额
    if (quotaInfo.value.donehub.can_transfer_dollars > 0) {
      donehubAmount.value = Math.min(50, quotaInfo.value.donehub.can_transfer_dollars)
    }
    if (quotaInfo.value.newapi.can_transfer_dollars > 0) {
      newapiAmount.value = Math.min(50, quotaInfo.value.newapi.can_transfer_dollars)
    }
  } catch (error) {
    ElMessage.error(error.message || '获取额度信息失败')
  }
}

// 加载外部账号绑定
const loadBinding = async () => {
  try {
    const res = await getQuotaBinding()
    bindingForm.value.donehub_username = res.donehub_username || ''
    bindingForm.value.newapi_username = res.newapi_username || ''
  } catch (error) {
    // 绑定信息加载失败不影响主流程
  }
}

// 加载历史记录
const loadHistory = async () => {
  historyLoading.value = true
  try {
    const res = await getTransferHistory(
      currentPage.value,
      pageSize.value,
      historyFilter.value === 'all' ? null : historyFilter.value
    )
    historyList.value = res.items
    historyTotal.value = res.total
  } catch (error) {
    ElMessage.error(error.message || '获取历史记录失败')
  } finally {
    historyLoading.value = false
  }
}

// 执行划转
const handleTransfer = async (targetSystem) => {
  const amount = targetSystem === 'donehub' ? donehubAmount.value : newapiAmount.value
  const systemName = targetSystem === 'donehub' ? 'DoneHub' : 'NewAPI'

  // 如果目标系统账号不存在，引导用户先绑定
  if (targetSystem === 'donehub' && !quotaInfo.value.donehub.user_exists) {
    bindingHint.value = '未找到 DoneHub 账号，请先绑定在 DoneHub 站点使用的用户名，然后再发起划转。'
    bindingDialogVisible.value = true
    return
  }
  if (targetSystem === 'newapi' && !quotaInfo.value.newapi.user_exists) {
    bindingHint.value = '未找到 NewAPI 账号，请先绑定在 codeqaq.com 使用的用户名，然后再发起划转。'
    bindingDialogVisible.value = true
    return
  }
  
  if (!amount || amount <= 0) {
    ElMessage.warning('请输入划转金额')
    return
  }
  
  try {
    await ElMessageBox.confirm(
      `确认将 $${amount} 从本系统划转至 ${systemName}？`,
      '确认划转',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    if (targetSystem === 'donehub') {
      donehubLoading.value = true
    } else {
      newapiLoading.value = true
    }
    
    const res = await executeTransfer(targetSystem, amount)
    
    ElMessage.success(res.message || '划转成功')
    
    // 重新加载数据
    await Promise.all([loadQuotaInfo(), loadHistory()])
    
    // 重置金额
    if (targetSystem === 'donehub') {
      donehubAmount.value = 0
    } else {
      newapiAmount.value = 0
    }
    
    // 更新用户余额
    await userStore.fetchBalance()
    
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error(error.message || '划转失败')
    }
  } finally {
    if (targetSystem === 'donehub') {
      donehubLoading.value = false
    } else {
      newapiLoading.value = false
    }
  }
}

// 页面加载
onMounted(async () => {
  await Promise.all([loadBinding(), loadQuotaInfo(), loadHistory()])
})

// 提交外部账号绑定
const submitBinding = async () => {
  bindingSaving.value = true
  try {
    await updateQuotaBinding({
      donehub_username: bindingForm.value.donehub_username,
      newapi_username: bindingForm.value.newapi_username
    })
    ElMessage.success('账号绑定已保存')
    bindingDialogVisible.value = false
    await loadQuotaInfo()
  } catch (error) {
    ElMessage.error(error.message || '保存绑定信息失败')
  } finally {
    bindingSaving.value = false
  }
}
</script>

<style scoped>
.quota-transfer-container {
  width: 100%;
  min-height: 100vh;
  padding: 20px;
  position: relative;
  overflow: hidden;
}

/* 背景层（固定在视口） */
.quota-transfer-container::before {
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
.quota-transfer-container::after {
  content: '';
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    135deg,
    rgba(10, 15, 25, 0.88) 0%,
    rgba(18, 26, 38, 0.85) 100%
  );
  pointer-events: none;
  z-index: -1;
}

/* 顶部导航栏样式 */
.header {
  position: relative;
  z-index: 10;
  margin-bottom: 24px;
}

.header-content {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 16px;
  backdrop-filter: blur(20px);
  border: 1px solid rgba(212, 175, 55, 0.2);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}

.page-title {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 28px;
  font-weight: 800;
  background: linear-gradient(135deg, #ffeaa0, #d4af37);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-shadow: 0 0 30px rgba(212, 175, 55, 0.5);
  letter-spacing: 2px;
}

.title-icon {
  font-size: 1.5rem;
}

.header-actions {
  display: flex;
  align-items: center;
}



/* 主内容区域 */
.main-content {
  padding: 0;
  max-width: 1200px;
  margin: 0 auto;
  position: relative;
  z-index: 1;
}

.privilege-alert {
  margin-bottom: 24px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(103, 194, 58, 0.3);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}

/* 划转卡片 */
.transfer-cards {
  margin-bottom: 24px;
}

.transfer-card {
  border-radius: 20px;
  backdrop-filter: blur(20px);
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  height: 100%;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.05) 0%,
    rgba(255, 255, 255, 0.02) 100%
  );
  border: 1px solid rgba(212, 175, 55, 0.2);
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.4),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.transfer-card:hover {
  transform: translateY(-4px);
  border-color: rgba(212, 175, 55, 0.4);
  box-shadow: 0 12px 40px rgba(212, 175, 55, 0.3);
}

.donehub-card {
  border-left: 3px solid rgba(64, 158, 255, 0.6);
}

.donehub-card:hover {
  border-left-color: rgba(64, 158, 255, 0.9);
  box-shadow: 0 12px 40px rgba(64, 158, 255, 0.25);
}

.newapi-card {
  border-left: 3px solid rgba(103, 194, 58, 0.6);
}

.newapi-card:hover {
  border-left-color: rgba(103, 194, 58, 0.9);
  box-shadow: 0 12px 40px rgba(103, 194, 58, 0.25);
}

.card-header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.platform-icon {
  font-size: 32px;
}

.platform-name {
  font-size: 18px;
  font-weight: bold;
  color: #ffd700;
}

.platform-url {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
}

.card-body {
  padding-top: 8px;
}

.balance-section {
  display: flex;
  justify-content: space-around;
  margin-bottom: 20px;
  padding: 16px;
  background: rgba(255, 255, 255, 0.05);
  backdrop-filter: blur(10px);
  border-radius: 12px;
  border: 1px solid rgba(212, 175, 55, 0.1);
}

.balance-item {
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.balance-item .label {
  font-size: 13px;
  color: rgba(255, 255, 255, 0.7);
}

.balance-item .value {
  font-size: 24px;
  font-weight: bold;
  color: #fff;
}

.balance-item .value.highlight {
  background: linear-gradient(135deg, #ffeaa0, #d4af37);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.status-tags {
  display: flex;
  gap: 8px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.transfer-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.amount-input {
  width: 100%;
}

.quick-buttons {
  display: flex;
  gap: 8px;
}

.quick-buttons .el-button {
  flex: 1;
}

.transfer-btn {
  margin-top: 8px;
  height: 44px;
  font-size: 16px;
  font-weight: 700;
  background: linear-gradient(135deg, #ffeaa0, #d4af37);
  border: none;
  color: #000;
  box-shadow: 0 4px 15px rgba(212, 175, 55, 0.4);
  transition: all 0.3s ease;
}

.transfer-btn:hover {
  background: linear-gradient(135deg, #d4af37, #ffeaa0);
  box-shadow: 0 6px 20px rgba(212, 175, 55, 0.6);
  transform: translateY(-2px);
  color: #000;
}

.rules {
  margin-top: 20px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.03);
  backdrop-filter: blur(10px);
  border-radius: 8px;
  border: 1px solid rgba(212, 175, 55, 0.1);
  font-size: 13px;
}

.rule-title {
  font-weight: bold;
  margin-bottom: 8px;
  color: #ffd700;
}

.rule-item {
  color: rgba(255, 255, 255, 0.8);
  margin: 4px 0;
}

/* 历史记录卡片 */
.history-card {
  border-radius: 20px;
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.05) 0%,
    rgba(255, 255, 255, 0.02) 100%
  );
  backdrop-filter: blur(20px);
  border: 1px solid rgba(212, 175, 55, 0.2);
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.4),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.history-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.history-header .title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 18px;
  font-weight: bold;
  color: #ffd700;
}

.history-header .icon {
  font-size: 24px;
}

.amount-text {
  font-weight: bold;
  color: #ffd700;
}

.balance-change {
  display: flex;
  align-items: center;
  gap: 5px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.8);
}

.arrow {
  color: rgba(212, 175, 55, 0.6);
}

.pagination {
  margin-top: 20px;
  justify-content: center;
}

/* 表格容器 */
.table-responsive {
  overflow-x: auto;
}

/* 深色主题表格样式覆盖 */
:deep(.el-table) {
  --el-table-bg-color: rgba(255, 255, 255, 0.03) !important;
  --el-table-tr-bg-color: rgba(255, 255, 255, 0.02) !important;
  --el-table-header-bg-color: rgba(212, 175, 55, 0.1) !important;
  --el-table-row-hover-bg-color: rgba(212, 175, 55, 0.08) !important;
  --el-table-border-color: rgba(212, 175, 55, 0.15) !important;
  --el-table-text-color: rgba(255, 255, 255, 0.9) !important;
  --el-table-header-text-color: #ffd700 !important;
  background: transparent !important;
}

:deep(.el-table th.el-table__cell) {
  background: rgba(212, 175, 55, 0.1) !important;
  color: #ffd700 !important;
  font-weight: 700;
  border-bottom: 1px solid rgba(212, 175, 55, 0.3) !important;
}

:deep(.el-table td.el-table__cell) {
  color: rgba(255, 255, 255, 0.85) !important;
  border-bottom: 1px solid rgba(212, 175, 55, 0.1) !important;
}

:deep(.el-table__body tr:hover > td) {
  background: rgba(212, 175, 55, 0.08) !important;
}

:deep(.el-table__empty-text) {
  color: rgba(255, 255, 255, 0.5) !important;
}

/* Element Plus 组件深色主题适配 */
:deep(.el-alert) {
  background: rgba(255, 255, 255, 0.05) !important;
  border-color: rgba(212, 175, 55, 0.2) !important;
}

:deep(.el-alert__title) {
  color: rgba(255, 255, 255, 0.9) !important;
}

:deep(.el-tag) {
  background: rgba(255, 255, 255, 0.1) !important;
  border-color: rgba(212, 175, 55, 0.3) !important;
  color: rgba(255, 255, 255, 0.9) !important;
}

:deep(.el-input-number) {
  background: rgba(255, 255, 255, 0.05) !important;
}

:deep(.el-input__wrapper) {
  background: rgba(255, 255, 255, 0.05) !important;
  border-color: rgba(212, 175, 55, 0.2) !important;
  box-shadow: none !important;
}

:deep(.el-input__wrapper:hover) {
  border-color: rgba(212, 175, 55, 0.4) !important;
}

:deep(.el-input__wrapper.is-focus) {
  border-color: rgba(212, 175, 55, 0.6) !important;
}

:deep(.el-input__inner) {
  color: rgba(255, 255, 255, 0.9) !important;
}

:deep(.el-button) {
  border-color: rgba(212, 175, 55, 0.3) !important;
}

:deep(.el-button--small) {
  background: rgba(255, 255, 255, 0.05) !important;
  color: rgba(255, 255, 255, 0.8) !important;
}

:deep(.el-button--small:hover) {
  background: rgba(212, 175, 55, 0.2) !important;
  color: #ffd700 !important;
}

:deep(.el-pagination) {
  justify-content: center;
}

:deep(.el-pagination .btn-prev),
:deep(.el-pagination .btn-next),
:deep(.el-pagination .el-pager li) {
  background: rgba(255, 255, 255, 0.05) !important;
  color: rgba(255, 255, 255, 0.8) !important;
  border: 1px solid rgba(212, 175, 55, 0.2) !important;
}

:deep(.el-pagination .el-pager li.is-active) {
  background: rgba(212, 175, 55, 0.3) !important;
  color: #ffd700 !important;
}

:deep(.el-pagination .btn-prev:hover),
:deep(.el-pagination .btn-next:hover),
:deep(.el-pagination .el-pager li:hover) {
  color: #ffd700 !important;
  background: rgba(212, 175, 55, 0.15) !important;
}

:deep(.el-radio-group) {
  display: flex;
  gap: 8px;
}

:deep(.el-radio-button__inner) {
  background: rgba(255, 255, 255, 0.05) !important;
  border-color: rgba(212, 175, 55, 0.2) !important;
  color: rgba(255, 255, 255, 0.8) !important;
}

:deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
  background: rgba(212, 175, 55, 0.3) !important;
  border-color: rgba(212, 175, 55, 0.5) !important;
  color: #ffd700 !important;
}

:deep(.el-radio-button__inner:hover) {
  color: #ffd700 !important;
}

:deep(.el-card__header) {
  border-bottom: 1px solid rgba(212, 175, 55, 0.2) !important;
  background: rgba(255, 255, 255, 0.02) !important;
}
</style>
