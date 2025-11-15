<template>
  <div class="lucky-code-bet-page">
    <LuckyCodeSubNav />

    <div class="main-content">
      <!-- 简化的信息栏 -->
      <div class="info-bar">
        <div class="info-item primary">
          <span class="info-label">🎲 当前期号</span>
          <span class="info-value">{{ currentPeriod || '--' }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">⏰ 开奖倒计时</span>
          <span class="info-value countdown">{{ countdown }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">💰 账户余额</span>
          <span class="info-value">{{ formattedBalance }}</span>
        </div>
        <div class="info-item">
          <span class="info-label">🏦 当前奖池</span>
          <span class="info-value">{{ currentPoolDisplay }}</span>
        </div>
      </div>

    <!-- 模式选择 -->
    <el-card class="section-card mode-card" shadow="never">
      <div class="card-header-with-action">
        <h3>🎯 选择模式</h3>
        <el-button text type="primary" @click="showRulesDialog = true" class="rules-trigger">
          📘 玩法规则
        </el-button>
      </div>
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
              <el-tag v-if="!canAccessMode(mode)" size="small" type="danger">
                段位未解锁
              </el-tag>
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
          <h3>🔐 选择密码</h3>
          <div class="symbol-stats">
            <el-tag size="small" :type="symbolCounts.number >= symbolLimits.number ? 'success' : 'info'">
              数字: {{ symbolCounts.number }}/{{ symbolLimits.number }}
            </el-tag>
            <el-tag size="small" :type="symbolCounts.letter >= symbolLimits.letter ? 'success' : 'info'">
              字母: {{ symbolCounts.letter }}/{{ symbolLimits.letter }}
            </el-tag>
            <el-tag size="small" :type="symbolCounts.special >= symbolLimits.special ? 'success' : 'info'">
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
        <div
          v-for="(pos, index) in codeLength"
          :key="index"
          class="code-position"
        >
          <div class="position-label">
            位置 {{ index + 1 }}
            <el-tag size="small" type="warning" style="margin-left: 5px;">
              {{ positionMultipliers[index] }}×
            </el-tag>
          </div>
          <el-select
            v-model="selectedCode[index]"
            placeholder="选择"
            size="large"
            popper-class="code-selector-dropdown"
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
      <h3>🎁 使用道具</h3>
      <div class="items-grid">
        <!-- 免费券（根据模式显示对应的免费券） -->
        <div
          :class="['item-option', { 'disabled': availableFreeTickets === 0, 'checked': useItems.free_ticket }]"
          @click="toggleItem('free_ticket')"
        >
          <el-checkbox
            v-model="useItems.free_ticket"
            :disabled="availableFreeTickets === 0"
            @click.stop
          />
          <div class="item-info">
            <div class="item-content">
              <span class="item-icon">🎟️</span>
              <span class="item-name">免费券</span>
              <span class="item-count">{{ availableFreeTickets }}</span>
            </div>
            <div class="item-desc">本次免费投注</div>
          </div>
        </div>

        <!-- 福禄符 -->
        <div
          :class="['item-option', { 'checked': useItems.lucky_charm }]"
          @click="toggleItem('lucky_charm')"
        >
          <el-checkbox
            v-model="useItems.lucky_charm"
            @click.stop
          />
          <div class="item-info">
            <div class="item-content">
              <span class="item-icon">🍀</span>
              <span class="item-name">福禄符</span>
              <span class="item-count">{{ inventory.lucky_charm }}</span>
            </div>
            <div class="item-desc">中奖率+20%</div>
          </div>
        </div>

        <!-- 加倍卡 -->
        <div
          :class="['item-option', { 'checked': useItems.doubler }]"
          @click="toggleItem('doubler')"
        >
          <el-checkbox
            v-model="useItems.doubler"
            @click.stop
          />
          <div class="item-info">
            <div class="item-content">
              <span class="item-icon">💎</span>
              <span class="item-name">加倍卡</span>
              <span class="item-count">{{ inventory.doubler }}</span>
            </div>
            <div class="item-desc">奖金×2</div>
          </div>
        </div>

        <!-- 时光倒流卡 -->
        <div
          :class="['item-option', { 'checked': useItems.time_rewind }]"
          @click="toggleItem('time_rewind')"
        >
          <el-checkbox
            v-model="useItems.time_rewind"
            @click.stop
          />
          <div class="item-info">
            <div class="item-content">
              <span class="item-icon">⏰</span>
              <span class="item-name">时光倒流卡</span>
              <span class="item-count">{{ inventory.time_rewind }}</span>
            </div>
            <div class="item-desc">未中奖返还70%投注金额</div>
          </div>
        </div>

        <!-- 复活券 -->
        <div
          :class="['item-option', { 'checked': useItems.revive_ticket }]"
          @click="toggleItem('revive_ticket')"
        >
          <el-checkbox
            v-model="useItems.revive_ticket"
            @click.stop
          />
          <div class="item-info">
            <div class="item-content">
              <span class="item-icon">🛡️</span>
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
      <h3>📊 投注数量</h3>
      <div class="bet-count-selector">
        <div class="slider-container">
          <el-slider
            v-model="betCount"
            :min="1"
            :max="maxBetCount"
            :marks="betCountMarks"
            :disabled="isSpecialItemUsed"
            show-stops
          />
        </div>
        <div class="bet-count-display">
          <div class="count-number">{{ betCount }}</div>
          <div class="count-label">注</div>
        </div>
      </div>
      <div class="bet-count-tips">
        <p v-if="isSpecialItemUsed" class="special-tip">
          <el-icon><InfoFilled /></el-icon>
          使用{{ specialItemName }}时，仅限投注1注
        </p>
        <template v-else>
          <p>根据预算稳步拉升注数，系统将协助提示潜在风险。</p>
          <p>多注命中时奖金按注数倍增，请做好资金与收益规划。</p>
        </template>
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

    <!-- 玩法规则 -->
    <el-card class="section-card rules-card" shadow="never">
      <h3>📘 玩法规则</h3>
      <ul class="rules-list">
        <li>密码由数字、字母和符号组成：不同模式位数不同，需严格按模式限制选择。</li>
        <li>中奖判定：顺序完全一致为“终极/特/一等”，部分匹配按匹配位数与位置加成计算。</li>
        <li>符号奖与组合奖：若选中与开奖结果相同的符号，可获得符号奖励；地狱模式支持特殊组合额外加成。</li>
        <li>道具效果：
          - 福禄符：在仅差1位时提升命中概率；
          - 加倍卡：奖金×2；
          - 复活券：未中返还50%；
          - 时光倒流卡：未中返还70%（本次投注前勾选生效）。
        </li>
        <li>段位特权：享受费用折扣与“幸运加成”。幸运加成为在仅差1位时的额外命中概率提升，与福禄符叠加生效。</li>
        <li>奖池分配：每期投注计入奖池，开奖后自动结算，未派发部分滚入下一期或累积池（视模式而定）。</li>
      </ul>
      <div class="rules-tips">
        当前特权：投注折扣 {{ (rankPrivileges.fee_discount||0)*100 }}% ，幸运加成 {{ (rankPrivileges.extra_lucky_chance||0)*100 }}%
      </div>
    </el-card>

    <!-- 最近投注记录 -->
    <el-card class="section-card history-card" shadow="never">
      <h3>📜 我的投注</h3>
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
              {{ Array.isArray(row.code) ? row.code.map(c => getSymbolEmoji(c)).join(' ') : row.code }}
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
        <el-table-column prop="submit_time" label="投注时间">
          <template #default="{ row }">
            {{ formatDateTime(row.submit_time) }}
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    </div><!-- 关闭 main-content -->
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onActivated, watch } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import { WarningFilled, Lock, Tickets, MagicStick, Coin, RefreshRight, InfoFilled } from '@element-plus/icons-vue';
import { useRouter, useRoute } from 'vue-router';
import { useUserStore } from '@/stores/user';
import { getDashboardData } from '@/api/leaderboard';
import api from '@/api';
import { getSymbolEmoji, RARITY_TAG_TYPE, getSymbolType, getSymbolFilter } from '@/utils/symbolMap';
import LuckyCodeSubNav from '@/components/LuckyCodeSubNav.vue';

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();

// 当前路由
const currentRoute = computed(() => {
  const path = route.path;
  if (path.includes('/bet')) return 'bet';
  if (path.includes('/results')) return 'results';
  if (path.includes('/shop')) return 'shop';
  if (path.includes('/my')) return 'my';
  return 'bet';
});

// 导航方法
const navigateTo = (page) => {
  router.push(`/lucky-code/${page}`);
};

const scrollToSection = (selector) => {
  const target = document.querySelector(selector);
  if (target) {
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
};

// 数据
const balance = computed(() => userStore.balance);
const currentPeriod = ref('');
const countdown = ref('--:--:--');
const poolStatus = ref({});
const modes = ref([]);
const selectedMode = ref('easy'); // 默认选择简单模式
const userRank = ref('bronze'); // 用户段位
const currentMode = computed(() => {
  if (!modes.value || modes.value.length === 0) return { code_length: 5, bet_amount: 10 };
  return modes.value.find(m => m.mode === selectedMode.value) || { code_length: 5, bet_amount: 10 };
});
const codeLength = computed(() => currentMode.value.code_length || 5);
const selectedCode = ref([]);
const availableSymbols = ref([]);
const shopItems = ref([]); // 商城道具列表

const currencyFormatter = new Intl.NumberFormat('zh-CN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const formatCurrency = (value) => {
  const number = Number(value);
  if (Number.isNaN(number)) {
    return '--';
  }
  return `${currencyFormatter.format(number)} 灵石`;
};

const formattedBalance = computed(() => formatCurrency(balance.value));
const currentModePool = computed(() => {
  if (!poolStatus.value) return null;
  return poolStatus.value[selectedMode.value] || null;
});
const currentPoolDisplay = computed(() => {
  const pool = currentModePool.value;
  if (!pool || typeof pool.total_amount !== 'number') {
    return '--';
  }
  return formatCurrency(pool.total_amount);
});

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
});

