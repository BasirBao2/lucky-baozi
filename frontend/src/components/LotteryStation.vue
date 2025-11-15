<template>
  <div class="lottery-station">
    <!-- 信息统计 -->
    <div class="stats-bar">
      <div class="stat-item">
        <span class="stat-icon">🎫</span>
        <span class="stat-text"
          >剩余 <strong>{{ lotteryData.remaining_attempts }}</strong> 次</span
        >
      </div>

      <div class="stat-divider"></div>

      <div class="stat-item">
        <span class="stat-icon">💰</span>
        <span class="stat-text" v-if="lotteryData.cost > 0"
          >消耗 <strong>{{ lotteryData.cost }} 灵石</strong></span
        >
        <span class="stat-text free" v-else>免费</span>
      </div>

      <div class="stat-divider"></div>

      <div class="stat-item">
        <span class="stat-icon">🎁</span>
        <span class="stat-text"
          >免费 <strong>{{ lotteryData.free_credits || 0 }}</strong> 次</span
        >
      </div>

      <div class="stat-divider" v-if="lotteryData.can_purchase_extra"></div>

      <div class="stat-item" v-if="lotteryData.can_purchase_extra">
        <span class="stat-icon">🛒</span>
        <span class="stat-text"
          >已购
          <strong
            >{{ lotteryData.extra_purchased }}/{{ lotteryData.extra_purchase_limit }}</strong
          ></span
        >
      </div>
    </div>

    <div class="guide-trigger">
      <el-button text type="primary" @click="showPrizeGuide = true">
        造化说明 & 轮回法则
      </el-button>
    </div>

    <!-- 轮回盘 -->
    <div class="slot-machine">
      <div :class="['slot-machine-frame', { 'slot-machine-frame--active': isDrawing }]">
        <div :class="['slot-frame-lights', { 'slot-frame-lights--active': isDrawing }]">
          <span
            v-for="light in frameLightPositions"
            :key="light.order"
            class="slot-frame-light"
            :style="{ top: light.top, left: light.left, '--light-order': light.order }"
          ></span>
        </div>
        <!-- 顶部装饰 -->
        <div class="slot-top">
          <div class="slot-light"></div>
          <div class="slot-title">☯️ 轮回盘 ☯️</div>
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
                :class="symbol.tone"
              >
                {{ symbol.icon }}
                <div class="symbol-label" :class="symbol.tone">
                  {{ formatPrizeValue(symbol.value) }}
                </div>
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

    <!-- 操作按钮区 -->
    <div class="action-bar">
      <!-- 开始按钮 -->
      <div class="start-button-container">
        <button
          :disabled="isDrawing"
          @click="handleStartClick"
          class="start-button"
          :class="{ active: isDrawing }"
        >
          <div class="button-glow"></div>
          <div class="button-glow-2"></div>
          <div class="button-ball">
            <div class="button-ball-inner">
              <span class="button-icon" v-if="!isDrawing">START</span>
              <span class="button-icon spinning" v-else>🎰</span>
            </div>
            <div class="button-shine"></div>
          </div>
          <div class="button-ring"></div>
        </button>
      </div>
    </div>

    <!-- 奖池说明弹窗 -->
    <el-dialog
      v-model="showPrizeGuide"
      title="☯️ 造化一览"
      width="850px"
      class="prize-guide-dialog"
      :center="false"
      :append-to-body="true"
    >
      <div class="prize-guide">
        <div class="guide-tip">感应相同仙缘即可获取对应造化，天劫亦会降临扣除修为</div>
        <div class="prize-grid" v-loading="prizeLoading">
          <div v-for="item in prizeMatrix" :key="item.label" class="prize-card" :class="item.tone">
            <div class="prize-icon">{{ item.icon }}</div>
            <div class="prize-info">
              <div class="prize-name">{{ item.label }}</div>
              <div class="prize-value">{{ formatPrizeValue(item.value) }}</div>
              <div class="prize-probability">{{ item.probability }}</div>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <el-button type="primary" size="large" @click="showPrizeGuide = false">我知道了</el-button>
      </template>
    </el-dialog>

    <!-- 购买次数弹窗 -->
    <el-dialog
      v-model="showPurchaseModal"
      title="💎 购买转生机会"
      width="650px"
      class="purchase-dialog dark-gold-dialog"
      :close-on-click-modal="true"
      destroy-on-close
    >
      <div class="purchase-content">
        <div class="purchase-stats">
          <div class="stat-box">
            <span class="stat-icon">💡</span>
            <div class="stat-info">
              <span class="stat-label">每次消耗</span>
              <span class="stat-value cost">{{ lotteryData.extra_purchase_cost }} 灵石</span>
            </div>
          </div>
          <div class="stat-box">
            <span class="stat-icon">📦</span>
            <div class="stat-info">
              <span class="stat-label">今日已购买</span>
              <span class="stat-value"
                >{{ lotteryData.extra_purchased }}/{{ lotteryData.extra_purchase_limit }}</span
              >
            </div>
          </div>
          <div class="stat-box">
            <span class="stat-icon">🎯</span>
            <div class="stat-info">
              <span class="stat-label">剩余可购买</span>
              <span class="stat-value reward"
                >{{ lotteryData.extra_purchase_limit - lotteryData.extra_purchased }} 次</span
              >
            </div>
          </div>
        </div>

        <div class="quantity-selector">
          <div class="selector-label">选择购买数量：</div>
          <el-radio-group v-model="purchaseQuantity" class="quantity-options">
            <el-radio
              v-for="num in availablePurchaseOptions"
              :key="num"
              :label="num"
              :disabled="num > lotteryData.extra_purchase_limit - lotteryData.extra_purchased"
            >
              <span class="radio-text">{{ num }} 次</span>
            </el-radio>
          </el-radio-group>
        </div>

        <div class="purchase-summary">
          <span class="summary-label">共需支付：</span>
          <span class="total-cost"
            >{{ purchaseQuantity * lotteryData.extra_purchase_cost }} 灵石</span
          >
        </div>
      </div>

      <template #footer>
        <el-button @click="showPurchaseModal = false" class="cancel-btn">取消</el-button>
        <el-button
          type="primary"
          :loading="purchasing"
          @click="confirmPurchase"
          class="confirm-btn"
        >
          <span v-if="!purchasing"
            >确认购买 (-{{ purchaseQuantity * lotteryData.extra_purchase_cost }} 灵石)</span
          >
          <span v-else>购买中...</span>
        </el-button>
      </template>
    </el-dialog>

    <!-- 轮回历史弹窗 -->
    <el-dialog
      v-model="showHistoryModal"
      title="📜 轮回记录"
      width="90%"
      class="history-dialog dark-gold-dialog"
      :center="false"
      top="10vh"
    >
      <div class="history-dialog-content">
        <div class="history-stats">
          <div class="stat-box">
            <div class="stat-icon">🎰</div>
            <div class="stat-info">
              <div class="stat-value">{{ lotteryData.history?.length || 0 }}</div>
              <div class="stat-label">总轮回次数</div>
            </div>
          </div>

          <div class="stat-box">
            <div class="stat-icon">💰</div>
            <div class="stat-info">
              <div class="stat-value">{{ totalRewards }} 灵石</div>
              <div class="stat-label">累计正向奖励</div>
            </div>
          </div>

          <div class="stat-box penalty">
            <div class="stat-icon">🧨</div>
            <div class="stat-info">
              <div class="stat-value penalty">-{{ totalPenalties }} 灵石</div>
              <div class="stat-label">累计惩罚</div>
            </div>
          </div>

          <div class="stat-box">
            <div class="stat-icon">📊</div>
            <div class="stat-info">
              <div class="stat-value" :class="netProfit > 0 ? 'profit' : 'loss'">
                {{ netProfit > 0 ? '+' : '' }}{{ netProfit }} 灵石
              </div>
              <div class="stat-label">净收益</div>
            </div>
          </div>
        </div>

        <el-divider class="history-divider" />

        <div class="history-list">
          <div v-for="record in lotteryData.history" :key="record.id" class="history-item">
            <div class="history-date">
              <span class="date-badge">第 {{ record.attempt_number }} 次</span>
              <span class="time-text">{{ formatTime(record.created_at) }}</span>
            </div>

            <div class="history-prize">
              <span class="prize-tag" :class="record.quota >= 0 ? 'win' : 'loss'">
                {{ record.quota >= 0 ? '+' : '' }}{{ record.quota }} 灵石
              </span>
              <span class="prize-tag cost" v-if="record.cost && record.cost > 0">
                -{{ record.cost }} 灵石
              </span>
              <span
                class="prize-tag net"
                :class="record.quota - (record.cost || 0) > 0 ? 'profit' : 'loss'"
              >
                {{ formatPrizeValue(record.quota - (record.cost || 0)) }}
              </span>
            </div>

            <div class="history-code" v-if="record.redemption_code">
              <span class="code-label">兑换码：</span>
              <span class="code-value">{{ record.redemption_code }}</span>
            </div>
          </div>

          <div
            v-if="!lotteryData.history || lotteryData.history.length === 0"
            class="empty-history"
          >
            <el-empty description="暂无轮回记录" />
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { lottery, purchaseExtraAttempts, getLotteryPrizes } from '@/api/lottery'
import { useDashboardStore } from '@/stores/dashboard'
import './SlotMachine.css'

