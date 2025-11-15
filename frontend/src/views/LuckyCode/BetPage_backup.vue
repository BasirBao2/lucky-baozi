<template>
  <div class="lucky-code-bet-page">
    <div class="main-content">
      <header class="page-header">
        <div class="header-intro">
          <div class="intro-badge">幸运密码 · 实时投注</div>
          <h1 class="intro-title">投注运营中枢</h1>
          <p class="intro-desc">
            统一在单一页面完成投注策略配置、风险确认与结果追踪，确保团队成员在企业级流程下快速协作，沉淀数据资产。
          </p>
          <div class="header-actions">
            <el-button type="primary" size="large" @click="scrollToSection('.mode-card')">
              开始选号
            </el-button>
            <el-button size="large" plain @click="navigateTo('results')"> 开奖详情 </el-button>
            <el-button size="large" text @click="navigateTo('shop')"> 道具商城 </el-button>
          </div>
        </div>
        <div class="header-metrics">
          <div class="metric-card">
            <span class="metric-label">账户余额</span>
            <span class="metric-value">{{ formattedBalance }}</span>
            <span class="metric-footnote">实时同步 · USD</span>
          </div>
          <div class="metric-card">
            <span class="metric-label">当前期号</span>
            <span class="metric-value">{{ currentPeriod || '--' }}</span>
            <span class="metric-footnote">开奖倒计时 {{ countdown }}</span>
          </div>
          <div class="metric-card">
            <span class="metric-label">投注模式</span>
            <span class="metric-value">{{ selectedModeName }}</span>
            <span class="metric-footnote"
              >长度 {{ codeLength }} 位 · 单注 {{ formattedBetAmount }}</span
            >
          </div>
          <div class="metric-card">
            <span class="metric-label">预计支出</span>
            <span class="metric-value">{{ formattedTotalCost }}</span>
            <span class="metric-footnote">含折扣及道具 · 实时估算</span>
          </div>
        </div>
      </header>

      <!-- 模式选择 -->
      <el-card class="section-card mode-card" shadow="never">
        <h3>选择模式</h3>
        <div v-if="modeAccessHint" class="mode-access-warning">
          <el-icon class="warning-icon">
            <WarningFilled />
          </el-icon>
          <span class="warning-text">{{ modeAccessHint }}</span>
        </div>
        <el-radio-group v-model="selectedMode" size="large" @change="handleModeChange">
          <el-radio-button
            v-for="mode in modes"
            :key="mode.mode"
            :label="mode.mode"
            :disabled="!mode.is_active || !canAccessMode(mode)"
          >
            <div class="mode-option" :class="{ locked: !canAccessMode(mode) }">
              <div class="mode-name">{{ mode.name }}</div>
              <div class="mode-details">
                <el-tag size="small" type="info">{{ mode.code_length }} 位</el-tag>
                <el-tag size="small" type="success">{{ mode.bet_amount }} 灵石</el-tag>
                <el-tag size="small" type="warning" v-if="rankPrivileges.fee_discount > 0">
                  折后 {{ discountedBetAmount }} 灵石
                </el-tag>
                <el-tag v-if="!canAccessMode(mode)" size="small" type="danger"> 段位未解锁 </el-tag>
              </div>
              <div class="mode-desc">{{ getModeDescription(mode.mode) }}</div>
              <div v-if="!canAccessMode(mode)" class="mode-lock-banner">
                <el-icon class="lock-icon">
                  <Lock />
                </el-icon>
                <span>未达到段位要求，需要{{ getRankName(mode.min_rank) }}段位</span>
              </div>
            </div>
          </el-radio-button>
        </el-radio-group>
      </el-card>

      <!-- 密码选择器 -->
      <el-card class="section-card code-selector-card" shadow="never">
        <div class="card-header">
          <div class="header-left">
            <h3>选择密码</h3>
            <div class="symbol-stats">
              <el-tag
                size="small"
                :type="symbolCounts.number >= symbolLimits.number ? 'success' : 'info'"
              >
                数字: {{ symbolCounts.number }}/{{ symbolLimits.number }}
              </el-tag>
              <el-tag
                size="small"
                :type="symbolCounts.letter >= symbolLimits.letter ? 'success' : 'info'"
              >
                字母: {{ symbolCounts.letter }}/{{ symbolLimits.letter }}
              </el-tag>
              <el-tag
                size="small"
                :type="symbolCounts.special >= symbolLimits.special ? 'success' : 'info'"
              >
                符号: {{ symbolCounts.special }}/{{ symbolLimits.special }}
              </el-tag>
            </div>
          </div>
          <div class="actions">
            <el-button @click="randomCode">随机生成</el-button>
            <el-button @click="clearCode">清空</el-button>
          </div>
        </div>

        <div class="code-positions">
          <div v-for="(pos, index) in codeLength" :key="index" class="code-position">
            <div class="position-label">
              位置 {{ index + 1 }}
              <el-tag size="small" type="warning" style="margin-left: 5px">
                {{ positionMultipliers[index] }}×
              </el-tag>
            </div>
            <el-select
              v-model="selectedCode[index]"
              placeholder="选择"
              size="large"
              @change="handleCodeChange(index)"
              filterable
            >
              <el-option
                v-for="symbol in filteredSymbols"
                :key="symbol.symbol || symbol"
                :label="getSymbolLabel(symbol)"
                :value="getSymbolValue(symbol)"
              >
                <div class="symbol-option">
                  <span class="symbol-icon">{{ getSymbolLabel(symbol) }}</span>
                  <span class="symbol-name">{{ getSymbolName(symbol) }}</span>
                  <el-tag :type="getRarityType(getSymbolRarity(symbol))" size="small">
                    {{ getSymbolRarity(symbol) }}
                  </el-tag>
                </div>
              </el-option>
            </el-select>
          </div>
        </div>

        <!-- 当前选择的密码预览 -->
        <div class="code-preview">
          <div class="preview-label">当前密码：</div>
          <div class="preview-code">
            <span
              v-for="(code, index) in selectedCode"
              :key="index"
              :class="['code-item', code ? '' : 'empty']"
            >
              {{ code ? getSymbolEmoji(code) : '?' }}
            </span>
          </div>
        </div>
      </el-card>

      <!-- 道具选择 -->
      <el-card class="section-card items-card" shadow="never">
        <h3>使用道具</h3>
        <div class="items-grid">
          <!-- 免费券（根据模式显示对应的免费券） -->
          <div
            :class="[
              'item-option',
              { disabled: availableFreeTickets === 0, checked: useItems.free_ticket }
            ]"
            @click="toggleItem('free_ticket')"
          >
            <el-checkbox
              v-model="useItems.free_ticket"
              :disabled="availableFreeTickets === 0"
              @click.stop
            />
            <div class="item-info">
              <div class="item-content">
                <span class="item-icon item-icon--ticket">
                  <el-icon>
                    <Tickets />
                  </el-icon>
                </span>
                <span class="item-name">免费券</span>
                <span class="item-count">{{ availableFreeTickets }}</span>
              </div>
              <div class="item-desc">本次免费投注</div>
            </div>
          </div>

          <!-- 福禄符 -->
          <div
            :class="[
              'item-option',
              { disabled: inventory.lucky_charm === 0, checked: useItems.lucky_charm }
            ]"
            @click="toggleItem('lucky_charm')"
          >
            <el-checkbox
              v-model="useItems.lucky_charm"
              :disabled="inventory.lucky_charm === 0"
              @click.stop
            />
            <div class="item-info">
              <div class="item-content">
                <span class="item-icon item-icon--charm">
                  <el-icon>
                    <MagicStick />
                  </el-icon>
                </span>
                <span class="item-name">福禄符</span>
                <span class="item-count">{{ inventory.lucky_charm }}</span>
              </div>
              <div class="item-desc">中奖率+20%</div>
            </div>
          </div>

          <!-- 加倍卡 -->
          <div
            :class="[
              'item-option',
              { disabled: inventory.doubler === 0, checked: useItems.doubler }
            ]"
            @click="toggleItem('doubler')"
          >
            <el-checkbox
              v-model="useItems.doubler"
              :disabled="inventory.doubler === 0"
              @click.stop
            />
            <div class="item-info">
              <div class="item-content">
                <span class="item-icon item-icon--doubler">
                  <el-icon>
                    <Coin />
                  </el-icon>
                </span>
                <span class="item-name">加倍卡</span>
                <span class="item-count">{{ inventory.doubler }}</span>
              </div>
              <div class="item-desc">奖金×2</div>
            </div>
          </div>

          <!-- 复活券 -->
          <div
            :class="[
              'item-option',
              { disabled: inventory.revive_ticket === 0, checked: useItems.revive_ticket }
            ]"
            @click="toggleItem('revive_ticket')"
          >
            <el-checkbox
              v-model="useItems.revive_ticket"
              :disabled="inventory.revive_ticket === 0"
              @click.stop
            />
            <div class="item-info">
              <div class="item-content">
                <span class="item-icon item-icon--revive">
                  <el-icon>
                    <RefreshRight />
                  </el-icon>
                </span>
                <span class="item-name">复活券</span>
                <span class="item-count">{{ inventory.revive_ticket }}</span>
              </div>
              <div class="item-desc">未中奖返50%</div>
            </div>
          </div>
        </div>
      </el-card>

      <!-- 投注数量选择 -->
      <el-card class="section-card bet-count-card" shadow="never">
        <h3>投注数量</h3>
        <div class="bet-count-selector">
          <div class="slider-container">
            <el-slider v-model="betCount" :min="1" :max="20" :marks="betCountMarks" show-stops />
          </div>
          <div class="bet-count-display">
            <div class="count-number">{{ betCount }}</div>
            <div class="count-label">注</div>
          </div>
        </div>
        <div class="bet-count-tips">
          <p>根据预算稳步拉升注数，系统将协助提示潜在风险。</p>
          <p>多注命中时奖金按注数倍增，请做好资金与收益规划。</p>
        </div>
      </el-card>

      <!-- 投注按钮 -->
      <div class="submit-section">
        <div class="cost-summary">
          <div class="cost-item">
            <span class="label">单注费用：</span>
            <span class="value" v-if="rankPrivileges.fee_discount > 0">
              <span class="original-price">{{ formatCurrency(currentMode.bet_amount) }}</span>
              <span class="discounted-price">{{ formattedBetAmount }}</span>
            </span>
            <span class="value" v-else>{{ formatCurrency(currentMode.bet_amount) }}</span>
          </div>
          <div class="cost-item">
            <span class="label">总费用：</span>
            <span class="value total-cost">{{ formattedTotalCost }}</span>
          </div>
          <div class="cost-item" v-if="useItems.free_ticket">
            <el-tag type="success">使用免费券，本次免费！</el-tag>
          </div>
        </div>
        <el-button
          type="primary"
          size="large"
          @click="submitBet"
          :disabled="!canSubmit"
          :loading="submitting"
        >
          确认投注 ({{ betCount }}注)
        </el-button>
      </div>

      <!-- 最近投注记录 -->
      <el-card class="section-card history-card" shadow="never">
        <h3>我的投注</h3>
        <el-table :data="recentBets" stripe>
          <el-table-column prop="period" label="期号" width="120" />
          <el-table-column prop="mode" label="模式" width="100">
            <template #default="{ row }">
              <el-tag size="small">{{ getModeNameByCode(row.mode) }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column label="密码" width="200">
            <template #default="{ row }">
              <span class="code-display">
                {{
                  Array.isArray(row.code)
                    ? row.code.map(c => getSymbolEmoji(c)).join(' ')
                    : row.code
                }}
              </span>
            </template>
          </el-table-column>
          <el-table-column prop="amount" label="金额" width="80" />
          <el-table-column prop="status" label="状态" width="100">
            <template #default="{ row }">
              <el-tag :type="getStatusType(row.status)" size="small">
                {{ getStatusText(row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="submit_time" label="投注时间" />
        </el-table>
      </el-card>
    </div>
    <!-- 关闭 main-content -->
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  WarningFilled,
  Lock,
  Tickets,
  MagicStick,
  Coin,
  RefreshRight
} from '@element-plus/icons-vue'
import { useRouter, useRoute } from 'vue-router'
import { useUserStore } from '@/stores/user'
import { getDashboardData } from '@/api/leaderboard'
import api from '@/api'
import { getSymbolEmoji, RARITY_TAG_TYPE, getSymbolType, getSymbolFilter } from '@/utils/symbolMap'

const router = useRouter()
const route = useRoute()
const userStore = useUserStore()

// 当前路由
const currentRoute = computed(() => {
  const path = route.path
  if (path.includes('/bet')) return 'bet'
  if (path.includes('/results')) return 'results'
  if (path.includes('/shop')) return 'shop'
  if (path.includes('/my')) return 'my'
  return 'bet'
})

// 导航方法
const navigateTo = page => {
  router.push(`/lucky-code/${page}`)
}

const scrollToSection = selector => {
  const target = document.querySelector(selector)
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
}

// 数据
const balance = computed(() => userStore.balance)
const currentPeriod = ref('')
const countdown = ref('--:--:--')
const modes = ref([])
const selectedMode = ref('easy') // 默认选择简单模式
const userRank = ref('bronze') // 用户段位
const currentMode = computed(() => {
  if (!modes.value || modes.value.length === 0) return { code_length: 5, bet_amount: 10 }
  return modes.value.find(m => m.mode === selectedMode.value) || { code_length: 5, bet_amount: 10 }
})
const codeLength = computed(() => currentMode.value.code_length || 5)
const selectedCode = ref([])
const availableSymbols = ref([])

const currencyFormatter = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
})

const formatCurrency = value => {
  const number = Number(value)
  if (Number.isNaN(number)) {
    return '--'
  }
  return `${currencyFormatter.format(number)} 灵石`
}

const formattedBalance = computed(() => formatCurrency(balance.value))
const selectedModeName = computed(() => {
  const mode = currentMode.value || {}
  return mode.name || mode.mode || '待选择'
})

// 符号类型统计
const symbolCounts = computed(() => {
  const counts = {
    number: 0,
    letter: 0,
    special: 0
  }

  selectedCode.value.forEach(symbol => {
    if (symbol) {
      const type = getSymbolType(symbol)
      if (type) counts[type]++
    }
  })

  return counts
})

// 符号类型限制配置
const symbolLimits = computed(() => {
  const limits = {
    simple: { number: 2, letter: 1, special: 1 },
    standard: { number: 3, letter: 2, special: 1 },
    hell: { number: 4, letter: 2, special: 2 }
  }
  return limits[selectedMode.value] || limits.simple
})

// 过滤后的可用符号（根据已选择的符号类型限制）
const filteredSymbols = computed(() => {
  if (!availableSymbols.value || availableSymbols.value.length === 0) {
    return []
  }

  const filter = getSymbolFilter(selectedMode.value, selectedCode.value)
  return availableSymbols.value.filter(filter)
})
const inventory = ref({
  free_ticket_simple: 0,
  free_ticket_standard: 0,
  free_ticket_hell: 0,
  lucky_charm: 0,
  doubler: 0,
  revive_ticket: 0
})
const useItems = ref({
  free_ticket: false,
  lucky_charm: false,
  doubler: false,
  revive_ticket: false
})
const rankPrivileges = ref({
  fee_discount: 0
})
const recentBets = ref([])
const submitting = ref(false)

// 投注数量
const betCount = ref(1)
const betCountMarks = {
  1: '1',
  5: '5',
  10: '10',
  15: '15',
  20: '20'
}

// 位置倍数
const positionMultipliers = computed(() => {
  const len = codeLength.value || 5
  const multipliers = []
  for (let i = 0; i < len; i++) {
    multipliers.push(i + 1)
  }
  return multipliers
})

// 根据当前模式获取可用的免费券数量
const availableFreeTickets = computed(() => {
  const modeTicketMap = {
    simple: 'free_ticket_simple',
    easy: 'free_ticket_simple',
    standard: 'free_ticket_standard',
    hell: 'free_ticket_hell'
  }
  const ticketType = modeTicketMap[selectedMode.value]
  return ticketType ? inventory.value[ticketType] || 0 : 0
})

// 折扣后的投注金额
const discountedBetAmount = computed(() => {
  if (useItems.value.free_ticket) return 0
  const baseAmount = currentMode.value.bet_amount || 0
  const discount = rankPrivileges.value.fee_discount || 0
  return Math.ceil(baseAmount * (1 - discount))
})

// 总投注费用
const totalBetCost = computed(() => {
  if (useItems.value.free_ticket) return 0
  return discountedBetAmount.value * betCount.value
})

const formattedBetAmount = computed(() => formatCurrency(discountedBetAmount.value))
const formattedTotalCost = computed(() => formatCurrency(totalBetCost.value))

// 是否可以提交
const canSubmit = computed(() => {
  return (
    selectedCode.value.length === codeLength.value &&
    selectedCode.value.every(c => c !== null && c !== undefined)
  )
})

// 初始化
onMounted(async () => {
  // 加载余额（从 dashboard API）
  try {
    const dashboardData = await getDashboardData()
    if (dashboardData && dashboardData.balance !== undefined) {
      userStore.updateBalance(dashboardData.balance)
    }
  } catch (err) {
    console.error('加载余额失败:', err)
  }

  await loadInitialData()
  startCountdown()
})

// 监听模式变化
watch(selectedMode, () => {
  selectedCode.value = []
})

// 加载初始数据
const loadInitialData = async () => {
  try {
    // 并行加载所有数据
    const [modesRes, symbolsRes, periodRes, inventoryRes, privilegesRes, betsRes, rankRes] =
      await Promise.all([
        api.luckyCode.getModes(),
        api.luckyCode.getSymbols(),
        api.luckyCode.getCurrentPeriod(),
        api.luckyCode.getInventory(),
        api.luckyCode.getPrivilegeSummary(),
        api.luckyCode.getBetHistory({ limit: 10 }),
        api.luckyCode.getMyRank()
      ])

    // request.js 的响应拦截器已经返回了 response.data，所以这里直接使用
    modes.value = modesRes || []
    availableSymbols.value = symbolsRes || []
    currentPeriod.value = periodRes?.period || ''

    // 获取用户段位
    if (rankRes && rankRes.rank) {
      userRank.value = rankRes.rank
    }

    // 更新道具库存
    const inventoryData = inventoryRes || []

    // 重置库存
    inventory.value = {
      free_ticket_simple: 0,
      free_ticket_standard: 0,
      free_ticket_hell: 0,
      lucky_charm: 0,
      doubler: 0,
      revive_ticket: 0
    }

    inventoryData.forEach(item => {
      if (item.item_type in inventory.value) {
        inventory.value[item.item_type] = item.quantity
      }
    })

    rankPrivileges.value = privilegesRes?.privileges || {}
    recentBets.value = betsRes || []

    // 余额从 userStore 获取，会自动更新
  } catch (error) {
    ElMessage.error('加载数据失败：' + error.message)
  }
}

// 倒计时
const startCountdown = () => {
  // TODO: 实现倒计时逻辑
  setInterval(() => {
    const now = new Date()
    const nextDraw = new Date()

    // 计算下次开奖时间（12:00 或 21:00）
    if (now.getHours() < 12) {
      nextDraw.setHours(12, 0, 0, 0)
    } else if (now.getHours() < 21) {
      nextDraw.setHours(21, 0, 0, 0)
    } else {
      nextDraw.setDate(nextDraw.getDate() + 1)
      nextDraw.setHours(12, 0, 0, 0)
    }

    const diff = nextDraw - now
    const hours = Math.floor(diff / (1000 * 60 * 60))
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
    const seconds = Math.floor((diff % (1000 * 60)) / 1000)

    countdown.value = `${hours.toString().padStart(2, '0')}:${minutes
      .toString()
      .padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
  }, 1000)
}

// 处理模式切换
const handleModeChange = () => {
  selectedCode.value = []
}

// 随机生成密码（遵守符号类型限制）
const randomCode = () => {
  if (!availableSymbols.value || availableSymbols.value.length === 0) {
    ElMessage.warning('符号数据未加载，请稍后再试')
    return
  }

  const limits = symbolLimits.value
  const pool = {
    number: availableSymbols.value.filter(s => getSymbolType(s.symbol || s) === 'number'),
    letter: availableSymbols.value.filter(s => getSymbolType(s.symbol || s) === 'letter'),
    special: availableSymbols.value.filter(s => getSymbolType(s.symbol || s) === 'special')
  }

  selectedCode.value = []

  // 按照限制生成各类型符号
  for (let i = 0; i < limits.number; i++) {
    if (pool.number.length > 0) {
      const randomIndex = Math.floor(Math.random() * pool.number.length)
      const symbol = pool.number[randomIndex]
      selectedCode.value.push(symbol.symbol || symbol)
    }
  }

  for (let i = 0; i < limits.letter; i++) {
    if (pool.letter.length > 0) {
      const randomIndex = Math.floor(Math.random() * pool.letter.length)
      const symbol = pool.letter[randomIndex]
      selectedCode.value.push(symbol.symbol || symbol)
    }
  }

  for (let i = 0; i < limits.special; i++) {
    if (pool.special.length > 0) {
      const randomIndex = Math.floor(Math.random() * pool.special.length)
      const symbol = pool.special[randomIndex]
      selectedCode.value.push(symbol.symbol || symbol)
    }
  }

  // 打乱顺序
  selectedCode.value.sort(() => Math.random() - 0.5)

  ElMessage.success('已生成随机密码')
}

// 清空密码
const clearCode = () => {
  selectedCode.value = []
}

// 处理密码变化
const handleCodeChange = index => {
  // 可以添加一些逻辑，比如自动选择下一个位置
}

// 段位等级映射
const rankLevels = {
  bronze: 1,
  silver: 2,
  gold: 3,
  platinum: 4,
  diamond: 5
}

// 段位名称映射（修仙境界）
const rankNames = {
  bronze: '炼气期',
  silver: '筑基期',
  gold: '金丹期',
  platinum: '元婴期',
  diamond: '化神期',
  king: '化神期'
}

// 检查是否可以访问模式
const canAccessMode = mode => {
  if (!mode.min_rank) return true // 没有限制
  const userLevel = rankLevels[userRank.value] || 1
  const requiredLevel = rankLevels[mode.min_rank] || 1
  return userLevel >= requiredLevel
}

// 获取段位名称
const getRankName = rank => {
  return rankNames[rank] || rank
}

const userRankName = computed(() => getRankName(userRank.value))

const lockedModes = computed(() => modes.value.filter(mode => !canAccessMode(mode)))

const modeAccessHint = computed(() => {
  if (!lockedModes.value.length) return ''
  const lockedModeNames = lockedModes.value.map(mode => mode.name || mode.mode).join('、')
  const highestRequirement = lockedModes.value
    .map(mode => ({
      level: rankLevels[mode.min_rank] || 1,
      name: getRankName(mode.min_rank)
    }))
    .sort((a, b) => b.level - a.level)[0]
  const requirementText = highestRequirement
    ? `需要达到「${highestRequirement.name}」段位即可解锁`
    : '提升段位后即可解锁'
  return `当前段位「${userRankName.value}」，暂未开放 ${lockedModeNames}，${requirementText}。`
})

// 切换道具
const toggleItem = itemType => {
  // 特殊处理免费券
  if (itemType === 'free_ticket') {
    if (availableFreeTickets.value > 0) {
      useItems.value.free_ticket = !useItems.value.free_ticket
    }
    return
  }

  // 其他道具
  if (inventory.value[itemType] > 0) {
    useItems.value[itemType] = !useItems.value[itemType]
  }
}

// 提交投注
const submitBet = async () => {
  if (!canSubmit.value) {
    ElMessage.warning('请完整选择密码')
    return
  }

  try {
    await ElMessageBox.confirm('确认投注吗？', '确认', {
      confirmButtonText: '确认',
      cancelButtonText: '取消',
      type: 'warning'
    })

    submitting.value = true

    const betData = {
      period: currentPeriod.value,
      mode: selectedMode.value,
      code: selectedCode.value.filter(c => c), // 过滤掉空值
      bet_count: betCount.value, // 投注数量
      use_free_ticket: useItems.value.free_ticket,
      use_lucky_charm: useItems.value.lucky_charm,
      use_doubler: useItems.value.doubler,
      use_revive_ticket: useItems.value.revive_ticket
    }

    console.log('投注数据:', betData)

    const res = await api.luckyCode.submitBet(betData)

    ElMessage.success('投注成功！')

    // 重置状态
    selectedCode.value = []
    useItems.value = {
      free_ticket: false,
      lucky_charm: false,
      doubler: false,
      revive_ticket: false
    }

    // 刷新余额 - 调用 dashboard API 获取最新余额
    try {
      const dashboardData = await getDashboardData()
      if (dashboardData && dashboardData.balance !== undefined) {
        userStore.updateBalance(dashboardData.balance)
      }
    } catch (err) {
      console.error('刷新余额失败:', err)
    }

    await loadInitialData()
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('投注失败：' + (error.response?.data?.detail || error.message))
    }
  } finally {
    submitting.value = false
  }
}

// 符号数据处理函数 - 使用映射表将英文名称转换为 Emoji
const getSymbolValue = symbol => {
  if (typeof symbol === 'string') return symbol
  return symbol?.symbol || ''
}

const getSymbolLabel = symbol => {
  const symbolKey = typeof symbol === 'string' ? symbol : symbol?.symbol
  // 返回 Emoji 用于显示
  return getSymbolEmoji(symbolKey)
}

const getSymbolName = symbol => {
  if (typeof symbol === 'string') return ''
  return symbol?.name || ''
}

const getSymbolRarity = symbol => {
  if (typeof symbol === 'string') return '普通'
  return symbol?.rarity || '普通'
}

// 辅助函数
const getModeDescription = mode => {
  const descriptions = {
    simple: '难度低，奖金适中',
    standard: '难度中等，奖金丰厚',
    hell: '难度高，奖金超高，有机会触发百万大奖！'
  }
  return descriptions[mode] || ''
}

const getModeNameByCode = code => {
  const mode = modes.value.find(m => m.mode === code)
  return mode ? mode.name : code
}

const getRarityType = rarity => {
  const types = {
    普通: 'info',
    稀有: 'success',
    史诗: 'warning',
    传说: 'danger'
  }
  return types[rarity] || 'info'
}

const getStatusType = status => {
  const types = {
    pending: 'warning',
    drawn: 'info',
    won: 'success',
    lost: 'danger'
  }
  return types[status] || 'info'
}

const getStatusText = status => {
  const texts = {
    pending: '待开奖',
    drawn: '已开奖',
    won: '已中奖',
    lost: '未中奖'
  }
  return texts[status] || status
}
</script>

<style scoped lang="scss">
.lucky-code-bet-page {
  --el-color-primary: #2563eb;
  --el-color-primary-dark-2: #1d4ed8;
  --el-color-primary-light-3: #3b82f6;
  --el-color-primary-light-5: #60a5fa;
  --el-border-color: #e2e8f0;
  --el-text-color-primary: #0f172a;
  --el-text-color-regular: #1f2937;
  --el-text-color-secondary: #64748b;
  --el-fill-color-blank: #ffffff;
  --el-bg-color-overlay: #ffffff;
  min-height: 100vh;
  background: linear-gradient(140deg, #f8fafc 0%, #eef2ff 60%, #f8fafc 100%);
  padding: 48px 0 80px;
}

.main-content {
  max-width: 90%;
  margin: 0 auto;
  padding: 0 32px;
  display: flex;
  flex-direction: column;
  gap: 32px;

  @media (max-width: 992px) {
    padding: 0 20px;
  }

  @media (max-width: 600px) {
    gap: 24px;
  }
}

.page-header {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: 32px;
  padding: 36px;
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(148, 163, 184, 0.35);
  position: relative;
  overflow: hidden;
  box-shadow: 0 32px 80px -48px rgba(15, 23, 42, 0.45);

  &::before {
    content: '';
    position: absolute;
    inset: -30% 40% 30% -20%;
    background: radial-gradient(circle, rgba(37, 99, 235, 0.22) 0%, transparent 65%);
    pointer-events: none;
  }

  @media (max-width: 992px) {
    grid-template-columns: 1fr;
    padding: 28px;
  }

  @media (max-width: 600px) {
    padding: 24px;
  }
}

.header-intro {
  display: flex;
  flex-direction: column;
  gap: 18px;
  position: relative;
  z-index: 1;

  .intro-badge {
    align-self: flex-start;
    padding: 6px 14px;
    border-radius: 999px;
    background: rgba(37, 99, 235, 0.12);
    color: #1d4ed8;
    font-weight: 600;
    font-size: 14px;
    letter-spacing: 1px;
  }

  .intro-title {
    margin: 0;
    font-size: 34px;
    line-height: 1.25;
    color: #0f172a;
    font-weight: 700;
  }

  .intro-desc {
    margin: 0;
    max-width: 520px;
    color: #475569;
    line-height: 1.7;
    font-size: 15px;
  }

  .header-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;

    .el-button {
      font-weight: 600;
      min-width: 140px;
    }
  }
}

.header-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  position: relative;
  z-index: 1;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
}

.metric-card {
  display: flex;
  flex-direction: column;
  gap: 6px;
  background: #ffffff;
  border-radius: 20px;
  border: 1px solid #e2e8f0;
  padding: 20px 24px;
  box-shadow: 0 26px 48px -32px rgba(15, 23, 42, 0.32);

  .metric-label {
    font-size: 12px;
    font-weight: 600;
    color: #64748b;
  }

  .metric-value {
    font-size: 28px;
    font-weight: 700;
    color: #0f172a;
    letter-spacing: 0.4px;
  }

  .metric-footnote {
    font-size: 12px;
    color: #94a3b8;
  }
}

.section-card {
  border: 1px solid #e2e8f0;
  border-radius: 22px;
  background: #ffffff;
  box-shadow: 0 26px 48px -36px rgba(15, 23, 42, 0.28);

  :deep(.el-card__body) {
    padding: 28px 32px;
  }

  h3 {
    margin: 0 0 20px 0;
    font-size: 20px;
    font-weight: 700;
    color: #0f172a;
  }

  @media (max-width: 768px) {
    :deep(.el-card__body) {
      padding: 24px 20px;
    }
  }

  @media (max-width: 600px) {
    :deep(.el-card__body) {
      padding: 20px 16px;
    }

    h3 {
      margin-bottom: 16px;
    }
  }
}

.mode-card {
  display: flex;
  flex-direction: column;
  gap: 16px;

  .mode-access-warning {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 12px 16px;
    border-radius: 12px;
    background: rgba(248, 113, 113, 0.12);
    color: #b91c1c;

    .warning-icon {
      color: inherit;
    }

    .warning-text {
      font-size: 14px;
      line-height: 1.6;
    }
  }

  :deep(.el-radio-group) {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 16px;
  }

  :deep(.el-radio-button) {
    width: 100%;
  }

  :deep(.el-radio-button__inner) {
    width: 100%;
    padding: 0;
    border: none;
    background: transparent;
  }

  .mode-option {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 20px;
    border-radius: 18px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    transition: all 0.2s ease;

    .mode-name {
      font-size: 18px;
      font-weight: 600;
      color: #0f172a;
    }

    .mode-details {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;

      :deep(.el-tag) {
        border: none;
        font-weight: 600;
        background: rgba(37, 99, 235, 0.1);
        color: #2563eb;
      }

      :deep(.el-tag.el-tag--success) {
        background: rgba(16, 185, 129, 0.12);
        color: #047857;
      }

      :deep(.el-tag.el-tag--warning) {
        background: rgba(249, 115, 22, 0.12);
        color: #b45309;
      }

      :deep(.el-tag.el-tag--danger) {
        background: rgba(248, 113, 113, 0.12);
        color: #b91c1c;
      }
    }

    .mode-desc {
      font-size: 14px;
      color: #64748b;
      line-height: 1.5;
    }
  }

  .mode-option:hover {
    border-color: rgba(37, 99, 235, 0.35);
    box-shadow: 0 18px 32px -28px rgba(37, 99, 235, 0.45);
    transform: translateY(-2px);
  }

  :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) .mode-option {
    border-color: #2563eb;
    background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
    box-shadow: 0 20px 36px -28px rgba(37, 99, 235, 0.5);
  }

  :deep(.el-radio-button__original-radio:disabled + .el-radio-button__inner) .mode-option {
    opacity: 0.55;
    cursor: not-allowed;
  }

  .mode-option.locked {
    border-style: dashed;
  }

  .mode-lock-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    border-radius: 10px;
    background: rgba(248, 113, 113, 0.12);
    color: #b91c1c;
    font-size: 13px;

    .lock-icon {
      color: inherit;
    }
  }
}

.code-selector-card {
  .card-header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
  }

  .symbol-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;

    :deep(.el-tag) {
      border: none;
      background: #f1f5f9;
      color: #1f2937;
      font-weight: 600;
    }

    :deep(.el-tag.el-tag--success) {
      color: #047857;
    }
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }

  .code-positions {
    margin-top: 24px;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
  }

  .code-position {
    border: 1px solid #e2e8f0;
    border-radius: 16px;
    background: #f8fafc;
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .position-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
    color: #0f172a;
  }

  :deep(.el-select .el-input__wrapper) {
    border-radius: 12px;
    min-height: 44px;
  }

  .code-preview {
    margin-top: 28px;
    padding: 16px 20px;
    border-radius: 16px;
    border: 1px dashed #cbd5f5;
    background: #f1f5f9;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }

  .preview-label {
    font-weight: 600;
    color: #1f2937;
  }

  .preview-code {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .code-item {
    width: 52px;
    height: 52px;
    border-radius: 12px;
    background: #ffffff;
    border: 1px solid #dbeafe;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 20px;
    font-weight: 700;
    color: #1d4ed8;
    box-shadow: 0 18px 32px -28px rgba(37, 99, 235, 0.4);

    &.empty {
      border-style: dashed;
      color: #94a3b8;
      box-shadow: none;
      background: #f8fafc;
    }
  }
}

.items-card {
  .items-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
  }

  .item-option {
    display: flex;
    gap: 12px;
    border-radius: 16px;
    border: 1px solid #e2e8f0;
    background: #f8fafc;
    padding: 18px;
    transition: all 0.2s ease;
    cursor: pointer;

    &:hover:not(.disabled) {
      border-color: #2563eb;
      box-shadow: 0 18px 32px -28px rgba(37, 99, 235, 0.45);
      transform: translateY(-2px);
    }

    &.checked {
      border-color: #2563eb;
      background: linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%);
    }

    &.disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }
  }

  .item-info {
    flex: 1;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .item-content {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
    color: #0f172a;
  }

  .item-desc {
    font-size: 13px;
    color: #64748b;
  }

  :deep(.el-checkbox) {
    margin-top: 2px;
  }
}

.item-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: inline-flex;
  justify-content: center;
  align-items: center;
  background: rgba(37, 99, 235, 0.12);
  color: #2563eb;

  :deep(svg) {
    font-size: 18px;
  }
}

.item-icon--ticket {
  background: rgba(59, 130, 246, 0.12);
  color: #1d4ed8;
}

.item-icon--charm {
  background: rgba(16, 185, 129, 0.12);
  color: #047857;
}

.item-icon--doubler {
  background: rgba(249, 115, 22, 0.12);
  color: #b45309;
}

.item-icon--revive {
  background: rgba(20, 184, 166, 0.12);
  color: #0f766e;
}

.bet-count-card {
  .bet-count-selector {
    display: flex;
    align-items: center;
    gap: 24px;
    flex-wrap: wrap;
  }

  .slider-container {
    flex: 1;
    min-width: 220px;
  }

  .bet-count-display {
    min-width: 120px;
    border-radius: 14px;
    border: 1px solid #dbeafe;
    background: #eff6ff;
    padding: 12px 16px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .count-number {
    font-size: 32px;
    font-weight: 700;
    color: #1d4ed8;
  }

  .count-label {
    font-size: 14px;
    color: #475569;
  }

  .bet-count-tips {
    margin-top: 16px;
    border-radius: 14px;
    border-left: 4px solid #2563eb;
    background: #f1f5f9;
    padding: 16px 18px;

    p {
      margin: 4px 0;
      font-size: 13px;
      color: #475569;
    }
  }

  :deep(.el-slider__runway) {
    height: 6px;
    border-radius: 999px;
  }

  :deep(.el-slider__bar) {
    background: linear-gradient(90deg, #2563eb 0%, #60a5fa 100%);
  }

  :deep(.el-slider__button) {
    width: 18px;
    height: 18px;
    border: 2px solid #ffffff;
    background: #2563eb;
  }

  :deep(.el-slider__marks-text) {
    color: #64748b;
    font-size: 12px;
  }
}

.submit-section {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 24px;
  border-radius: 18px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  box-shadow: 0 22px 44px -36px rgba(15, 23, 42, 0.3);

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
  }

  .cost-summary {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;

    .cost-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;
      color: #475569;

      .label {
        color: #64748b;
      }

      .value {
        font-weight: 700;
        color: #0f172a;
      }

      .original-price {
        text-decoration: line-through;
        color: #94a3b8;
        font-size: 12px;
      }

      .discounted-price {
        color: #1d4ed8;
      }

      .total-cost {
        font-size: 18px;
        color: #0f172a;
      }
    }
  }

  :deep(.el-tag) {
    border: none;
    background: rgba(34, 197, 94, 0.12);
    color: #047857;
    font-weight: 600;
  }

  .el-button {
    min-width: 220px;
    font-weight: 600;

    @media (max-width: 768px) {
      width: 100%;
    }
  }
}

.history-card {
  position: relative;

  h3 {
    margin-bottom: 16px;
  }

  .code-display {
    font-family: 'Fira Code', 'Courier New', monospace;
    font-size: 14px;
    color: #0f172a;
  }

  :deep(.el-table) {
    --el-table-border-color: #e2e8f0;
    --el-table-header-background-color: #f8fafc;
    --el-table-text-color: #1f2937;
    --el-table-header-text-color: #475569;
    background: transparent;
  }

  :deep(.el-table th.el-table__cell) {
    font-weight: 600;
  }

  :deep(.el-table__body-wrapper) {
    background: transparent;
  }

  :deep(.el-table__row.hover-row > td) {
    background-color: #eff6ff !important;
  }

  :deep(.el-tag) {
    border: none;
    font-weight: 600;
  }

  :deep(.el-tag.el-tag--success) {
    background: rgba(16, 185, 129, 0.12);
    color: #047857;
  }

  :deep(.el-tag.el-tag--danger) {
    background: rgba(248, 113, 113, 0.12);
    color: #b91c1c;
  }

  :deep(.el-tag.el-tag--warning) {
    background: rgba(250, 204, 21, 0.16);
    color: #b45309;
  }

  :deep(.el-tag.el-tag--info) {
    background: rgba(59, 130, 246, 0.12);
    color: #1d4ed8;
  }
}

.symbol-option {
  display: flex;
  align-items: center;
  gap: 8px;

  .symbol-icon {
    font-size: 18px;
    min-width: 28px;
    text-align: center;
  }

  .symbol-name {
    flex: 1;
    font-size: 13px;
    color: #475569;
  }
}
</style>