// 符号类型限制配置（从后端模式配置中获取）
const symbolLimits = computed(() => {
  const mode = currentMode.value;
  if (!mode || !mode.number_count) {
    // 默认值（兼容旧数据）
    return { number: 2, letter: 1, special: 1 };
  }
  return {
    number: mode.number_count || 0,
    letter: mode.letter_count || 0,
    special: mode.symbol_count || 0
  };
});

// 过滤后的可用符号（根据已选择的符号类型限制）
const filteredSymbols = computed(() => {
  if (!availableSymbols.value || availableSymbols.value.length === 0) {
    return []
  }

  // 传递模式配置对象而不是模式名称
  const filter = getSymbolFilter(currentMode.value, selectedCode.value)
  return availableSymbols.value.filter(filter)
});
const inventory = ref({
  free_ticket_easy: 0,
  free_ticket_standard: 0,
  free_ticket_hell: 0,
  lucky_charm: 0,
  doubler: 0,
  revive_ticket: 0,
  time_rewind: 0
});
const useItems = ref({
  free_ticket: false,
  lucky_charm: false,
  doubler: false,
  revive_ticket: false,
  time_rewind: false
});
const rankPrivileges = ref({
  fee_discount: 0
});
const recentBets = ref([]);
const submitting = ref(false);