const dashboardStore = useDashboardStore()
const lotteryData = computed(() => dashboardStore.lotteryData)

// 奖池默认配置(需与后端顺序保持一致，作为兜底数据)
const defaultPrizeMatrix = [
  {
    icon: '🩸',
    label: '九重天劫',
    value: -648,
    probability: '3%',
    description: '终极天劫，业力反噬扣除 648 灵石，极其罕见但威力巨大。',
    tone: 'penalty'
  },
  {
    icon: '☠️',
    label: '心魔入侵',
    value: -77,
    probability: '10%',
    description: '心魔缠身，道心受损扣除 77 灵石。',
    tone: 'penalty'
  },
  {
    icon: '🤡',
    label: '走火入魔',
    value: -50,
    probability: '8%',
    description: '修炼失控，灵力紊乱减 50 灵石。',
    tone: 'penalty'
  },
  {
    icon: '💣',
    label: '气息逆乱',
    value: -20,
    probability: '15%',
    description: '经脉受损，扣除 20 灵石修为。',
    tone: 'penalty'
  },
  {
    icon: '🍀',
    label: '小成造化',
    value: 30,
    probability: '22%',
    description: '寻常机缘，获得 30 灵石修为。',
    tone: 'reward'
  },
  {
    icon: '💰',
    label: '稳固根基',
    value: 50,
    probability: '18%',
    description: '根基扎实，增长 50 灵石修为。',
    tone: 'reward'
  },
  {
    icon: '🍒',
    label: '灵气小聚',
    value: 55,
    probability: '12%',
    description: '灵气汇聚，提升 55 灵石修为。',
    tone: 'reward'
  },
  {
    icon: '🔔',
    label: '六六顺遂',
    value: 66,
    probability: '8%',
    description: '天道眷顾，获取 66 灵石造化。',
    tone: 'reward'
  },
  {
    icon: '⭐',
    label: '七星高照',
    value: 77,
    probability: '4%',
    description: '星辰庇佑，赐予 77 灵石修为。',
    tone: 'reward'
  },
  {
    icon: '🧧',
    label: '八方来财',
    value: 88,
    probability: '2%',
    description: '财运亨通，获得 88 灵石福运。',
    tone: 'reward'
  },
  {
    icon: '💎',
    label: '百炼成仙',
    value: 100,
    probability: '0.8%',
    description: '大道契机，赐予 100 灵石修为。',
    tone: 'reward'
  },
  {
    icon: '🎊',
    label: '三生有幸',
    value: 333,
    probability: '0.15%',
    description: '三世机缘，瞬间获得 333 灵石造化。',
    tone: 'jackpot'
  },
  {
    icon: '🎉',
    label: '五福临门',
    value: 555,
    probability: '0.04%',
    description: '天降祥瑞，赐予 555 灵石福缘。',
    tone: 'jackpot'
  },
  {
    icon: '🏆',
    label: '六道圆满',
    value: 666,
    probability: '0.01%',
    description: '至高造化，获得 666 灵石无上仙缘。',
    tone: 'jackpot'
  }
]

const prizeMatrix = ref(defaultPrizeMatrix.map(item => ({ ...item })))

