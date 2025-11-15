<template>
  <div class="lottery-station">
    <!-- 标题区 -->
    <div class="station-header">
      <div class="title-section">
        <h2 class="station-title">🎁 神秘盲盒</h2>
        <p class="station-subtitle">开启盲盒，赢取 10-100$ 额度奖励</p>
      </div>
    </div>

    <!-- 信息统计 -->
    <div class="stats-bar">
      <div class="stat-item">
        <div class="stat-icon">🎫</div>
        <div class="stat-content">
          <div class="stat-label">剩余次数</div>
          <div class="stat-value">{{ lotteryData.remaining_attempts }}</div>
        </div>
      </div>
      
      <div class="stat-item">
        <div class="stat-icon">💰</div>
        <div class="stat-content">
          <div class="stat-label">单次消耗</div>
          <div class="stat-value">{{ lotteryData.cost }}$</div>
        </div>
      </div>
      
      <div class="stat-item" v-if="lotteryData.can_purchase_extra">
        <div class="stat-icon">🛒</div>
        <div class="stat-content">
          <div class="stat-label">已购买</div>
          <div class="stat-value">{{ lotteryData.extra_purchased }}/{{ lotteryData.extra_purchase_limit }}</div>
        </div>
      </div>
    </div>

    <!-- 老虎机 -->
    <div class="slot-machine">
      <div class="slot-machine-frame">
        <!-- 顶部装饰 -->
        <div class="slot-top">
          <div class="slot-light"></div>
          <div class="slot-title">🎰 JACKPOT 🎰</div>
          <div class="slot-light"></div>
        </div>
        
        <!-- 滚轮区域 -->
        <div class="slot-reels">
          <div 
            v-for="(reel, index) in reels" 
            :key="index"
            class="slot-reel"
            :class="{ spinning: reel.spinning }"
          >
            <div class="reel-container" :style="{ transform: `translateY(${reel.position}px)` }">
              <div 
                v-for="(symbol, sIndex) in reel.symbols" 
                :key="sIndex"
                class="reel-symbol"
              >
                {{ symbol.icon }}
                <div class="symbol-label">{{ symbol.value }}$</div>
              </div>
            </div>
            
            <!-- 高亮框 -->
            <div class="reel-highlight" :class="{ active: reel.stopped && !isDrawing }"></div>
          </div>
        </div>
        
        <!-- 中奖线 -->
        <div class="win-line" :class="{ active: showWinLine }"></div>
        
        <!-- 底部装饰 -->
        <div class="slot-bottom">
          <div class="slot-light-strip"></div>
        </div>
      </div>
    </div>

    <!-- 中奖显示卡片 -->
    <div class="prize-display" v-if="lastPrize > 0">
      <div class="prize-card">
        <div class="prize-card-icon">💎</div>
        <div class="prize-card-content">
          <div class="prize-card-amount">{{ lastPrize }}$</div>
          <div class="prize-card-label">恭喜中奖</div>
        </div>
      </div>
    </div>

    <!-- 操作按钮区 -->
    <div class="action-bar">
      <el-button
        type="primary"
        size="large"
        :disabled="lotteryData.remaining_attempts <= 0 || isDrawing"
        :loading="isDrawing"
        @click="startDraw"
        class="draw-button"
      >
        <span v-if="!isDrawing">开启盲盒 ({{ lotteryData.cost }}$)</span>
        <span v-else>开启中...</span>
      </el-button>
      
      <el-button
        v-if="lotteryData.can_purchase_extra"
        type="warning"
        size="large"
        :loading="purchasing"
        @click="showPurchaseDialog"
        class="purchase-button"
      >
        购买次数
      </el-button>
    </div>

    <!-- 中奖弹窗 -->
    <el-dialog
      v-model="showWinDialog"
      title=""
      width="400px"
      align-center
      :show-close="false"
      class="win-dialog"
    >
      <div class="win-content">
        <div class="win-animation">
          <div class="firework"></div>
          <div class="firework"></div>
          <div class="firework"></div>
        </div>
        <div class="win-icon">🎉</div>
        <h3 class="win-title">恭喜中奖！</h3>
        <div class="win-prize">{{ winPrize }}$</div>
        <p class="win-desc">奖励已自动充值到账户</p>
      </div>
      <template #footer>
        <el-button type="primary" size="large" @click="closeWinDialog">
          太棒了！
        </el-button>
      </template>
    </el-dialog>

    <!-- 购买次数弹窗 -->
    <el-dialog
      v-model="showPurchaseModal"
      title="购买抽奖次数"
      width="450px"
    >
      <div class="purchase-content">
        <div class="purchase-info">
          <p>💡 每次消耗 <span class="highlight">{{ lotteryData.extra_purchase_cost }}$</span></p>
          <p>📦 今日已购买：<span class="highlight">{{ lotteryData.extra_purchased }}/{{ lotteryData.extra_purchase_limit }}</span></p>
          <p>🎯 剩余可购买：<span class="highlight">{{ lotteryData.extra_purchase_limit - lotteryData.extra_purchased }}</span> 次</p>
        </div>

        <el-divider />

        <div class="quantity-selector">
          <label>选择购买数量：</label>
          <el-radio-group v-model="purchaseQuantity">
            <el-radio 
              v-for="num in availablePurchaseOptions" 
              :key="num" 
              :label="num"
              :disabled="num > (lotteryData.extra_purchase_limit - lotteryData.extra_purchased)"
            >
              {{ num }} 次 ({{ num * lotteryData.extra_purchase_cost }}$)
            </el-radio>
          </el-radio-group>
        </div>

        <div class="purchase-summary">
          <p>共需支付：<span class="total-cost">{{ purchaseQuantity * lotteryData.extra_purchase_cost }}$</span></p>
        </div>
      </div>
      
      <template #footer>
        <el-button @click="showPurchaseModal = false">取消</el-button>
        <el-button 
          type="primary" 
          :loading="purchasing"
          @click="confirmPurchase"
        >
          确认购买
        </el-button>
      </template>
    </el-dialog>

    <!-- 抽奖历史 -->
    <div class="lottery-history">
      <div class="history-header">
        <h3>📜 抽奖记录</h3>
      </div>
      
      <div class="history-list">
        <div 
          v-for="record in lotteryData.history" 
          :key="record.id"
          class="history-item"
        >
          <div class="history-date">
            <span class="date-badge">第 {{ record.attempt_number }} 次</span>
            <span class="time-text">{{ formatTime(record.created_at) }}</span>
          </div>
          
          <div class="history-prize">
            <span class="prize-tag win">+{{ record.quota }}$</span>
            <span class="prize-tag cost">-{{ record.cost }}$</span>
            <span 
              class="prize-tag net"
              :class="record.quota - record.cost > 0 ? 'profit' : 'loss'"
            >
              {{ record.quota - record.cost > 0 ? '+' : '' }}{{ record.quota - record.cost }}$
            </span>
          </div>
          
          <div class="history-code" v-if="record.redemption_code">
            <span class="code-label">兑换码：</span>
            <span class="code-value">{{ record.redemption_code }}</span>
          </div>
        </div>
        
        <div v-if="!lotteryData.history || lotteryData.history.length === 0" class="empty-history">
          <el-empty description="暂无抽奖记录" />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { lottery, purchaseExtraAttempts } from '@/api/lottery'