// 投注数量
const betCount = ref(1);
const betCountMarks = {
  1: '1',
  5: '5',
  10: '10',
  15: '15',
  20: '20'
};

// 检查是否使用了特殊道具（仅免费券限制投注数）
const isSpecialItemUsed = computed(() => {
  return useItems.value.free_ticket;
});

// 特殊道具名称
const specialItemName = computed(() => {
  if (useItems.value.free_ticket) return '免费券';
  return '';
});

// 最大投注数量
const maxBetCount = computed(() => {
  return isSpecialItemUsed.value ? 1 : 20;
});

// 位置倍数
const positionMultipliers = computed(() => {
  const len = codeLength.value || 5;
  const multipliers = [];
  for (let i = 0; i < len; i++) {
    multipliers.push(i + 1);
  }
  return multipliers;
});

// 根据当前模式获取可用的免费券数量
const availableFreeTickets = computed(() => {
  const modeTicketMap = {
    'simple': 'free_ticket_easy',
    'easy': 'free_ticket_easy',
    'standard': 'free_ticket_standard',
    'hell': 'free_ticket_hell'
  };
  const ticketType = modeTicketMap[selectedMode.value];
  return ticketType ? (inventory.value[ticketType] || 0) : 0;
});

// 折扣后的投注金额
const discountedBetAmount = computed(() => {
  if (useItems.value.free_ticket) return 0;
  const baseAmount = currentMode.value.bet_amount || 0;
  const discount = rankPrivileges.value.fee_discount || 0;
  return Math.ceil(baseAmount * (1 - discount));
});

// 总投注费用
const totalBetCost = computed(() => {
  if (useItems.value.free_ticket) return 0;
  return discountedBetAmount.value * betCount.value;
});

const formattedBetAmount = computed(() => formatCurrency(discountedBetAmount.value));
const formattedTotalCost = computed(() => formatCurrency(totalBetCost.value));

// 是否可以提交
const canSubmit = computed(() => {
  return selectedCode.value.length === codeLength.value &&
         selectedCode.value.every(c => c !== null && c !== undefined);
});

// 初始化
onMounted(async () => {
  // 加载余额（从 dashboard API）
  try {
    const dashboardData = await getDashboardData();
    if (dashboardData && dashboardData.balance !== undefined) {
      userStore.updateBalance(dashboardData.balance);
    }
  } catch (err) {
    console.error('加载余额失败:', err);
  }

  await loadInitialData();
  startCountdown();
});

// 监听模式变化
watch(selectedMode, () => {
  selectedCode.value = [];
});

// 监听特殊道具使用状态，自动调整投注数量
watch(isSpecialItemUsed, (newValue) => {
  if (newValue && betCount.value > 1) {
    betCount.value = 1;
    ElMessage.info(`使用${specialItemName.value}时，投注数量已自动调整为1注`);
  }
});

// 加载初始数据
const loadInitialData = async () => {
  try {
    // 并行加载所有数据
    const [modesRes, symbolsRes, periodRes, inventoryRes, privilegesRes, betsRes, rankRes, shopRes] = await Promise.all([
      api.luckyCode.getModes(),
      api.luckyCode.getSymbols(),
      api.luckyCode.getCurrentPeriod(),
      api.luckyCode.getInventory(),
      api.luckyCode.getPrivilegeSummary(),
      api.luckyCode.getBetHistory({ limit: 10 }),
      api.luckyCode.getMyRank(),
      api.luckyCode.getShopItems()
    ]);

    // request.js 的响应拦截器已经返回了 response.data，所以这里直接使用
    modes.value = modesRes || [];
    availableSymbols.value = symbolsRes || [];
    currentPeriod.value = periodRes?.period || '';
    poolStatus.value = periodRes?.modes || {};
    shopItems.value = shopRes?.items || [];

    // 获取用户段位
    if (rankRes && rankRes.rank) {
      userRank.value = rankRes.rank;
    }

    // 更新道具库存
    const inventoryData = inventoryRes || [];

    // 重置库存
    inventory.value = {
      free_ticket_easy: 0,
      free_ticket_standard: 0,
      free_ticket_hell: 0,
      lucky_charm: 0,
      doubler: 0,
      revive_ticket: 0,
      time_rewind: 0
    };

    inventoryData.forEach(item => {
      if (item.item_type in inventory.value) {
        inventory.value[item.item_type] = item.quantity;
      }
    });

    rankPrivileges.value = privilegesRes?.privileges || {};
    recentBets.value = betsRes || [];

    // 余额从 userStore 获取，会自动更新
  } catch (error) {
    ElMessage.error('加载数据失败：' + error.message);
  }
};

// 仅刷新背包库存（返回页面或使用卡片后调用）
const refreshInventory = async () => {
  try {
    const inventoryRes = await api.luckyCode.getInventory();
    const next = {
      free_ticket_easy: 0,
      free_ticket_standard: 0,
      free_ticket_hell: 0,
      lucky_charm: 0,
      doubler: 0,
      revive_ticket: 0,
      time_rewind: 0
    };
    (inventoryRes || []).forEach((item) => {
      if (item.item_type in next) next[item.item_type] = item.quantity;
    });
    inventory.value = next;
  } catch {}
};