const detectTone = (value, tone) => {
  if (tone) return tone
  if (value < 0) return 'penalty'
  if (value >= 200) return 'jackpot'
  return 'reward'
}

const allSymbols = computed(() => {
  const source = prizeMatrix.value
  if (!source.length) {
    return [{ icon: '🎁', value: 0, tone: 'reward', label: '默认奖项' }]
  }
  return source.map(item => ({
    icon: item.icon,
    value: item.value,
    tone: detectTone(item.value, item.tone),
    label: item.label
  }))
})

const formatPrizeValue = value => {
  const number = Number(value ?? 0)
  if (Number.isNaN(number) || number === 0) {
    return '0 灵石'
  }
  return `${number > 0 ? '+' : ''}${number} 灵石`
}

const formatProbabilityText = weight => {
  if (typeof weight !== 'number' || Number.isNaN(weight)) {
    return ''
  }
  const percent = weight * 100
  const digits = percent >= 1 ? 2 : 3
  const text = percent.toFixed(digits).replace(/\.?0+$/, '')
  return `${text}%`
}

const prizeLoading = ref(false)

const applyPrizes = list => {
  const normalized = list
    .map(item => ({
      icon: item.icon || '🎁',
      label: item.label || `奖项 ${item.id}`,
      value: Number(item.value) || 0,
      probability: formatProbabilityText(Number(item.weight)) || item.probability || '',
      description: item.description || '',
      tone: detectTone(Number(item.value), item.tone),
      order_index: item.order_index ?? 0
    }))
    .sort((a, b) => (a.order_index ?? 0) - (b.order_index ?? 0))
  if (normalized.length) {
    prizeMatrix.value = normalized
    // 更新奖项后重新初始化滚轮
    initReels()
    console.log(`✅ 已加载 ${normalized.length} 个奖项配置`)
  }
}

const loadPrizes = async () => {
  try {
    prizeLoading.value = true
    const response = await getLotteryPrizes()
    if (Array.isArray(response) && response.length) {
      console.log(`☯️ 从数据库加载了 ${response.length} 个奖项`)
      applyPrizes(response)
    } else {
      console.warn('⚠️  数据库返回空数组，使用默认奖项配置')
    }
  } catch (error) {
    // 静默失败，保留默认数据
    console.warn('❌ 加载奖项配置失败，使用默认配置', error)
  } finally {
    prizeLoading.value = false
  }
}

const FRAME_LIGHT_COUNT = 64
const FRAME_LIGHT_WIDTH = 100
const FRAME_LIGHT_HEIGHT = 60
const CORNER_THRESHOLD = 0.08
const frameLightPositions = Array.from({ length: FRAME_LIGHT_COUNT }, (_, index) => {
  const perimeter = 2 * (FRAME_LIGHT_WIDTH + FRAME_LIGHT_HEIGHT)
  let distance = (perimeter / FRAME_LIGHT_COUNT) * index
  let topRatio = 0
  let leftRatio = 0

  if (distance <= FRAME_LIGHT_WIDTH) {
    leftRatio = distance / FRAME_LIGHT_WIDTH
    topRatio = 0
  } else if (distance <= FRAME_LIGHT_WIDTH + FRAME_LIGHT_HEIGHT) {
    leftRatio = 1
    topRatio = (distance - FRAME_LIGHT_WIDTH) / FRAME_LIGHT_HEIGHT
  } else if (distance <= FRAME_LIGHT_WIDTH * 2 + FRAME_LIGHT_HEIGHT) {
    leftRatio = 1 - (distance - FRAME_LIGHT_WIDTH - FRAME_LIGHT_HEIGHT) / FRAME_LIGHT_WIDTH
    topRatio = 1
  } else {
    leftRatio = 0
    topRatio = 1 - (distance - FRAME_LIGHT_WIDTH * 2 - FRAME_LIGHT_HEIGHT) / FRAME_LIGHT_HEIGHT
  }

  return {
    top: `${topRatio * 100}%`,
    left: `${leftRatio * 100}%`,
    order: index
  }
}).filter(light => {
  const top = parseFloat(light.top) / 100
  const left = parseFloat(light.left) / 100

  const isTopLeftCorner = top < CORNER_THRESHOLD && left < CORNER_THRESHOLD
  const isTopRightCorner = top < CORNER_THRESHOLD && left > 1 - CORNER_THRESHOLD
  const isBottomLeftCorner = top > 1 - CORNER_THRESHOLD && left < CORNER_THRESHOLD
  const isBottomRightCorner = top > 1 - CORNER_THRESHOLD && left > 1 - CORNER_THRESHOLD

  return !(isTopLeftCorner || isTopRightCorner || isBottomLeftCorner || isBottomRightCorner)
})

// 轮回盘滚轮数据（3个滚轮）
const reels = reactive([
  { spinning: false, stopped: false, position: 0, symbols: [], finalSymbol: null },
  { spinning: false, stopped: false, position: 0, symbols: [], finalSymbol: null },
  { spinning: false, stopped: false, position: 0, symbols: [], finalSymbol: null }
])

// 状态
const isDrawing = ref(false)
const showWinLine = ref(false)
const showPrizeGuide = ref(false)
const showPurchaseModal = ref(false)
const showHistoryModal = ref(false)
const purchasing = ref(false)
const purchaseQuantity = ref(1)

// 初始化滚轮符号
const initReels = () => {
  const symbols = allSymbols.value.length
    ? allSymbols.value
    : [{ icon: '🎁', value: 0, tone: 'reward', label: '默认奖项' }]
  reels.forEach(reel => {
    // 每个滚轮20个符号（循环显示）
    reel.symbols = Array.from({ length: 20 }, (_, i) => symbols[i % symbols.length])
    reel.position = 0
    reel.spinning = false
    reel.stopped = false
  })
}

// 组件挂载时初始化
onMounted(async () => {
  // 加载奖项配置（loadPrizes内部的applyPrizes会自动调用initReels）
  await loadPrizes()

  // 如果加载失败（使用默认数据），确保滚轮被初始化
  if (prizeMatrix.value === defaultPrizeMatrix || prizeMatrix.value.length === 0) {
    initReels()
  }

  // 确保加载最新的轮回数据
  if (!lotteryData.value.remaining_attempts && lotteryData.value.remaining_attempts !== 0) {
    await dashboardStore.loadDashboard()
  }
})