import { useDashboardStore } from '@/stores/dashboard'

const dashboardStore = useDashboardStore()
const lotteryData = computed(() => dashboardStore.lotteryData)

// 老虎机符号定义
const allSymbols = [
  { icon: '💎', value: 100, color: '#ff6b00' },
  { icon: '🔔', value: 60, color: '#ffd700' },
  { icon: '💰', value: 50, color: '#4CAF50' },
  { icon: '🍒', value: 30, color: '#E91E63' },
  { icon: '🍋', value: 20, color: '#FFC107' },
  { icon: '🍊', value: 10, color: '#FF9800' }
]

// 老虎机滚轮数据（3个滚轮）
const reels = reactive([
  { spinning: false, stopped: false, position: 0, symbols: [], finalSymbol: null },
  { spinning: false, stopped: false, position: 0, symbols: [], finalSymbol: null },
  { spinning: false, stopped: false, position: 0, symbols: [], finalSymbol: null }
])

// 状态
const isDrawing = ref(false)
const showWinDialog = ref(false)
const showWinLine = ref(false)
const winPrize = ref(0)
const lastPrize = ref(0)
const showPurchaseModal = ref(false)
const purchasing = ref(false)
const purchaseQuantity = ref(1)

// 初始化滚轮符号
const initReels = () => {
  reels.forEach(reel => {
    // 每个滚轮20个符号（循环显示）
    reel.symbols = Array.from({ length: 20 }, (_, i) => 
      allSymbols[i % allSymbols.length]
    )
    reel.position = 0
    reel.spinning = false
    reel.stopped = false
  })
}