// 倒计时
const startCountdown = () => {
  // TODO: 实现倒计时逻辑
  setInterval(() => {
    const now = new Date();
    const nextDraw = new Date();

    // 计算下次开奖时间（12:00 或 21:00）
    if (now.getHours() < 12) {
      nextDraw.setHours(12, 0, 0, 0);
    } else if (now.getHours() < 21) {
      nextDraw.setHours(21, 0, 0, 0);
    } else {
      nextDraw.setDate(nextDraw.getDate() + 1);
      nextDraw.setHours(12, 0, 0, 0);
    }

    const diff = nextDraw - now;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((diff % (1000 * 60)) / 1000);

    countdown.value = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }, 1000);
};

// 处理模式切换
const handleModeChange = () => {
  selectedCode.value = [];
};

// 随机生成密码（遵守符号类型限制）
const randomCode = () => {
  if (!availableSymbols.value || availableSymbols.value.length === 0) {
    ElMessage.warning('符号数据未加载，请稍后再试');
    return;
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
};

// 清空密码
const clearCode = () => {
  selectedCode.value = [];
};

// 处理密码变化
const handleCodeChange = (index) => {
  // 可以添加一些逻辑，比如自动选择下一个位置
};

// 段位等级映射
const rankLevels = {
  bronze: 1,
  silver: 2,
  gold: 3,
  platinum: 4,
  diamond: 5
};

// 段位名称映射
const rankNames = {
  bronze: '炼气期',
  silver: '筑基期',
  gold: '金丹期',
  platinum: '元婴期',
  diamond: '化神期',
  king: '化神期'
};

// 检查是否可以访问模式
const canAccessMode = (mode) => {
  if (!mode.min_rank) return true; // 没有限制
  const userLevel = rankLevels[userRank.value] || 1;
  const requiredLevel = rankLevels[mode.min_rank] || 1;
  return userLevel >= requiredLevel;
};

// 获取段位名称
const getRankName = (rank) => {
  return rankNames[rank] || rank;
};

const userRankName = computed(() => getRankName(userRank.value));

const lockedModes = computed(() => modes.value.filter(mode => !canAccessMode(mode)));

const modeAccessHint = computed(() => {
  if (!lockedModes.value.length) return '';
  const lockedModeNames = lockedModes.value.map(mode => mode.name || mode.mode).join('、');
  const highestRequirement = lockedModes.value
    .map(mode => ({
      level: rankLevels[mode.min_rank] || 1,
      name: getRankName(mode.min_rank)
    }))
    .sort((a, b) => b.level - a.level)[0];
  const requirementText = highestRequirement
    ? `需要达到「${highestRequirement.name}」段位即可解锁`
    : '提升段位后即可解锁';
  return `当前段位「${userRankName.value}」，暂未开放 ${lockedModeNames}，${requirementText}。`;
});

// 切换道具
const toggleItem = (itemType) => {
  // 免费券特殊处理：无法购买，数量为0时不能选择
  if (itemType === 'free_ticket') {
    if (availableFreeTickets.value > 0) {
      useItems.value.free_ticket = !useItems.value.free_ticket;
    }
    return;
  }

  // 其他道具可以在数量为0时选择（会触发自动购买）
  useItems.value[itemType] = !useItems.value[itemType];
};

// 提交投注
const submitBet = async () => {
  if (!canSubmit.value) {
    ElMessage.warning('请完整选择密码');
    return;
  }

  // 验证道具数量并计算需要购买的道具
  const itemsToBuy = [];
  const itemTypeMap = {
    'free_ticket': 'free_ticket_easy', // 根据模式选择对应的免费券
    'lucky_charm': 'lucky_charm',
    'doubler': 'doubler',
    'revive_ticket': 'revive_ticket',
    'time_rewind': 'time_rewind'
  };

  // 根据当前模式调整免费券类型
  if (selectedMode.value === 'standard') {
    itemTypeMap.free_ticket = 'free_ticket_standard';
  } else if (selectedMode.value === 'hell') {
    itemTypeMap.free_ticket = 'free_ticket_hell';
  }

  // 检查每个勾选的道具（跳过免费券，因为免费券无法购买）
  // 免费券数量为0时应该已经在UI上禁用，不会走到这里
  if (useItems.value.lucky_charm && inventory.value.lucky_charm === 0) {
    const shopItem = shopItems.value.find(item => item.item_type === 'lucky_charm');
    if (shopItem) {
      itemsToBuy.push({ ...shopItem, buyType: 'lucky_charm', displayName: '福禄符' });
    }
  }
  if (useItems.value.doubler && inventory.value.doubler === 0) {
    const shopItem = shopItems.value.find(item => item.item_type === 'doubler');
    if (shopItem) {
      itemsToBuy.push({ ...shopItem, buyType: 'doubler', displayName: '加倍卡' });
    }
  }
  if (useItems.value.revive_ticket && inventory.value.revive_ticket === 0) {
    const shopItem = shopItems.value.find(item => item.item_type === 'revive_ticket');
    if (shopItem) {
      itemsToBuy.push({ ...shopItem, buyType: 'revive_ticket', displayName: '复活券' });
    }
  }
  if (useItems.value.time_rewind && inventory.value.time_rewind === 0) {
    const shopItem = shopItems.value.find(item => item.item_type === 'time_rewind');
    if (shopItem) {
      itemsToBuy.push({ ...shopItem, buyType: 'time_rewind', displayName: '时光倒流卡' });
    }
  }

  // 如果有道具需要购买，弹出确认对话框
  if (itemsToBuy.length > 0) {
    // 计算折扣后的价格
    const getDiscountedPrice = (price) => {
      const discount = rankPrivileges.value.fee_discount || 0;
      return Math.ceil(price * (1 - discount));
    };

    const totalCost = itemsToBuy.reduce((sum, item) => sum + getDiscountedPrice(item.price), 0);
    const itemList = itemsToBuy.map(item => `${item.displayName}(${getDiscountedPrice(item.price)} 灵石)`).join('、');

    try {
      await ElMessageBox.confirm(
        `检测到以下道具数量不足，是否自动购买？\n\n${itemList}\n\n总费用：${totalCost} 灵石`,
        '道具不足',
        {
          confirmButtonText: '购买并投注',
          cancelButtonText: '取消投注',
          type: 'warning',
          distinguishCancelAndClose: true
        }
      );

      // 购买道具
      submitting.value = true;
      try {
        for (const item of itemsToBuy) {
          await api.luckyCode.purchaseItem({
            item_type: item.item_type,
            quantity: 1
          });
        }
        ElMessage.success('道具购买成功');

        // 刷新库存
        await loadInitialData();

        // 购买成功后直接继续投注，不再弹框确认
      } catch (error) {
        ElMessage.error('购买失败：' + (error.response?.data?.detail || error.message));
        submitting.value = false;
        return;
      }
    } catch (error) {
      // 用户取消购买
      return;
    }
  } else {
    // 没有道具需要购买，正常弹框确认
    try {
      await ElMessageBox.confirm(
        '确认投注吗？',
        '确认',
        {
          confirmButtonText: '确认',
          cancelButtonText: '取消',
          type: 'warning',
        }
      );
    } catch (error) {
      if (error === 'cancel') {
        return;
      }
      throw error;
    }
  }

  submitting.value = true;

  try {
    const betData = {
      period: currentPeriod.value,
      mode: selectedMode.value,
      code: selectedCode.value.filter(c => c), // 过滤掉空值
      bet_count: betCount.value, // 投注数量
      use_free_ticket: useItems.value.free_ticket,
      use_lucky_charm: useItems.value.lucky_charm,
      use_doubler: useItems.value.doubler,
      use_revive: useItems.value.revive_ticket, // 注意：后端字段名是 use_revive
      use_time_rewind: useItems.value.time_rewind
    };

    console.log('投注数据:', betData);

    const res = await api.luckyCode.submitBet(betData);

    ElMessage.success('投注成功！');

    // 重置状态
    selectedCode.value = [];
    useItems.value = {
      free_ticket: false,
      lucky_charm: false,
      doubler: false,
      revive_ticket: false,
      time_rewind: false
    };

    // 刷新余额 - 调用 dashboard API 获取最新余额
    try {
      const dashboardData = await getDashboardData();
      if (dashboardData && dashboardData.balance !== undefined) {
        userStore.updateBalance(dashboardData.balance);
      }
    } catch (err) {
      console.error('刷新余额失败:', err);
    }

    await loadInitialData();

  } catch (error) {
    ElMessage.error('投注失败：' + (error.response?.data?.detail || error.message));
  } finally {
    submitting.value = false;
  }
};

// 符号数据处理函数 - 使用映射表将英文名称转换为 Emoji
const getSymbolValue = (symbol) => {
  if (typeof symbol === 'string') return symbol;
  return symbol?.symbol || '';
};

const getSymbolLabel = (symbol) => {
  const symbolKey = typeof symbol === 'string' ? symbol : symbol?.symbol;
  // 返回 Emoji 用于显示
  return getSymbolEmoji(symbolKey);
};

const getSymbolName = (symbol) => {
  if (typeof symbol === 'string') return '';
  return symbol?.name || '';
};

const getSymbolRarity = (symbol) => {
  if (typeof symbol === 'string') return '普通';
  return symbol?.rarity || '普通';
};

// 辅助函数
const getModeDescription = (mode) => {
  const descriptions = {
    simple: '难度低，奖金适中',
    standard: '难度中等，奖金丰厚',
    hell: '难度高，奖金超高，有机会触发百万大奖！'
  };
  return descriptions[mode] || '';
};

const getModeNameByCode = (code) => {
  const mode = modes.value.find(m => m.mode === code);
  return mode ? mode.name : code;
};

const getRarityType = (rarity) => {
  const types = {
    '普通': 'info',
    '稀有': 'success',
    '史诗': 'warning',
    '传说': 'danger'
  };
  return types[rarity] || 'info';
};

const getStatusType = (status) => {
  const types = {
    pending: 'warning',
    drawn: 'info',
    won: 'success',
    lost: 'danger'
  };
  return types[status] || 'info';
};

const getStatusText = (status) => {
  const texts = {
    pending: '待开奖',
    drawn: '已开奖',
    won: '已中奖',
    lost: '未中奖'
  };
  return texts[status] || status;
};

const formatDateTime = (value) => {
  if (!value) return '--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (num) => String(num).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} `
       + `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};
</script>

<style scoped lang="scss">
@use './_styles-override' as *;

.lucky-code-bet-page {
  @include lucky-page-shell;
  padding-top: 12px;
}

.main-content {
  max-width: 1600px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 20px;
  padding: 0 20px;
}

// 简化的信息栏
.info-bar {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
  padding: 16px;
  background: rgba(28, 28, 30, 0.6);
  backdrop-filter: blur(16px);
  border-radius: 12px;
  border: 1px solid rgba(212, 175, 55, 0.2);

  @media (max-width: 768px) {
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    padding: 12px;
  }
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 12px;
  background: rgba(20, 20, 22, 0.5);
  border-radius: 8px;
  border: 1px solid rgba(212, 175, 55, 0.1);
  transition: all 0.2s;

  &.primary {
    border-color: rgba(212, 175, 55, 0.3);
    background: rgba(212, 175, 55, 0.08);
  }

  &:hover {
    border-color: rgba(212, 175, 55, 0.25);
    transform: translateY(-1px);
  }
}

.info-label {
  font-size: 12px;
  color: rgba(240, 240, 248, 0.6);
  font-weight: 600;
}

.rules-card {
  line-height: 1.8;
}
.rules-list {
  margin: 8px 0 0 18px;
}
.rules-list li {
  list-style: disc;
  margin: 4px 0;
}
.rules-tips {
  margin-top: 8px;
  color: rgba(240,240,248,0.75);
}

.info-value {
  font-size: 18px;
  font-weight: 700;
  color: #ffeaa0;

  &.countdown {
    color: #75f1a8;
  }
}

.page-header {
  @include glass-card;
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
  gap: 32px;
  padding: 32px;
  border: 1px solid rgba(212, 175, 55, 0.32);

  @media (max-width: 992px) {
    grid-template-columns: 1fr;
    padding: 24px;
  }
}

.header-intro {
  display: flex;
  flex-direction: column;
  gap: 16px;

  .intro-badge {
    @include pill-badge(rgba(212, 175, 55, 0.18), #ffd786);
    align-self: flex-start;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  }

  .intro-title {
    @include gradient-text;
    margin: 0;
    font-size: 32px;
    font-weight: 800;
    letter-spacing: 0.8px;
  }

  .intro-desc {
    margin: 0;
    color: #d8d8dd;
    line-height: 1.7;
    font-size: 14px;
    letter-spacing: 0.3px;
  }

  .header-actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }
}

.header-metrics {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); // 自动适应列数，充分利用空间
  gap: 16px;

  @media (max-width: 992px) {
    grid-template-columns: repeat(2, 1fr); // 中等屏幕2列
  }

  @media (max-width: 768px) {
    grid-template-columns: 1fr; // 小屏幕单列
  }
}

.metric-card {
  @include glass-card;
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 18px 20px;
  border: 1px solid rgba(212, 175, 55, 0.22);
  border-radius: 18px;

  .metric-label {
    font-size: 12px;
    font-weight: 600;
    color: #b0b0b8;
    letter-spacing: 0.5px;
  }

  .metric-value {
    @include gradient-text;
    font-size: 24px;
    font-weight: 800;
    letter-spacing: 0.4px;
  }

  .metric-footnote {
    font-size: 11px;
    color: #88888d;
    letter-spacing: 0.3px;
  }
}

.section-card {
  // 使用全局样式，el-card已经自动应用glass-card

  :deep(.el-card__body) {
    padding: 24px 28px;
  }

  h3 {
    @include section-title;
    margin: 0 0 20px 0;
    font-size: 22px;
  }

  @media (max-width: 768px) {
    :deep(.el-card__body) {
      padding: 20px 24px;
    }
  }
}

.mode-card {
  .mode-access-warning {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    padding: 12px 16px;
    border-radius: 12px;
    background: rgba(248, 113, 113, 0.12);
    border: 1px solid rgba(248, 113, 113, 0.25);
    color: #ffa6a6;
    margin-bottom: 16px;

    .warning-icon {
      color: inherit;
    }

    .warning-text {
      font-size: 13px;
      line-height: 1.6;
      letter-spacing: 0.3px;
    }
  }

  :deep(.el-radio-group) {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); // 使用 auto-fill 充分利用空间
    gap: 18px;

    @media (max-width: 768px) {
      grid-template-columns: 1fr; // 移动端单列
    }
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
    border: 1px solid rgba(212, 175, 55, 0.32);
    background: linear-gradient(150deg, rgba(56, 44, 26, 0.88), rgba(30, 24, 18, 0.93));
    box-shadow: 0 18px 34px rgba(0, 0, 0, 0.32), inset 0 0 0 1px rgba(255, 226, 150, 0.12);
    transition: all 0.25s ease;
    cursor: pointer;
    min-height: 180px;

    .mode-name {
      font-size: 18px;
      font-weight: 700;
      color: #fff6d8;
      letter-spacing: 0.5px;
    }

    .mode-details {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .mode-desc {
      font-size: 13px;
      color: rgba(255, 252, 240, 0.85);
      line-height: 1.5;
      letter-spacing: 0.3px;
    }

    &:hover:not(.locked) {
      border-color: rgba(255, 232, 176, 0.75);
      box-shadow: 0 24px 36px rgba(212, 175, 55, 0.28);
      transform: translateY(-2px);
    }

    &.locked {
      border-style: dashed;
      opacity: 0.6;
      cursor: not-allowed;
    }
  }

  :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) .mode-option {
    border-color: rgba(255, 232, 176, 0.95);
    background: linear-gradient(145deg, rgba(84, 64, 32, 0.95), rgba(30, 28, 24, 0.95));
    box-shadow: 0 28px 52px rgba(212, 175, 55, 0.34), inset 0 0 0 1px rgba(255, 236, 200, 0.16);
  }

  .mode-lock-banner {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 12px;
    border-radius: 10px;
    background: rgba(248, 113, 113, 0.12);
    border: 1px solid rgba(248, 113, 113, 0.25);
    color: #ffa6a6;
    font-size: 12px;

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
    margin-bottom: 20px;

    h3 {
      margin: 0;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;
    }
  }

  .symbol-stats {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }

  .code-positions {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); // 更小的最小宽度，显示更多列
    gap: 14px;

    @media (max-width: 768px) {
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); // 移动端也尽量显示2列
    }
  }

  .code-position {
    border: 1px solid rgba(212, 175, 55, 0.32);
    border-radius: 16px;
    background: linear-gradient(150deg, rgba(56, 44, 26, 0.88), rgba(30, 24, 18, 0.93));
    box-shadow: 0 18px 34px rgba(0, 0, 0, 0.32), inset 0 0 0 1px rgba(255, 226, 150, 0.12);
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 120px;
  }

  .position-label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 700;
    color: #fff6d8;
    font-size: 13px;
    letter-spacing: 0.4px;
  }

  // 覆盖选择器内部的输入框样式
  :deep(.el-select) {
    width: 100%;
    --el-input-bg-color: rgba(32, 30, 28, 0.92);
    --el-fill-color-blank: rgba(32, 30, 28, 0.92);
    --el-input-text-color: #fff6d8;
    --el-text-color-regular: #fff6d8;
    --el-text-color-placeholder: rgba(255, 246, 216, 0.45);
    --el-border-color: rgba(212, 175, 55, 0.32);
    --el-border-color-hover: rgba(212, 175, 55, 0.6);
    --el-select-border-color-hover: rgba(212, 175, 55, 0.6);

    .el-input__wrapper {
      background: rgba(32, 30, 28, 0.92) !important;
      border: 1px solid rgba(212, 175, 55, 0.32) !important;
      box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.28) inset !important;

      &:hover {
        box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.5) inset !important;
      }

      .el-input__inner {
        color: #fff6d8 !important;

        &::placeholder {
          color: rgba(255, 246, 216, 0.4) !important;
        }
      }

      .el-input__suffix {
        .el-icon {
          color: #d4af37 !important;
        }
      }
    }

    &.is-disabled {
      .el-input__wrapper {
        background: rgba(28, 28, 30, 0.5) !important;
      }
    }

    .el-input.is-focus .el-input__wrapper,
    .el-input__wrapper.is-focus {
      border-color: rgba(255, 232, 176, 0.95) !important;
      box-shadow: 0 0 0 1px rgba(255, 232, 176, 0.9) inset, 0 0 0 3px rgba(212, 175, 55, 0.25) !important;
    }
  }

  :global(.code-selector-dropdown) {
    background: rgba(26, 24, 22, 0.96) !important;
    border: 1px solid rgba(212, 175, 55, 0.28) !important;
    box-shadow: 0 18px 36px rgba(0, 0, 0, 0.35) !important;

    .el-select-dropdown__item {
      color: #f5edd8;

      &.hover,
      &:hover {
        background: rgba(212, 175, 55, 0.14);
      }

      &.selected {
        background: rgba(212, 175, 55, 0.22);
        color: #fff6d8;
      }
    }
  }

  .code-preview {
    margin-top: 24px;
    padding: 20px 24px;
    border-radius: 16px;
    border: 1px dashed rgba(212, 175, 55, 0.45);
    background: linear-gradient(150deg, rgba(56, 44, 26, 0.65), rgba(30, 24, 18, 0.72));
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px;
  }

  .preview-label {
    font-weight: 700;
    color: #ffd786;
    font-size: 15px;
    letter-spacing: 0.5px;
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
    background: radial-gradient(circle at 35% 30%, rgba(255, 240, 200, 0.55), rgba(212, 175, 55, 0.24));
    border: 1px solid rgba(212, 175, 55, 0.45);
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 22px;
    font-weight: 700;
    box-shadow: 0 8px 16px rgba(212, 175, 55, 0.2), inset 0 0 0 1px rgba(255, 236, 200, 0.12);

    &.empty {
      border-style: dashed;
      opacity: 0.5;
      background: rgba(56, 44, 26, 0.45);
      box-shadow: none;
    }
  }
}

.items-card {
  .items-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); // 充分利用空间
    gap: 16px;

    @media (max-width: 768px) {
      grid-template-columns: 1fr; // 移动端单列
    }
  }

  .item-option {
    position: relative;
    display: flex;
    gap: 12px;
    border-radius: 18px;
    padding: 18px;
    cursor: pointer;
    transition: all 0.22s ease;
    background: linear-gradient(150deg, rgba(82, 66, 36, 1), rgba(44, 36, 26, 0.98));
    border: 1px solid rgba(212, 175, 55, 0.36);
    box-shadow: 0 18px 30px rgba(0, 0, 0, 0.28), inset 0 0 0 1px rgba(255, 232, 180, 0.16);

    &::before {
      content: '';
      position: absolute;
      inset: 0;
      background: radial-gradient(circle at 24% 22%, rgba(255, 240, 204, 0.15), transparent 60%);
      pointer-events: none;
    }

    &:hover:not(.disabled) {
      border-color: rgba(255, 232, 176, 0.88);
      box-shadow: 0 26px 46px rgba(212, 175, 55, 0.32);
      transform: translateY(-2px);
    }

    &.checked {
      border-color: rgba(255, 232, 176, 0.95);
      background: linear-gradient(145deg, rgba(108, 82, 40, 1), rgba(54, 44, 30, 0.98));
      box-shadow: 0 28px 52px rgba(212, 175, 55, 0.34), inset 0 0 0 1px rgba(255, 240, 208, 0.18);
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
    gap: 12px;
    font-weight: 700;
    font-size: 16px;
    color: #ffd786;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.6);
  }

  .item-name {
    letter-spacing: 0.5px;
    font-weight: 800;
    color: #ffd786;
  }

  .item-count {
    margin-left: auto;
    font-size: 18px;
    font-weight: 900;
    color: #ffd786;
    background: rgba(212, 175, 55, 0.2);
    padding: 2px 8px;
    border-radius: 6px;
    border: 1px solid rgba(212, 175, 55, 0.3);
    text-shadow: 0 1px 3px rgba(0, 0, 0, 0.5);
  }

  .item-desc {
    font-size: 14px;
    color: #ffd786;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.6);
    letter-spacing: 0.5px;
    font-weight: 600;
  }

  .item-icon {
    width: 42px;
    height: 42px;
    border-radius: 12px;
    display: inline-flex;
    justify-content: center;
    align-items: center;
    background: radial-gradient(circle at 32% 28%, rgba(255, 244, 210, 0.75), rgba(212, 175, 55, 0.36));
    color: #ffe8a6;
    box-shadow: inset 0 0 0 1px rgba(42, 32, 20, 0.45), 0 4px 8px rgba(212, 175, 55, 0.2);
    font-size: 22px;

    :deep(.el-icon) {
      font-size: 24px;
    }
  }

  :deep(.el-checkbox) {
    margin-top: 2px;
    --el-checkbox-input-border: 1px solid rgba(255, 232, 180, 0.5);
    --el-checkbox-input-background-color: rgba(26, 22, 18, 0.85);

    .el-checkbox__inner {
      border-radius: 6px;
    }

    .el-checkbox__inner::after {
      border-width: 2px;
    }

    &.is-checked .el-checkbox__inner {
      background: linear-gradient(135deg, #ffd786 0%, #d4af37 100%);
      border-color: rgba(255, 232, 176, 0.9);
      box-shadow: 0 4px 10px rgba(212, 175, 55, 0.32);
    }
  }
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
    border: 1px solid rgba(212, 175, 55, 0.45);
    background: linear-gradient(150deg, rgba(56, 44, 26, 0.65), rgba(30, 24, 18, 0.72));
    padding: 12px 16px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .count-number {
    @include gradient-text;
    font-size: 32px;
    font-weight: 800;
  }

  .count-label {
    font-size: 14px;
    color: #d8d8dd;
  }

  .bet-count-tips {
    margin-top: 16px;
    border-radius: 12px;
    border-left: 3px solid rgba(212, 175, 55, 0.75);
    background: rgba(56, 44, 26, 0.35);
    padding: 14px 16px;

    p {
      margin: 4px 0;
      font-size: 12px;
      color: #d8d8dd;
      letter-spacing: 0.3px;
      line-height: 1.6;
    }

    .special-tip {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #ffd786;
      font-size: 13px;
      font-weight: 600;

      .el-icon {
        color: #ffd786;
      }
    }
  }
}

.submit-section {
  @include glass-card;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 24px 28px;
  border: 1px solid rgba(212, 175, 55, 0.32);

  @media (max-width: 768px) {
    flex-direction: column;
    align-items: stretch;
  }

  .cost-summary {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    align-items: center;

    .cost-item {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 14px;

      .label {
        color: #b0b0b8;
        letter-spacing: 0.3px;
      }

      .value {
        font-weight: 700;
        color: #fff6d8;
      }

      .original-price {
        text-decoration: line-through;
        color: #88888d;
        font-size: 12px;
      }

      .discounted-price {
        @include gradient-text;
      }

      .total-cost {
        @include gradient-text;
        font-size: 18px;
      }
    }
  }

  .el-button {
    min-width: 220px;
    font-weight: 700;

    @media (max-width: 768px) {
      width: 100%;
    }
  }
}

.history-card {
  h3 {
    margin-bottom: 16px;
  }

  .code-display {
    font-family: 'Fira Code', 'Courier New', monospace;
    font-size: 14px;
    color: #fff6d8;
    letter-spacing: 2px;
  }

  // 表格样式 - 参考开奖记录页面
  :deep(.el-table) {
    --el-table-bg-color: transparent;
    --el-table-tr-bg-color: transparent;
    --el-table-header-bg-color: rgba(28, 28, 30, 0.45);
    --el-table-row-hover-bg-color: rgba(212, 175, 55, 0.08);
    --el-table-text-color: #e8e8ed;
    --el-table-header-text-color: #f5edd8;
    --el-table-border-color: rgba(212, 175, 55, 0.14);
    background: transparent;
    color: #e8e8ed;

    th.el-table__cell {
      background: rgba(28, 28, 30, 0.45);
      color: #f5edd8;
      font-weight: 700;
      border-color: rgba(212, 175, 55, 0.14);
    }

    td.el-table__cell {
      background: transparent;
      border-color: rgba(212, 175, 55, 0.14);
    }

    .el-table__body tr {
      background: transparent;

      &:hover > td {
        background: rgba(212, 175, 55, 0.08) !important;
      }
    }

    // 斑马纹行
    .el-table__body tr.el-table__row--striped td {
      background: rgba(28, 28, 30, 0.25);
    }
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
    color: #d8d8dd;
  }
}

</style>