// 可购买数量选项
const availablePurchaseOptions = computed(() => {
  const max = lotteryData.value.extra_purchase_limit - lotteryData.value.extra_purchased
  return [1, 5, 10, 15, 20, 30].filter(n => n <= max)
})

// 统计数据
const totalRewards = computed(() => {
  if (!lotteryData.value.history) return 0
  return lotteryData.value.history.reduce((sum, record) => {
    return sum + (record.quota > 0 ? record.quota : 0)
  }, 0)
})

const totalPenalties = computed(() => {
  if (!lotteryData.value.history) return 0
  return lotteryData.value.history.reduce((sum, record) => {
    return sum + (record.quota < 0 ? Math.abs(record.quota) : 0)
  }, 0)
})

const totalCost = computed(() => {
  if (!lotteryData.value.history) return 0
  return lotteryData.value.history.reduce((sum, record) => sum + (record.cost || 0), 0)
})

const netProfit = computed(() => {
  return totalRewards.value - totalPenalties.value - totalCost.value
})

// 处理START按钮点击
const handleStartClick = async () => {
  // 立即基于本地状态判断，避免点击后因刷新阻塞而“无响应”
  if (lotteryData.value.remaining_attempts <= 0) {
    showPurchaseDialog()
    // 后台刷新，不阻塞用户反馈
    dashboardStore.loadDashboard().catch(() => {})
  } else {
    startDraw()
  }
}

// 开始轮回（轮回盘版）
const startDraw = async () => {
  if (lotteryData.value.remaining_attempts <= 0) return

  isDrawing.value = true
  showWinLine.value = false

  // 重置滚轮状态
  reels.forEach(reel => {
    reel.spinning = false
    reel.stopped = false
    reel.position = 0
  })

  // 先让滚轮立即转动，给出即时的视觉反馈
  const spinSpeed = 30 // 每帧移动像素
  const reelElement = document.querySelector('.slot-reel')
  const symbolHeight = reelElement ? reelElement.offsetHeight : 280
  reels.forEach(reel => (reel.spinning = true))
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

  const minSpinDuration = 1000
  const spinStart = Date.now()

  try {
    // ☯️ 并发请求后端结果，同时保持滚动，不阻塞动画启动
    const response = await lottery()

    if (response.success) {
      const prize = response.quota

      // 根据奖金找到对应的符号
      const symbolPool = allSymbols.value
      const targetSymbol =
        symbolPool.find(s => s.value === prize) ||
        symbolPool[symbolPool.length - 1] || { value: prize, icon: '🎁', tone: detectTone(prize) }

      // 确保至少滚动了最短时长
      const elapsed = Date.now() - spinStart
      if (elapsed < minSpinDuration) {
        await new Promise(resolve => setTimeout(resolve, minSpinDuration - elapsed))
      }

      // 🎬 依次停止滚轮（制造悬念）
      for (let i = 0; i < reels.length; i++) {
        // 停在目标符号位置（居中显示）
        const targetIndex = reels[i].symbols.findIndex(s => s.value === targetSymbol.value)
        if (targetIndex !== -1) {
          // position = -(index * symbolHeight)
          reels[i].position = -(targetIndex * symbolHeight)
          reels[i].finalSymbol = targetSymbol
        }
        reels[i].spinning = false
        reels[i].stopped = true
        await new Promise(resolve => setTimeout(resolve, 400))
      }

      clearInterval(spinInterval)

      // 🎬 第三阶段：显示中奖线
      await new Promise(resolve => setTimeout(resolve, 300))
      showWinLine.value = true

      // 显示中奖消息提示
      await new Promise(resolve => setTimeout(resolve, 500))
      showPrizeNotification(prize)

      // 更新数据
      await dashboardStore.loadDashboard()
    }
  } catch (error) {
    clearInterval(spinInterval)
    reels.forEach(reel => {
      reel.spinning = false
      reel.stopped = true
    })
    const detail = error.response?.data?.detail
    if (detail && typeof detail === 'object') {
      ElMessage.warning(detail.message || '轮回失败')
    } else {
      ElMessage.error('轮回失败，请重试')
    }
  } finally {
    isDrawing.value = false
  }
}

// 显示中奖消息提示
const showPrizeNotification = prize => {
  let message = ''
  let icon = ''

  if (prize >= 666) {
    icon = '🌌'
    message = `飞升成功，最高额度爆奖 ${prize} 灵石`
  } else if (prize >= 555) {
    icon = '🗡️'
    message = `仙剑认主，空前巨奖 ${prize} 灵石`
  } else if (prize >= 333) {
    icon = '🐉'
    message = `真龙化形赐福，稀有大奖 ${prize} 灵石`
  } else if (prize >= 100) {
    icon = '💫'
    message = `得到上古青莲 ${prize} 灵石`
  } else if (prize > 0) {
    icon = '🎉'
    message = `获得造化！+${prize} 灵石`
  } else if (prize === -648) {
    icon = '👺'
    message = `元神启动，失去 ${prize} 灵石`
  } else if (prize === -77) {
    icon = '⚡'
    message = `天雷劈身！失去 ${prize} 灵石`
  } else if (prize === -50) {
    icon = '🍂'
    message = `灵力枯竭！失去${prize} 灵石`
  } else {
    icon = '😅'
    message = `修为受损，失去${prize} 灵石`
  }

  ElMessage({
    message: `${icon} ${message}`,
    type: prize > 0 ? 'success' : 'warning',
    duration: 1500,
    showClose: false,
    customClass: 'lottery-notification',
    offset: 200
  })
}

// 显示购买弹窗
const showPurchaseDialog = () => {
  const maxCanBuy = lotteryData.value.extra_purchase_limit - lotteryData.value.extra_purchased
  if (maxCanBuy <= 0) {
    ElMessage.warning('今日购买机会已达上限')
    return
  }

  purchaseQuantity.value = 1
  showPurchaseModal.value = true
}

// 显示历史记录弹窗
const showHistoryDialog = () => {
  showHistoryModal.value = true
}

// 暴露给父组件的方法
const openHistoryDialog = () => {
  showHistoryModal.value = true
}

defineExpose({
  openHistoryDialog
})