// 组件挂载时初始化
onMounted(() => {
  initReels()
})

// 可购买数量选项
const availablePurchaseOptions = computed(() => {
  const max = lotteryData.value.extra_purchase_limit - lotteryData.value.extra_purchased
  return [1, 2, 3, 4, 5].filter(n => n <= max)
})

// 开始抽奖（老虎机版）
const startDraw = async () => {
  if (lotteryData.value.remaining_attempts <= 0) {
    ElMessage.warning('今日抽奖次数已用完，可购买额外次数')
    return
  }

  isDrawing.value = true
  showWinLine.value = false
  
  // 重置滚轮状态
  reels.forEach(reel => {
    reel.spinning = false
    reel.stopped = false
    reel.position = 0
  })

  try {
    // 🎰 调用抽奖 API
    const response = await lottery()
    
    if (response.success) {
      const prize = response.quota
      
      // 根据奖金找到对应的符号
      const targetSymbol = allSymbols.find(s => s.value === prize) || allSymbols[allSymbols.length - 1]
      
      // 🎬 第一阶段：三个滚轮同时开始转动
      reels.forEach(reel => {
        reel.spinning = true
      })
      
      // 快速滚动1秒
      const spinDuration = 1000
      const spinSpeed = 30 // 每帧移动像素
      const symbolHeight = 120 // 符号高度
      
      const startTime = Date.now()
      const spinInterval = setInterval(() => {
        reels.forEach(reel => {
          if (reel.spinning) {
            reel.position -= spinSpeed
            // 循环滚动
            if (Math.abs(reel.position) >= symbolHeight * reel.symbols.length) {
              reel.position = 0
            }
          }
        })
      }, 16) // 60fps
      
      await new Promise(resolve => setTimeout(resolve, spinDuration))
      
      // 🎬 第二阶段：滚轮依次停止（制造悬念）
      for (let i = 0; i < reels.length; i++) {
        await new Promise(resolve => setTimeout(resolve, 400))
        
        // 停在目标符号位置
        const targetIndex = reels[i].symbols.findIndex(s => s.value === targetSymbol.value)
        if (targetIndex !== -1) {
          reels[i].position = -(targetIndex * symbolHeight)
          reels[i].finalSymbol = targetSymbol
        }
        
        reels[i].spinning = false
        reels[i].stopped = true
      }
      
      clearInterval(spinInterval)
      
      // 🎬 第三阶段：显示中奖线
      await new Promise(resolve => setTimeout(resolve, 300))
      showWinLine.value = true
      
      // 更新最近中奖金额
      lastPrize.value = prize
      
      // 显示中奖弹窗
      await new Promise(resolve => setTimeout(resolve, 500))
      winPrize.value = prize
      showWinDialog.value = true
      
      // 更新数据
      await dashboardStore.loadDashboard()
    }
  } catch (error) {
    const detail = error.response?.data?.detail
    if (detail && typeof detail === 'object') {
      ElMessage.warning(detail.message || '抽奖失败')
    } else {
      ElMessage.error('抽奖失败，请重试')
    }
  } finally {
    isDrawing.value = false
  }
}