// 确认购买
const confirmPurchase = async () => {
  purchasing.value = true

  try {
    const response = await purchaseExtraAttempts(purchaseQuantity.value)

    if (response.success) {
      ElMessage.success(`成功购买 ${purchaseQuantity.value} 次转生机会`)
      await dashboardStore.loadDashboard()
      showPurchaseModal.value = false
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
const formatTime = timeStr => {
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
  width: 100%;
  max-width: 100vw;
  margin: 0;
  padding: 0.5rem 0;
  min-height: 100vh; /* 保证容器高度稳定，避免细微抖动 */
  overflow-x: hidden;
  overflow-y: auto; /* 内部滚动容器 */
  scrollbar-gutter: stable both-edges; /* 为滚动条预留稳定空白，避免频繁出现/消失 */
  overscroll-behavior: contain; /* 阻止父级滚动链引起的回弹 */
  color: rgba(240, 240, 248, 0.85);
  position: relative;
}

/* 标题区 */
/* 统计栏 */
.stats-bar {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.75rem;
  margin-bottom: 1rem;
  margin-top: -10px;
  padding: 1rem 1rem;
  background: linear-gradient(135deg, rgba(45, 26, 77, 0.85), rgba(26, 15, 46, 0.85));
  border-radius: 12px;
  box-shadow: 0 2px 12px rgba(0, 0, 0, 0.2);
  border: 1.5px solid rgba(255, 215, 0, 0.25);
  backdrop-filter: blur(10px);
  max-width: 900px;
  margin-left: auto;
  margin-right: auto;
}

@media (min-width: 768px) {
  .stats-bar {
    padding: 1.2rem 1.5rem;
    gap: 1rem;
    margin-bottom: 1.5rem;
  }
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

@media (min-width: 768px) {
  .stat-item {
    gap: 0.75rem;
  }
}

.stat-icon {
  font-size: 1rem;
  line-height: 1;
}

@media (min-width: 768px) {
  .stat-icon {
    font-size: 1.2rem;
  }
}

.stat-text {
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.75);
  font-weight: 500;
}

.stat-text.free {
  color: #4ade80;
  font-weight: 700;
}

@media (min-width: 768px) {
  .stat-text {
    font-size: 0.9rem;
  }
}

.stat-text strong {
  font-size: 0.95rem;
  font-weight: 800;
  color: #ffd700;
  margin: 0 0.2rem;
}

@media (min-width: 768px) {
  .stat-text strong {
    font-size: 1.1rem;
  }
}

.stat-divider {
  width: 1px;
  height: 16px;
  background: linear-gradient(180deg, transparent 0%, rgba(255, 215, 0, 0.3) 50%, transparent 100%);
}

@media (min-width: 768px) {
  .stat-divider {
    height: 18px;
  }
}

.guide-trigger {
  display: flex;
  justify-content: center;
  margin-bottom: 1rem;
}

.guide-trigger :deep(.el-button) {
  font-weight: 700;
  color: #ffd700;
  font-size: 1.1rem;
}

/* 奖池说明弹窗样式 */
:deep(.prize-guide-dialog) {
  .el-dialog {
    background: linear-gradient(135deg, #1a1f2e 0%, #0f1419 50%, #1a1f2e 100%);
    border: 1.5px solid rgba(212, 175, 55, 0.6);
    border-radius: 16px;
    box-shadow: 0 0 30px rgba(212, 175, 55, 0.3), 0 20px 60px rgba(0, 0, 0, 0.7);
  }

  .el-dialog__header {
    background: transparent;
    border-bottom: 1px solid rgba(212, 175, 55, 0.2);
    padding: 1.5rem 1.5rem 1rem;
  }

  .el-dialog__title {
    color: #ffd700;
    font-weight: 700;
    font-size: 1.2rem;
    text-shadow: 0 2px 8px rgba(212, 175, 55, 0.5);
  }

  .el-dialog__headerbtn {
    .el-dialog__close {
      color: rgba(255, 215, 0, 0.7);
      font-size: 1.2rem;

      &:hover {
        color: #ffd700;
      }
    }
  }

  .el-dialog__body {
    padding: 1rem;
    background: transparent;
  }

  .el-dialog__footer {
    background: transparent;
    border-top: none;
    padding: 1rem 1.5rem 1.5rem;
    display: flex;
    justify-content: center;
    gap: 1rem;
  }

  .el-button--large {
    min-width: 140px;
    padding: 0.75rem 2rem;
    font-size: 1rem;
    font-weight: 700;
    border-radius: 12px;
    background: linear-gradient(135deg, rgba(212, 175, 55, 0.25), rgba(122, 93, 36, 0.3));
    border: 1.5px solid rgba(212, 175, 55, 0.6);
    color: #ffd700;
    transition: all 0.3s ease;

    &:hover {
      background: linear-gradient(135deg, rgba(212, 175, 55, 0.35), rgba(122, 93, 36, 0.4));
      border-color: rgba(212, 175, 55, 0.8);
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(212, 175, 55, 0.4);
    }

    &:active {
      transform: translateY(0);
    }
  }
}

.prize-guide {
  max-width: 100%;
  margin: 0 auto;
  padding: 0;
  background: linear-gradient(135deg, #2d1b0e 0%, #1a0f08 50%, #2d1b0e 100%);
  border-radius: 16px;
  box-shadow: 0 0 40px rgba(212, 175, 55, 0.3), inset 0 0 60px rgba(212, 175, 55, 0.1);
}

.guide-tip {
  font-size: 0.9rem;
  color: #ffd700;
  margin-bottom: 1.5rem;
  text-align: center;
  padding: 0.75rem 1rem;
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.2), rgba(255, 215, 0, 0.15));
  border-radius: 8px;
  border: 1px solid rgba(255, 215, 0, 0.4);
  box-shadow: 0 2px 10px rgba(212, 175, 55, 0.2);
}

.prize-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 1rem;
  padding: 1rem;
}

.prize-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 1.2rem 0.8rem;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(45, 27, 14, 0.6), rgba(26, 15, 8, 0.8));
  border: 2px solid rgba(212, 175, 55, 0.3);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 215, 0, 0.2);
  transition: all 0.3s ease;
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
  background: radial-gradient(circle, rgba(212, 175, 55, 0.1) 0%, transparent 70%);
  pointer-events: none;
}

.prize-card:hover {
  transform: translateY(-3px);
  box-shadow: 0 8px 20px rgba(212, 175, 55, 0.4), 0 0 30px rgba(255, 215, 0, 0.3),
    inset 0 1px 0 rgba(255, 215, 0, 0.3);
  border-color: rgba(212, 175, 55, 0.6);
}

.prize-card.penalty {
  border-color: rgba(248, 113, 113, 0.5);
  background: linear-gradient(135deg, rgba(127, 29, 29, 0.5), rgba(69, 10, 10, 0.7));
}

.prize-card.penalty:hover {
  border-color: rgba(248, 113, 113, 0.8);
  box-shadow: 0 8px 20px rgba(248, 113, 113, 0.4), 0 0 30px rgba(248, 113, 113, 0.3);
}

.prize-card.jackpot {
  border-color: rgba(255, 215, 0, 0.6);
  background: linear-gradient(135deg, rgba(146, 64, 14, 0.6), rgba(92, 40, 9, 0.8));
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4), 0 0 20px rgba(255, 215, 0, 0.3),
    inset 0 1px 0 rgba(255, 215, 0, 0.3);
}

.prize-card.jackpot:hover {
  border-color: rgba(255, 215, 0, 0.9);
  box-shadow: 0 8px 20px rgba(255, 215, 0, 0.5), 0 0 40px rgba(255, 215, 0, 0.4);
}

.prize-card.reward {
  border-color: rgba(34, 197, 94, 0.4);
  background: linear-gradient(135deg, rgba(22, 101, 52, 0.5), rgba(14, 63, 33, 0.7));
}

.prize-card.reward:hover {
  border-color: rgba(34, 197, 94, 0.7);
  box-shadow: 0 8px 20px rgba(34, 197, 94, 0.4), 0 0 30px rgba(34, 197, 94, 0.3);
}

.prize-icon {
  font-size: 2.5rem;
  line-height: 1;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.5));
}

.prize-info {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  text-align: center;
  position: relative;
  z-index: 1;
}

.prize-name {
  font-size: 0.85rem;
  font-weight: 600;
  color: #ffd700;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
}

.prize-value {
  font-size: 1.2rem;
  font-weight: 800;
  color: #ffd700;
  text-shadow: 0 0 10px rgba(255, 215, 0, 0.5), 0 2px 4px rgba(0, 0, 0, 0.5);
}

.prize-card.penalty .prize-value {
  color: #ff6b6b;
  text-shadow: 0 0 10px rgba(255, 107, 107, 0.5), 0 2px 4px rgba(0, 0, 0, 0.5);
}

.prize-card.jackpot .prize-value {
  color: #ffd700;
  text-shadow: 0 0 15px rgba(255, 215, 0, 0.8), 0 2px 4px rgba(0, 0, 0, 0.5);
}

.prize-card.reward .prize-value {
  color: #4ade80;
  text-shadow: 0 0 10px rgba(74, 222, 128, 0.5), 0 2px 4px rgba(0, 0, 0, 0.5);
}

.prize-probability {
  font-size: 0.75rem;
  color: rgba(255, 215, 0, 0.8);
  padding: 0.2rem 0.6rem;
  background: linear-gradient(135deg, rgba(0, 0, 0, 0.5), rgba(0, 0, 0, 0.7));
  border-radius: 10px;
  border: 1px solid rgba(212, 175, 55, 0.3);
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.5);
  font-weight: 600;
}

.prize-desc {
  font-size: 0.8rem;
  color: rgba(255, 255, 255, 0.6);
  margin: 0;
}

/* 轮回盘 */
.slot-machine {
  max-width: 100%;
  margin: 0 auto 0.5rem;
  padding: 0 0.5rem;
}

@media (min-width: 768px) {
  .slot-machine {
    padding: 0;
    margin: 0 auto 1rem;
  }
}

/* 轮回盘样式已从 SlotMachine.css 导入 */

/* 操作按钮 */
.action-bar {
  display: flex;
  gap: 2rem;
  justify-content: center;
  align-items: flex-start;
  margin-top: -0.5rem;
  margin-bottom: 0.5rem;
  padding: 0 0.5rem;
  flex-wrap: wrap;
}

@media (min-width: 768px) {
  .action-bar {
    gap: 3rem;
    margin-bottom: 1rem;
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
  min-width: 140px;
}

@media (min-width: 768px) {
  .draw-button,
  .purchase-button {
    padding: 1rem 2rem;
    font-size: 1.1rem;
    flex: initial;
    min-width: auto;
  }
}

/* 开始按钮设计 */
.start-button-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1rem;
}

.start-button {
  position: relative;
  width: 120px;
  height: 120px;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.3s ease;
}

.start-button:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}

.start-button:disabled .button-glow,
.start-button:disabled .button-glow-2 {
  animation: none;
}

.start-button:not(:disabled):hover {
  transform: scale(1.1);
}

.start-button:not(:disabled):active,
.start-button.active {
  transform: scale(0.95);
}

/* 外层发光效果 */
.button-glow {
  position: absolute;
  width: 140px;
  height: 140px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 215, 0, 0.4) 0%, transparent 70%);
  animation: glowPulse 2s ease-in-out infinite;
  pointer-events: none;
}

.button-glow-2 {
  position: absolute;
  width: 160px;
  height: 160px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 107, 0, 0.3) 0%, transparent 70%);
  animation: glowPulse 2s ease-in-out infinite 1s;
  pointer-events: none;
}

@keyframes glowPulse {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.6;
  }
  50% {
    transform: scale(1.2);
    opacity: 0.3;
  }
}

/* 按钮球体 */
.button-ball {
  position: relative;
  width: 100px;
  height: 100px;
  border-radius: 50%;
  background: linear-gradient(135deg, #ff6b00 0%, #ffd700 50%, #ff6b00 100%);
  box-shadow: 0 10px 40px rgba(255, 107, 0, 0.6), 0 0 60px rgba(255, 215, 0, 0.5),
    inset 0 -10px 20px rgba(0, 0, 0, 0.4), inset 0 10px 20px rgba(255, 255, 255, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  z-index: 2;
}

.button-ball-inner {
  position: relative;
  z-index: 3;
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.4), transparent 60%);
}