// 关闭中奖弹窗
const closeWinDialog = () => {
  showWinDialog.value = false
}

// 显示购买弹窗
const showPurchaseDialog = () => {
  const maxCanBuy = lotteryData.value.extra_purchase_limit - lotteryData.value.extra_purchased
  if (maxCanBuy <= 0) {
    ElMessage.warning('今日购买次数已达上限')
    return
  }
  
  purchaseQuantity.value = 1
  showPurchaseModal.value = true
}

// 确认购买
const confirmPurchase = async () => {
  purchasing.value = true
  
  try {
    const response = await purchaseExtraAttempts(purchaseQuantity.value)
    
    if (response.success) {
      ElMessage.success(`成功购买 ${purchaseQuantity.value} 次抽奖机会`)
      showPurchaseModal.value = false
      await dashboardStore.loadDashboard()
    }
  } catch (error) {
    const detail = error.response?.data?.detail
    if (detail && typeof detail === 'object') {
      ElMessage.warning(detail.message || '购买失败')
    } else {
      ElMessage.error('购买失败，请重试')
    }
  } finally {
    purchasing.value = false
  }
}

// 格式化时间
const formatTime = (timeStr) => {
  if (!timeStr) return ''
  const date = new Date(timeStr)
  return date.toLocaleString('zh-CN', { 
    month: '2-digit', 
    day: '2-digit', 
    hour: '2-digit', 
    minute: '2-digit' 
  })
}
</script>

<style scoped>
.lottery-station {
  max-width: 1000px;
  margin: 0 auto;
  padding: 1rem;
  overflow-x: hidden;
}

/* 标题区 */
.station-header {
  text-align: center;
  margin-bottom: 2rem;
}

.title-section {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(255, 255, 255, 0.85));
  padding: 1.5rem 1rem;
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(10px);
}

.station-title {
  font-size: 1.8rem;
  font-weight: 800;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 0.5rem;
}

.station-subtitle {
  font-size: 0.9rem;
  color: #666;
  font-weight: 500;
}

@media (min-width: 768px) {
  .title-section {
    padding: 2rem;
  }
  
  .station-title {
    font-size: 2.5rem;
  }
  
  .station-subtitle {
    font-size: 1rem;
  }
}

/* 统计栏 */
.stats-bar {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(100px, 1fr));
  gap: 0.75rem;
  margin-bottom: 1.5rem;
}

@media (min-width: 768px) {
  .stats-bar {
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 1rem;
    margin-bottom: 2rem;
  }
}

.stat-item {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.95), rgba(255, 255, 255, 0.85));
  padding: 0.9rem;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
  transition: transform 0.3s, box-shadow 0.3s;
  min-height: 70px;
}

@media (min-width: 768px) {
  .stat-item {
    padding: 1.5rem;
    gap: 1rem;
    min-height: 90px;
  }
}

.stat-item:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.12);
}

.stat-icon {
  font-size: 1.8rem;
  line-height: 1;
}

@media (min-width: 768px) {
  .stat-icon {
    font-size: 2.5rem;
  }
}

.stat-content {
  flex: 1;
}

.stat-label {
  font-size: 0.75rem;
  color: #999;
  margin-bottom: 0.25rem;
}

@media (min-width: 768px) {
  .stat-label {
    font-size: 0.85rem;
  }
}

.stat-value {
  font-size: 1.3rem;
  font-weight: 800;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

@media (min-width: 768px) {
  .stat-value {
    font-size: 1.8rem;
  }
}

/* 老虎机 */
.slot-machine {
  max-width: 700px;
  margin: 0 auto 2rem;
  padding: 0 0.5rem;
}

@media (min-width: 768px) {
  .slot-machine {
    padding: 0;
  }
}

.mystery-box {
  aspect-ratio: 1;
  cursor: pointer;
  position: relative;
  transition: transform 0.3s, filter 0.3s;
  width: 100%;
  overflow: hidden;
}

.mystery-box:hover:not(.revealed) {
  transform: scale(1.05);
}

.mystery-box:active {
  transform: scale(0.98);
}

.mystery-box.flipping {
  filter: brightness(1.3) drop-shadow(0 0 20px rgba(255, 215, 0, 0.8));
  animation: pulse 0.2s ease-in-out;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

.box-inner {
  width: 100%;
  height: 100%;
  position: absolute;
  top: 0;
  left: 0;
  transform-style: preserve-3d;
  transition: transform 0.6s;
}

.mystery-box.flipping .box-inner {
  transform: rotateY(180deg);
}

.box-front,
.box-back {
  position: absolute;
  width: 100%;
  height: 100%;
  backface-visibility: hidden;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.1);
}

@media (min-width: 768px) {
  .box-front,
  .box-back {
    border-radius: 16px;
  }
}

.box-front {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  position: relative;
  overflow: hidden;
}

.box-icon {
  font-size: 2rem;
  margin-bottom: 0.25rem;
  animation: bounce 2s infinite;
}

@media (min-width: 768px) {
  .box-icon {
    font-size: 3rem;
    margin-bottom: 0.5rem;
  }
}

@keyframes bounce {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-10px); }
}

.box-question {
  font-size: 1.5rem;
  font-weight: 800;
  color: white;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

@media (min-width: 768px) {
  .box-question {
    font-size: 2rem;
  }
}

.box-shine {
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: linear-gradient(
    45deg,
    transparent 30%,
    rgba(255, 255, 255, 0.3) 50%,
    transparent 70%
  );
  animation: shine 3s infinite;
}

@keyframes shine {
  0% { transform: translateX(-100%) translateY(-100%) rotate(45deg); }
  100% { transform: translateX(100%) translateY(100%) rotate(45deg); }
}

.box-back {
  background: linear-gradient(135deg, #ffd700 0%, #ffed4e 100%);
  transform: rotateY(180deg);
}

.mystery-box.winning .box-back {
  animation: glow 0.6s infinite alternate, shake 0.5s ease-in-out;
}

@keyframes glow {
  from {
    box-shadow: 0 0 30px rgba(255, 215, 0, 0.8), 0 0 60px rgba(255, 215, 0, 0.5);
  }
  to {
    box-shadow: 0 0 60px rgba(255, 215, 0, 1), 0 0 100px rgba(255, 215, 0, 0.7);
  }
}

@keyframes shake {
  0%, 100% { transform: rotate(0deg); }
  10%, 30%, 50%, 70%, 90% { transform: rotate(-5deg); }
  20%, 40%, 60%, 80% { transform: rotate(5deg); }
}

.prize-icon {
  font-size: 2rem;
  margin-bottom: 0.25rem;
  animation: sparkle 1s infinite;
}

@media (min-width: 768px) {
  .prize-icon {
    font-size: 3rem;
    margin-bottom: 0.5rem;
  }
}

@keyframes sparkle {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.2); }
}

.prize-amount {
  font-size: 1.3rem;
  font-weight: 900;
  color: #ff6b00;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.2);
  margin-bottom: 0.15rem;
}

@media (min-width: 768px) {
  .prize-amount {
    font-size: 2rem;
    margin-bottom: 0.25rem;
  }
}

.prize-label {
  font-size: 0.7rem;
  color: #ff6b00;
  font-weight: 600;
}