.button-icon {
  font-size: 1.3rem;
  font-weight: 900;
  color: #fff;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);
  letter-spacing: 2px;
}

.button-icon.spinning {
  font-size: 2.5rem;
  animation: iconSpin 1s linear infinite;
}

@keyframes iconSpin {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

.button-shine {
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: linear-gradient(
    45deg,
    transparent 30%,
    rgba(255, 255, 255, 0.6) 50%,
    transparent 70%
  );
  animation: buttonShineAnim 3s linear infinite;
  z-index: 1;
}

@keyframes buttonShineAnim {
  0% {
    transform: translateX(-100%) translateY(-100%) rotate(45deg);
  }
  100% {
    transform: translateX(100%) translateY(100%) rotate(45deg);
  }
}

/* 按钮外环 */
.button-ring {
  position: absolute;
  width: 110px;
  height: 110px;
  border-radius: 50%;
  border: 3px solid rgba(255, 215, 0, 0.5);
  animation: ringPulse 2s ease-in-out infinite;
  pointer-events: none;
}

@keyframes ringPulse {
  0%,
  100% {
    transform: scale(1);
    opacity: 0.8;
    border-color: rgba(255, 215, 0, 0.5);
  }
  50% {
    transform: scale(1.05);
    opacity: 1;
    border-color: rgba(255, 215, 0, 0.8);
  }
}

/* 按钮标签 */
.button-label {
  text-align: center;
  font-size: 1.1rem;
  font-weight: 700;
  color: #fff;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
}

.button-label-spinning {
  color: #ffd700;
  animation: labelPulse 0.8s ease-in-out infinite;
}

@keyframes labelPulse {
  0%,
  100% {
    opacity: 1;
    transform: scale(1);
  }
  50% {
    opacity: 0.7;
    transform: scale(1.05);
  }
}

.button-cost {
  font-size: 0.9rem;
  color: rgba(255, 215, 0, 0.8);
  margin-top: 0.25rem;
  font-weight: 600;
}

/* 移动端适配 */
@media (max-width: 768px) {
  .start-button {
    width: 100px;
    height: 100px;
  }

  .button-glow {
    width: 120px;
    height: 120px;
  }

  .button-glow-2 {
    width: 140px;
    height: 140px;
  }

  .button-ball {
    width: 80px;
    height: 80px;
  }

  .button-icon {
    font-size: 1.1rem;
  }

  .button-icon.spinning {
    font-size: 2rem;
  }

  .button-ring {
    width: 90px;
    height: 90px;
  }

  .button-label {
    font-size: 0.95rem;
  }

  .button-cost {
    font-size: 0.8rem;
  }
}

/* 购买按钮 */
.purchase-button {
  padding: 0.9rem 1.5rem;
  font-size: 1rem;
  font-weight: 700;
  border-radius: 12px;
  transition: all 0.3s;
  min-width: 140px;
}

@media (min-width: 768px) {
  .purchase-button {
    padding: 1rem 2rem;
    font-size: 1.1rem;
  }
}

.purchase-button:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(230, 162, 60, 0.3);
}

/* 购买弹窗 */
:deep(.purchase-dialog) {
  max-width: 450px;
}

:deep(.purchase-dialog .el-dialog) {
  background: rgba(15, 18, 30, 0.95);
  border: 1px solid rgba(212, 175, 55, 0.3);
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(16px);
  border-radius: 16px;
}

:deep(.purchase-dialog .el-dialog__header) {
  padding: 1.2rem 1.5rem;
  border-bottom: 1px solid rgba(212, 175, 55, 0.2);
  background: transparent;
}

:deep(.purchase-dialog .el-dialog__title) {
  color: #ffeaa0;
  font-weight: 600;
  font-size: 1.1rem;
}

:deep(.purchase-dialog .el-dialog__body) {
  padding: 1.5rem;
  color: rgba(240, 240, 248, 0.85);
  background: transparent;
}

:deep(.purchase-dialog .el-dialog__close) {
  color: rgba(240, 240, 248, 0.6);
}

:deep(.purchase-dialog .el-dialog__close:hover) {
  color: #ffeaa0;
}

:deep(.purchase-dialog .el-dialog__footer) {
  padding: 1rem 1.5rem;
  border-top: 1px solid rgba(212, 175, 55, 0.2);
  text-align: center;
}

@media (max-width: 768px) {
  :deep(.purchase-dialog) {
    width: 95% !important;
    margin: 0 auto;
  }

  :deep(.purchase-dialog .el-dialog__header) {
    padding: 1rem;
  }

  :deep(.purchase-dialog .el-dialog__body) {
    padding: 0.75rem;
  }
}

.purchase-content {
  padding: 0.5rem 0;
}

.purchase-stats {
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

.quantity-selector {
  margin-bottom: 1.5rem;
}

.selector-label {
  color: #ffeaa0;
  font-weight: 600;
  margin-bottom: 1rem;
  font-size: 0.95rem;
}

.quantity-options {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 0.8rem;
}

.quantity-options :deep(.el-radio) {
  margin: 0;
  padding: 1rem 0.8rem;
  background: rgba(20, 24, 34, 0.5);
  border: 1.5px solid rgba(212, 175, 55, 0.25);
  border-radius: 10px;
  transition: all 0.3s ease;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.quantity-options :deep(.el-radio:hover:not(.is-disabled)) {
  border-color: rgba(212, 175, 55, 0.5);
  background: rgba(20, 24, 34, 0.7);
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(212, 175, 55, 0.15);
}

.quantity-options :deep(.el-radio.is-checked) {
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.25), rgba(122, 93, 36, 0.25));
  border-color: rgba(212, 175, 55, 0.7);
  box-shadow: 0 0 20px rgba(212, 175, 55, 0.2);
}

.quantity-options :deep(.el-radio.is-disabled) {
  opacity: 0.4;
  cursor: not-allowed;
}

.quantity-options :deep(.el-radio__input) {
  display: none;
}

.quantity-options :deep(.el-radio__label) {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.3rem;
  padding-left: 0;
  width: 100%;
}

.radio-text {
  font-size: 1.1rem;
  font-weight: 700;
  color: #ffeaa0;
  letter-spacing: 0.5px;
}

.radio-price {
  font-size: 0.85rem;
  color: rgba(240, 240, 248, 0.6);
  font-weight: 500;
}