@media (min-width: 768px) {
  .prize-label {
    font-size: 0.9rem;
  }
}

/* 中奖显示卡片 */
.prize-display {
  display: flex;
  justify-content: center;
  margin-bottom: 1.5rem;
  padding: 0 0.5rem;
}

.prize-card {
  background: linear-gradient(135deg, #ffd700 0%, #ffed4e 100%);
  padding: 1.5rem 2rem;
  border-radius: 16px;
  display: flex;
  align-items: center;
  gap: 1rem;
  box-shadow: 0 8px 32px rgba(255, 215, 0, 0.6), 0 0 60px rgba(255, 215, 0, 0.4);
  animation: prizeEnter 0.8s cubic-bezier(0.68, -0.55, 0.265, 1.55), prizeGlow 1.5s ease-in-out infinite;
  position: relative;
  overflow: hidden;
}

.prize-card::before {
  content: '';
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: linear-gradient(
    45deg,
    transparent 30%,
    rgba(255, 255, 255, 0.4) 50%,
    transparent 70%
  );
  animation: prizeShine 2s infinite;
}

@keyframes prizeEnter {
  0% {
    transform: scale(0) rotate(-180deg) translateY(-50px);
    opacity: 0;
  }
  60% {
    transform: scale(1.2) rotate(10deg) translateY(0);
  }
  100% {
    transform: scale(1) rotate(0deg) translateY(0);
    opacity: 1;
  }
}

@keyframes prizeGlow {
  0%, 100% {
    box-shadow: 0 8px 32px rgba(255, 215, 0, 0.6), 0 0 60px rgba(255, 215, 0, 0.4);
  }
  50% {
    box-shadow: 0 8px 40px rgba(255, 215, 0, 0.8), 0 0 80px rgba(255, 215, 0, 0.6);
  }
}

@keyframes prizeShine {
  0% {
    transform: translateX(-100%) translateY(-100%) rotate(45deg);
  }
  100% {
    transform: translateX(100%) translateY(100%) rotate(45deg);
  }
}

.prize-card-icon {
  font-size: 3rem;
  animation: bounce 1s infinite;
  position: relative;
  z-index: 1;
}

.prize-card-content {
  text-align: left;
  position: relative;
  z-index: 1;
}

.prize-card-amount {
  font-size: 2rem;
  font-weight: 900;
  color: #ff6b00;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  margin-bottom: 0.25rem;
}

.prize-card-label {
  font-size: 1rem;
  color: #ff6b00;
  font-weight: 600;
}

@media (min-width: 768px) {
  .prize-card {
    padding: 2rem 3rem;
  }
  
  .prize-card-icon {
    font-size: 4rem;
  }
  
  .prize-card-amount {
    font-size: 2.5rem;
  }
  
  .prize-card-label {
    font-size: 1.2rem;
  }
}

/* 操作按钮 */
.action-bar {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
  margin-bottom: 2rem;
  padding: 0 0.5rem;
}

@media (min-width: 768px) {
  .action-bar {
    gap: 1rem;
    margin-bottom: 3rem;
    padding: 0;
  }
}

.draw-button,
.purchase-button {
  padding: 0.9rem 1.5rem;
  font-size: 1rem;
  font-weight: 700;
  border-radius: 12px;
  transition: all 0.3s;
  flex: 1;
  max-width: 200px;
}

@media (min-width: 768px) {
  .draw-button,
  .purchase-button {
    padding: 1rem 3rem;
    font-size: 1.2rem;
    flex: initial;
    max-width: none;
  }
}

.draw-button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(64, 158, 255, 0.3);
}

.purchase-button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(230, 162, 60, 0.3);
}

/* 中奖弹窗 */
:deep(.win-dialog) {
  border-radius: 16px;
  overflow: hidden;
}

.win-content {
  text-align: center;
  padding: 2rem 1rem;
  position: relative;
}