.purchase-summary {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.8rem;
  padding: 1.2rem;
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.15), rgba(122, 93, 36, 0.15));
  border-radius: 10px;
  border: 1px solid rgba(212, 175, 55, 0.3);
}

.summary-label {
  font-size: 1.1rem;
  color: rgba(240, 240, 248, 0.85);
  font-weight: 600;
}

.total-cost {
  font-size: 1.8rem;
  font-weight: 800;
  color: #ffd700;
  text-shadow: 0 2px 8px rgba(255, 215, 0, 0.3);
  letter-spacing: 1px;
}

.confirm-btn {
  min-width: 180px;
}

@media (max-width: 768px) {
  .purchase-stats {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }

  .stat-box {
    padding: 1rem;
  }

  .quantity-options {
    grid-template-columns: repeat(2, 1fr);
  }

  .purchase-summary {
    flex-direction: column;
    gap: 0.5rem;
  }

  .total-cost {
    font-size: 1.5rem;
  }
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

@media (max-width: 768px) {
  .history-item {
    padding: 0.6rem 0.75rem;
    border-radius: 8px;
  }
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
  flex-wrap: wrap;
}

@media (max-width: 768px) {
  .history-date {
    gap: 0.4rem;
    margin-bottom: 0.4rem;
  }
}

.date-badge {
  background: linear-gradient(135deg, #d4af37 0%, #7a5d24 100%);
  color: white;
  padding: 0.25rem 0.75rem;
  border-radius: 20px;
  font-size: 0.85rem;
  font-weight: 600;
  white-space: nowrap;
}

@media (max-width: 768px) {
  .date-badge {
    font-size: 0.7rem;
    padding: 0.15rem 0.5rem;
  }
}

.time-text {
  color: #999;
  font-size: 0.9rem;
}

@media (max-width: 768px) {
  .time-text {
    font-size: 0.75rem;
  }
}

.history-prize {
  display: flex;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
  flex-wrap: wrap;
}

@media (max-width: 768px) {
  .history-prize {
    gap: 0.4rem;
    margin-bottom: 0.4rem;
  }
}

.prize-tag {
  padding: 0.35rem 0.75rem;
  border-radius: 6px;
  font-size: 0.9rem;
  font-weight: 700;
}

@media (max-width: 768px) {
  .prize-tag {
    padding: 0.2rem 0.4rem;
    font-size: 0.75rem;
    border-radius: 4px;
  }
}

.prize-tag.win {
  background: #d4edda;
  color: #155724;
}

.prize-tag.loss {
  background: #fee2e2;
  color: #b91c1c;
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
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
}

@media (max-width: 768px) {
  .history-code {
    font-size: 0.75rem;
  }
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
  word-break: break-all;
}

@media (max-width: 768px) {
  .code-value {
    font-size: 0.7rem;
    padding: 0.1rem 0.4rem;
  }
}

.empty-history {
  padding: 2rem;
  text-align: center;
}

@media (max-width: 768px) {
  .empty-history {
    padding: 1rem;
  }

  .empty-history :deep(.el-empty__description) {
    font-size: 0.85rem;
  }

  .empty-history :deep(.el-empty__image) {
    width: 80px;
  }
}

.lottery-history {
  margin-top: 2rem;
}

@media (min-width: 768px) {
  .lottery-history {
    margin-top: 3rem;
  }
}

/* 历史记录弹窗样式 */
:deep(.history-dialog) {
  max-width: 600px;
}

.history-divider {
  margin: 1rem 0;
}

@media (max-width: 768px) {
  .history-divider {
    margin: 0.75rem 0;
  }
}

@media (max-width: 768px) {
  :deep(.history-dialog) {
    width: 95% !important;
    margin: 10vh auto !important;
    max-height: 80vh;
  }

  :deep(.history-dialog .el-dialog__header) {
    padding: 0.75rem 1rem;
    font-size: 1rem;
  }

  :deep(.history-dialog .el-dialog__body) {
    padding: 0.5rem;
    max-height: calc(80vh - 60px);
    overflow-y: auto;
  }

  :deep(.history-dialog .el-dialog__title) {
    font-size: 1rem;
  }
}

.history-dialog-content {
  max-height: 70vh;
  overflow-y: auto;
}

@media (max-width: 768px) {
  .history-dialog-content {
    max-height: 100%;
    overflow-y: visible;
  }
}

.history-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 1rem;
  margin-bottom: 0;
}

@media (max-width: 768px) {
  .history-stats {
    grid-template-columns: 1fr;
    gap: 0.75rem;
  }
}

.stat-box {
  display: flex;
  align-items: center;
  gap: 1rem;
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.08), rgba(122, 93, 36, 0.08));
  padding: 1rem;
  border-radius: 12px;
  border: 1px solid rgba(212, 175, 55, 0.22);
  transition: all 0.3s;
}

.stat-box.penalty {
  border-color: rgba(248, 113, 113, 0.35);
  background: linear-gradient(135deg, rgba(127, 29, 29, 0.2), rgba(69, 10, 10, 0.25));
}

@media (max-width: 768px) {
  .stat-box {
    padding: 0.6rem;
    gap: 0.6rem;
    border-radius: 8px;
  }
}

.stat-box:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(212, 175, 55, 0.25);
}

.stat-icon {
  font-size: 2rem;
  line-height: 1;
}

@media (max-width: 768px) {
  .stat-icon {
    font-size: 1.3rem;
  }
}

.stat-info {
  flex: 1;
}

.stat-info .stat-value {
  font-size: 1.5rem;
  font-weight: 800;
  background: linear-gradient(135deg, #d4af37 0%, #7a5d24 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin-bottom: 0.25rem;
}

@media (max-width: 768px) {
  .stat-info .stat-value {
    font-size: 1rem;
  }
}

.stat-info .stat-value.profit {
  background: linear-gradient(135deg, #10b981 0%, #059669 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.stat-info .stat-value.penalty {
  background: linear-gradient(135deg, #fb7185 0%, #b91c1c 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.stat-info .stat-value.loss {
  background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.stat-info .stat-label {
  font-size: 0.85rem;
  color: #666;
}

@media (max-width: 768px) {
  .stat-info .stat-label {
    font-size: 0.7rem;
  }
}
</style>