.win-animation {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  pointer-events: none;
  overflow: hidden;
}

.firework {
  position: absolute;
  width: 4px;
  height: 4px;
  background: #ffd700;
  border-radius: 50%;
  animation: firework 1s infinite;
}

.firework:nth-child(1) {
  top: 20%;
  left: 20%;
  animation-delay: 0s;
}

.firework:nth-child(2) {
  top: 30%;
  right: 20%;
  animation-delay: 0.3s;
}

.firework:nth-child(3) {
  bottom: 30%;
  left: 30%;
  animation-delay: 0.6s;
}

@keyframes firework {
  0% {
    transform: scale(0);
    opacity: 1;
  }
  100% {
    transform: scale(20);
    opacity: 0;
  }
}

.win-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
  animation: bounce 1s infinite;
}

.win-title {
  font-size: 1.8rem;
  font-weight: 800;
  color: #333;
  margin-bottom: 1rem;
}

.win-prize {
  font-size: 3rem;
  font-weight: 900;
  background: linear-gradient(135deg, #ffd700 0%, #ffed4e 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 1rem;
}

.win-desc {
  font-size: 1rem;
  color: #666;
}

/* 购买弹窗 */
.purchase-content {
  padding: 1rem 0;
}

.purchase-info {
  background: #f5f7fa;
  padding: 1rem;
  border-radius: 8px;
  margin-bottom: 1rem;
}

.purchase-info p {
  margin: 0.5rem 0;
  font-size: 0.95rem;
  color: #666;
}

.highlight {
  color: #409eff;
  font-weight: 700;
}

.quantity-selector {
  margin: 1.5rem 0;
}

.quantity-selector label {
  display: block;
  margin-bottom: 1rem;
  font-weight: 600;
  color: #333;
}

.purchase-summary {
  background: #fff3e0;
  padding: 1rem;
  border-radius: 8px;
  text-align: center;
}

.purchase-summary p {
  font-size: 1.1rem;
  color: #666;
  margin: 0;
}

.total-cost {
  font-size: 1.5rem;
  font-weight: 800;
  color: #ff6b00;
}

/* 历史记录 */
.lottery-history {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 16px;
  padding: 2rem;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}

.history-header h3 {
  font-size: 1.5rem;
  font-weight: 700;
  color: #333;
  margin-bottom: 1.5rem;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.history-item {
  background: #f5f7fa;
  padding: 1rem 1.5rem;
  border-radius: 12px;
  transition: transform 0.2s, box-shadow 0.2s;
}

.history-item:hover {
  transform: translateX(4px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
}

.history-date {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-bottom: 0.75rem;
}

.date-badge {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
}

.time-text {
  color: #999;
  font-size: 0.9rem;
}

.history-prize {
  display: flex;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
  flex-wrap: wrap;
}

.prize-tag {
  padding: 0.35rem 0.75rem;
  border-radius: 6px;
  font-size: 0.9rem;
  font-weight: 700;
}

.prize-tag.win {
  background: #d4edda;
  color: #155724;
}

.prize-tag.cost {
  background: #f8d7da;
  color: #721c24;
}

.prize-tag.net {
  background: #d1ecf1;
  color: #0c5460;
}

.prize-tag.net.profit {
  background: #d4edda;
  color: #155724;
}

.prize-tag.net.loss {
  background: #f8d7da;
  color: #721c24;
}

.history-code {
  font-size: 0.85rem;
  color: #999;
}

.code-label {
  margin-right: 0.5rem;
}

.code-value {
  color: #666;
  font-family: monospace;
  background: #fff;
  padding: 0.15rem 0.5rem;
  border-radius: 4px;
}

.empty-history {
  padding: 2rem;
  text-align: center;
}

.lottery-history {
  margin-top: 2rem;
}

@media (min-width: 768px) {
  .lottery-history {
    margin-top: 3rem;
  }
}
</style>
