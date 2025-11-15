<template>
  <div class="blackjack-game">
    <div class="game-container">
      <!-- 标题栏和统计 -->
      <div class="game-header">
        <div class="header-left">
          <h2>🃏 21点</h2>
          <el-button text size="small" @click="showRules = true" class="rules-btn">
            <el-icon><QuestionFilled /></el-icon>
            游戏规则
          </el-button>
        </div>
        
        <!-- 统计信息 -->
        <div class="stats-inline" v-if="stats">
          <div class="stat-item">
            <span class="stat-icon">🎮</span>
            <span class="stat-text">{{ stats.total_games }}局</span>
          </div>
          <div class="stat-divider"></div>
          <div class="stat-item">
            <span class="stat-icon">🏆</span>
            <span class="stat-text">胜率 {{ stats.win_rate }}%</span>
          </div>
          <div class="stat-divider"></div>
          <div class="stat-item">
            <span class="stat-icon">💰</span>
            <span class="stat-text" :class="stats.total_profit >= 0 ? 'profit' : 'loss'">
              {{ stats.total_profit >= 0 ? '+' : '' }}{{ stats.total_profit }}$
            </span>
          </div>
          <div class="stat-divider" v-if="stats.current_win_streak > 0"></div>
          <div class="stat-item" v-if="stats.current_win_streak > 0">
            <span class="stat-icon">🔥</span>
            <span class="stat-text">{{ stats.current_win_streak }}连胜</span>
          </div>
        </div>
      </div>

      <!-- 游戏区域 -->
      <div class="game-area" v-if="gameStarted">
        <!-- 庄家区域 -->
        <div class="dealer-area">
          <div class="player-label">
            <span class="label-icon">🤖</span>
            <span class="label-text">庄家</span>
            <span class="points" v-if="gameState.dealer_points !== null">
              {{ gameState.dealer_points }}点
            </span>
            <span class="points hidden" v-else>?</span>
          </div>
          <div class="cards">
            <div 
              v-for="(card, index) in gameState.dealer_hand" 
              :key="'dealer-' + index"
              class="card"
              :class="{ hidden: card.display === '🂠' }"
            >
              <span class="card-value">{{ card.display }}</span>
            </div>
          </div>
        </div>

        <!-- 对战区域 -->
        <div class="vs-area">
          <div class="vs-icon">⚔️</div>
          <div class="bet-info">下注: {{ currentBet }}$</div>
        </div>

        <!-- 玩家区域 -->
        <div class="player-area">
          <div class="player-label">
            <span class="label-icon">🧑</span>
            <span class="label-text">你的手牌</span>
            <span class="points">{{ gameState.player_points }}点</span>
          </div>
          <div class="cards">
            <div 
              v-for="(card, index) in gameState.player_hand" 
              :key="'player-' + index"
              class="card player-card"
              :style="{ animationDelay: `${index * 0.1}s` }"
            >
              <span class="card-value">{{ card.display }}</span>
            </div>
          </div>
        </div>

        <!-- 操作按钮 -->
        <div class="actions" v-if="gameState.status === 'player_turn'">
          <el-button 
            type="primary" 
            size="large"
            @click="handleHit"
            :loading="loading"
          >
            要牌 (Hit)
          </el-button>
          <el-button 
            type="warning" 
            size="large"
            @click="handleStand"
            :loading="loading"
          >
            停牌 (Stand)
          </el-button>
        </div>

        <!-- 结果显示 -->
        <div class="result-area" v-if="gameState.status === 'game_over'">
          <div class="result-card" :class="gameState.result">
            <div class="result-icon">
              <span v-if="gameState.result === 'win'">🎉</span>
              <span v-else-if="gameState.result === 'lose'">😢</span>
              <span v-else>🤝</span>
            </div>
            <div class="result-title">
              <span v-if="gameState.result === 'win'">你赢了！</span>
              <span v-else-if="gameState.result === 'lose'">你输了！</span>
              <span v-else>平局！</span>
            </div>
            <div class="result-amount" v-if="gameState.profit !== 0">
              <span :class="gameState.profit > 0 ? 'win' : 'lose'">
                {{ gameState.profit > 0 ? '+' : '' }}{{ gameState.profit }}$
              </span>
            </div>
            <div class="result-info" v-if="gameState.is_blackjack">
              ⭐ Blackjack!
            </div>
            <div class="result-info" v-if="gameState.is_player_bust">
              💥 爆牌了！
            </div>
            <div class="result-info" v-if="gameState.is_dealer_bust">
              💥 庄家爆牌！
            </div>
          </div>
          <el-button 
            type="primary" 
            size="large"
            @click="resetGame"
            class="new-game-btn"
          >
            再来一局
          </el-button>
        </div>
      </div>

      <!-- 下注界面 -->
      <div class="betting-area" v-else>
        <div class="betting-title">选择下注金额</div>
        <div class="bet-options">
          <div 
            v-for="option in config.bet_options" 
            :key="option"
            class="bet-option"
            :class="{ selected: selectedBet === option, disabled: userBalance < option }"
            @click="selectBet(option)"
          >
            <div class="bet-amount">{{ option }}$</div>
            <div class="bet-chips">🪙</div>
          </div>
        </div>
        
        <!-- 自定义下注 -->
        <div class="custom-bet">
          <el-input
            v-model.number="customBet"
            type="number"
            :min="config.min_bet"
            :max="config.max_bet"
            placeholder="自定义金额"
            size="large"
          >
            <template #append>$</template>
          </el-input>
        </div>

        <div class="bet-info-text">
          <div>最小下注: {{ config.min_bet }}$</div>
          <div>最大下注: {{ config.max_bet }}$</div>
          <div class="payout-info">
            <span>普通获胜: 1:{{ config.payout_normal }}</span>
            <span>Blackjack: 1:{{ config.payout_blackjack }}</span>
          </div>
        </div>

        <el-button 
          type="primary" 
          size="large"
          @click="startNewGame"
          :loading="loading"
          :disabled="!selectedBet || userBalance < selectedBet"
          class="start-btn"
        >
          开始游戏
        </el-button>
      </div>

    </div>

    <!-- 规则弹窗 -->
    <el-dialog
      v-model="showRules"
      title="🎰 21点游戏规则"
      width="600px"
      class="dark-gold-dialog"
    >
      <div class="rules-content">
        <h3>游戏目标</h3>
        <p>让手牌点数尽可能接近21点但不超过，比庄家更接近21点就赢了。</p>

        <h3>牌面点数</h3>
        <ul>
          <li>数字牌 (2-10): 按牌面点数计算</li>
          <li>人头牌 (J/Q/K): 都算10点</li>
          <li>A牌: 可以算1点或11点（自动选择最有利的）</li>
        </ul>

        <h3>游戏流程</h3>
        <ol>
          <li>选择下注金额</li>
          <li>你和庄家各发2张牌（庄家1张暗牌）</li>
          <li>你可以选择：
            <ul>
              <li>要牌(Hit): 再拿一张牌</li>
              <li>停牌(Stand): 不再要牌</li>
            </ul>
          </li>
          <li>如果点数超过21，爆牌输了</li>
          <li>停牌后，庄家自动打牌（小于17必须要牌）</li>
          <li>比点数，更接近21的一方获胜</li>
        </ol>

        <h3>特殊规则</h3>
        <ul>
          <li><strong>Blackjack</strong>: 前两张牌就是21点，赔率1.5倍！</li>
          <li><strong>平局</strong>: 双方点数相同，退还下注</li>
          <li><strong>爆牌</strong>: 超过21点，直接输掉</li>
        </ul>

        <h3>赔率</h3>
        <ul>
          <li>普通获胜: 1:1（下注100$，赢100$）</li>
          <li>Blackjack: 1:1.5（下注100$，赢150$）</li>
        </ul>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { QuestionFilled } from '@element-plus/icons-vue'
import { getGameConfig, startGame, playerAction, getUserStats } from '@/api/blackjack'
import { useDashboardStore } from '@/stores/dashboard'
import { useUserStore } from '@/stores/user'

const dashboardStore = useDashboardStore()
const userStore = useUserStore()
const userBalance = computed(() => userStore.balance || 0)

// 游戏配置
const config = ref({
  enabled: true,
  bet_options: [10, 50, 100, 200, 500],
  min_bet: 10,
  max_bet: 500,
  payout_normal: 1.0,
  payout_blackjack: 1.5
})

// 游戏状态
const gameStarted = ref(false)
const loading = ref(false)
const selectedBet = ref(null)
const customBet = ref(null)
const currentBet = ref(0)
const showRules = ref(false)

const gameState = ref({
  player_hand: [],
  dealer_hand: [],
  player_points: 0,
  dealer_points: null,
  status: 'betting',
  result: null,
  payout: null,
  profit: null,
  is_blackjack: false,
  is_player_bust: false,
  is_dealer_bust: false,
  deck: null,
  dealer_hidden_card: null
})

// 统计数据
const stats = ref(null)

// 加载配置和统计
onMounted(async () => {
  // 确保加载用户数据
  await dashboardStore.loadDashboard()
  await loadConfig()
  await loadStats()
})

const loadConfig = async () => {
  try {
    const response = await getGameConfig()
    config.value = response
  } catch (error) {
    console.error('加载配置失败', error)
  }
}

const loadStats = async () => {
  try {
    const response = await getUserStats()
    stats.value = response
  } catch (error) {
    console.error('加载统计失败', error)
  }
}

// 选择下注金额
const selectBet = (amount) => {
  if (userBalance.value < amount) {
    ElMessage.warning('余额不足')
    return
  }
  selectedBet.value = amount
  customBet.value = null
}

// 开始新游戏
const startNewGame = async () => {
  const bet = customBet.value || selectedBet.value
  
  if (!bet) {
    ElMessage.warning('请选择下注金额')
    return
  }

  if (bet < config.value.min_bet || bet > config.value.max_bet) {
    ElMessage.warning(`下注金额必须在 ${config.value.min_bet}-${config.value.max_bet}$ 之间`)
    return
  }

  if (userBalance.value < bet) {
    ElMessage.warning('余额不足')
    return
  }

  loading.value = true
  try {
    const response = await startGame(bet)
    gameState.value = response
    currentBet.value = bet
    gameStarted.value = true

    // 更新余额
    await dashboardStore.loadDashboard()

    // 检查是否直接结束（Blackjack）
    if (response.status === 'game_over') {
      await loadStats()
      showResult(response)
    }
  } catch (error) {
    const detail = error.response?.data?.detail
    ElMessage.error(detail || '开始游戏失败')
  } finally {
    loading.value = false
  }
}

// 要牌
const handleHit = async () => {
  loading.value = true
  try {
    const response = await playerAction('hit', {
      ...gameState.value,
      bet: currentBet.value
    })
    gameState.value = response

    if (response.status === 'game_over') {
      // 游戏结束
      await dashboardStore.loadDashboard()
      await loadStats()
      showResult(response)
    }
  } catch (error) {
    const detail = error.response?.data?.detail
    ElMessage.error(detail || '操作失败')
  } finally {
    loading.value = false
  }
}

// 停牌
const handleStand = async () => {
  loading.value = true
  try {
    const response = await playerAction('stand', {
      ...gameState.value,
      bet: currentBet.value
    })
    gameState.value = response

    // 游戏结束
    await dashboardStore.loadDashboard()
    await loadStats()
    showResult(response)
  } catch (error) {
    const detail = error.response?.data?.detail
    ElMessage.error(detail || '操作失败')
  } finally {
    loading.value = false
  }
}

// 显示结果提示
const showResult = (response) => {
  setTimeout(() => {
    if (response.result === 'win') {
      if (response.is_blackjack) {
        ElMessage.success({
          message: `🎉 Blackjack! 赢得 ${response.profit}$`,
          duration: 3000
        })
      } else {
        ElMessage.success({
          message: `🎉 你赢了！赢得 ${response.profit}$`,
          duration: 3000
        })
      }
    } else if (response.result === 'lose') {
      if (response.is_player_bust) {
        ElMessage.warning({
          message: `💥 爆牌了！输了 ${Math.abs(response.profit)}$`,
          duration: 3000
        })
      } else {
        ElMessage.warning({
          message: `😢 输了 ${Math.abs(response.profit)}$`,
          duration: 3000
        })
      }
    } else {
      ElMessage.info({
        message: '🤝 平局！退还下注',
        duration: 3000
      })
    }
  }, 500)
}

// 重置游戏
const resetGame = () => {
  gameStarted.value = false
  selectedBet.value = null
  customBet.value = null
  currentBet.value = 0
  gameState.value = {
    player_hand: [],
    dealer_hand: [],
    player_points: 0,
    dealer_points: null,
    status: 'betting',
    result: null,
    payout: null,
    profit: null,
    is_blackjack: false,
    is_player_bust: false,
    is_dealer_bust: false,
    deck: null,
    dealer_hidden_card: null
  }
}
</script>

<style scoped>
.blackjack-game {
  width: 100%;
  min-height: calc(100vh - 64px);
  padding: 20px;
  position: relative;
}

/* 背景层（固定在视口） */
.blackjack-game::before {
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
.blackjack-game::after {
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

.game-container {
  position: relative;
  z-index: 1;
  max-width: 1200px;
  margin: 0 auto;
}

/* 标题栏和统计 */
.game-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
  padding: 20px 30px;
  background: rgba(255, 255, 255, 0.03);
  border-radius: 16px;
  backdrop-filter: blur(20px);
  border: 1px solid rgba(212, 175, 55, 0.2);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}

.header-left {
  display: flex;
  align-items: center;
  gap: 16px;
}

.game-header h2 {
  font-size: 28px;
  font-weight: 800;
  margin: 0;
  background: linear-gradient(135deg, #ffeaa0, #d4af37);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-shadow: 0 0 30px rgba(212, 175, 55, 0.5);
  letter-spacing: 2px;
}

.rules-btn {
  color: rgba(255, 255, 255, 0.7) !important;
  font-size: 14px;
  transition: all 0.3s;
}

.rules-btn:hover {
  color: #ffd700 !important;
  transform: translateY(-2px);
}

.rules-btn .el-icon {
  margin-right: 4px;
}

/* 统计信息（内联） */
.stats-inline {
  display: flex;
  align-items: center;
  gap: 12px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 12px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 8px;
  backdrop-filter: blur(10px);
  transition: all 0.3s;
}

.stat-item:hover {
  background: rgba(255, 255, 255, 0.08);
  transform: translateY(-2px);
}

.stat-divider {
  width: 1px;
  height: 20px;
  background: rgba(212, 175, 55, 0.3);
}

.stat-icon {
  font-size: 20px;
}

.stat-text {
  color: #fff;
  font-size: 14px;
  font-weight: 500;
}

.stat-text.profit {
  color: #10b981;
}

.stat-text.loss {
  color: #ef4444;
}

/* 游戏区域 */
.game-area {
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.05) 0%,
    rgba(255, 255, 255, 0.02) 100%
  );
  border-radius: 20px;
  padding: 30px;
  backdrop-filter: blur(20px);
  border: 1px solid rgba(212, 175, 55, 0.2);
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.4),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.dealer-area {
  margin-bottom: 20px;
}

.player-area {
  margin-bottom: 20px;
}

.player-label {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
  font-size: 16px;
  color: #fff;
}

.label-icon {
  font-size: 24px;
}

.points {
  margin-left: auto;
  font-size: 20px;
  font-weight: bold;
  color: #ffd700;
}

.points.hidden {
  color: rgba(255, 255, 255, 0.3);
}

/* 卡牌 */
.cards {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.card {
  position: relative;
  width: 100px;
  height: 140px;
  background: linear-gradient(to bottom, 
    #e8dcc8 0%,
    #f0e5d3 20%,
    #f5eadb 50%,
    #f0e5d3 80%,
    #e8dcc8 100%
  );
  border-radius: 8px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-size: 48px;
  box-shadow: 
    0 4px 12px rgba(0, 0, 0, 0.35),
    0 1px 3px rgba(0, 0, 0, 0.25),
    inset 0 0 0 3px #c9a961,
    inset 0 0 0 5px #e8dcc8,
    inset 0 0 0 8px #c9a961;
  border: 2px solid #8b7355;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
  overflow: hidden;
}

.card::before {
  content: '';
  position: absolute;
  inset: 10px;
  border: 1px solid rgba(201, 169, 97, 0.4);
  border-radius: 4px;
  pointer-events: none;
}

.card::after {
  content: '';
  position: absolute;
  top: 12px;
  left: 8px;
  right: 8px;
  bottom: 12px;
  background: 
    linear-gradient(to bottom, 
      rgba(232, 220, 200, 0.3) 0%,
      transparent 30%,
      transparent 70%,
      rgba(232, 220, 200, 0.3) 100%
    );
  border-radius: 4px;
  pointer-events: none;
}

.card:hover {
  transform: translateY(-8px) scale(1.05);
  box-shadow: 
    0 12px 32px rgba(201, 169, 97, 0.5),
    0 4px 16px rgba(0, 0, 0, 0.35),
    inset 0 0 0 3px #d4af37,
    inset 0 0 0 5px #e8dcc8,
    inset 0 0 0 8px #d4af37;
  border-color: #6b5644;
}

.card-value {
  position: relative;
  z-index: 1;
  color: #2c2c2c;
  text-shadow: 
    0 1px 1px rgba(255, 255, 255, 0.5),
    0 0 1px rgba(0, 0, 0, 0.2);
  font-weight: 700;
  letter-spacing: -2px;
}

.card.hidden {
  background: 
    repeating-linear-gradient(
      45deg,
      #8b4513 0px,
      #8b4513 10px,
      #654321 10px,
      #654321 20px
    ),
    linear-gradient(to bottom,
      #5d3a1a 0%,
      #4a2c13 50%,
      #3d1f0d 100%
    );
  color: #d4af37;
  border: 2px solid #8b7355;
  box-shadow: 
    0 4px 12px rgba(0, 0, 0, 0.4),
    0 1px 3px rgba(0, 0, 0, 0.3),
    inset 0 0 0 3px #d4af37,
    inset 0 0 0 4px #5d3a1a,
    inset 0 0 0 8px #d4af37;
}

.card.hidden::before {
  border-color: rgba(212, 175, 55, 0.5);
}

.card.hidden::after {
  background: radial-gradient(
    circle at 50% 50%,
    rgba(212, 175, 55, 0.15) 0%,
    transparent 60%
  );
}

.card.hidden .card-value {
  font-size: 56px;
  animation: cardPulse 2s ease-in-out infinite;
  text-shadow: 
    0 0 10px rgba(212, 175, 55, 0.8),
    0 0 20px rgba(212, 175, 55, 0.5),
    0 2px 4px rgba(0, 0, 0, 0.5);
}

@keyframes cardPulse {
  0%, 100% {
    text-shadow: 
      0 0 10px rgba(212, 175, 55, 0.8),
      0 0 20px rgba(212, 175, 55, 0.5),
      0 2px 4px rgba(0, 0, 0, 0.5);
  }
  50% {
    text-shadow: 
      0 0 20px rgba(255, 215, 0, 1),
      0 0 40px rgba(212, 175, 55, 0.8),
      0 0 60px rgba(212, 175, 55, 0.4),
      0 2px 4px rgba(0, 0, 0, 0.5);
  }
}

.player-card {
  animation: dealCard 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes dealCard {
  0% {
    transform: translateY(-100px) translateX(-50px) rotate(-180deg) scale(0.3);
    opacity: 0;
  }
  60% {
    opacity: 1;
  }
  100% {
    transform: translateY(0) translateX(0) rotate(0deg) scale(1);
    opacity: 1;
  }
}

/* VS区域 */
.vs-area {
  text-align: center;
  margin: 15px 0;
}

.vs-icon {
  font-size: 24px;
  margin-bottom: 6px;
}

.bet-info {
  font-size: 18px;
  color: #ffd700;
  font-weight: bold;
}

/* 操作按钮 */
.actions {
  display: flex;
  gap: 15px;
  justify-content: center;
  margin-top: 20px;
}

/* 结果区域 */
.result-area {
  text-align: center;
  margin-top: 20px;
}

.result-card {
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.08) 0%,
    rgba(255, 255, 255, 0.04) 100%
  );
  border-radius: 16px;
  padding: 30px;
  margin-bottom: 20px;
  backdrop-filter: blur(20px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
}

.result-card.win {
  border: 2px solid #10b981;
  box-shadow: 0 0 20px rgba(16, 185, 129, 0.3);
}

.result-card.lose {
  border: 2px solid #ef4444;
  box-shadow: 0 0 20px rgba(239, 68, 68, 0.3);
}

.result-card.tie {
  border: 2px solid #6b7280;
}

.result-icon {
  font-size: 56px;
  margin-bottom: 12px;
}

.result-title {
  font-size: 32px;
  font-weight: bold;
  color: #fff;
  margin-bottom: 12px;
}

.result-amount {
  font-size: 36px;
  font-weight: bold;
  margin-bottom: 8px;
}

.result-amount .win {
  color: #10b981;
}

.result-amount .lose {
  color: #ef4444;
}

.result-info {
  font-size: 16px;
  color: #ffd700;
  margin-top: 10px;
}

.new-game-btn {
  min-width: 200px;
}

/* 下注界面 */
.betting-area {
  background: linear-gradient(
    135deg,
    rgba(255, 255, 255, 0.05) 0%,
    rgba(255, 255, 255, 0.02) 100%
  );
  border-radius: 20px;
  padding: 40px 30px;
  backdrop-filter: blur(20px);
  border: 1px solid rgba(212, 175, 55, 0.2);
  box-shadow: 
    0 8px 32px rgba(0, 0, 0, 0.4),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
  text-align: center;
}

.betting-title {
  font-size: 24px;
  font-weight: 800;
  margin-bottom: 30px;
  background: linear-gradient(135deg, #ffeaa0, #d4af37);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: 2px;
  text-shadow: 0 0 30px rgba(212, 175, 55, 0.5);
}

.bet-options {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
  margin-bottom: 24px;
}

.bet-option {
  position: relative;
  width: 110px;
  height: 110px;
  background: linear-gradient(135deg, 
    #d4af37 0%,
    #f4e5c1 25%,
    #d4af37 50%,
    #aa8c2d 75%,
    #d4af37 100%
  );
  border-radius: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  border: 4px solid #ffd700;
  box-shadow: 
    0 8px 24px rgba(212, 175, 55, 0.4),
    0 4px 12px rgba(0, 0, 0, 0.3),
    inset 0 2px 8px rgba(255, 255, 255, 0.3),
    inset 0 -2px 8px rgba(0, 0, 0, 0.2);
  overflow: hidden;
}

.bet-option::before {
  content: '';
  position: absolute;
  inset: 8px;
  border-radius: 50%;
  border: 2px dashed rgba(255, 255, 255, 0.3);
}

.bet-option::after {
  content: '';
  position: absolute;
  inset: 0;
  background: radial-gradient(
    circle at 30% 30%,
    rgba(255, 255, 255, 0.4) 0%,
    transparent 60%
  );
  border-radius: 50%;
}

.bet-option:hover:not(.disabled) {
  transform: translateY(-8px) scale(1.1) rotate(5deg);
  box-shadow: 
    0 16px 40px rgba(212, 175, 55, 0.6),
    0 8px 20px rgba(0, 0, 0, 0.4),
    inset 0 2px 12px rgba(255, 255, 255, 0.4),
    inset 0 -2px 12px rgba(0, 0, 0, 0.3);
  border-color: #ffed4e;
}

.bet-option.selected {
  border-color: #ffd700;
  border-width: 5px;
  box-shadow: 
    0 0 0 3px rgba(255, 215, 0, 0.5),
    0 0 40px rgba(255, 215, 0, 0.8),
    0 8px 24px rgba(212, 175, 55, 0.5),
    inset 0 2px 12px rgba(255, 255, 255, 0.5);
  animation: chipGlow 1.5s ease-in-out infinite;
}

@keyframes chipGlow {
  0%, 100% {
    box-shadow: 
      0 0 0 3px rgba(255, 215, 0, 0.5),
      0 0 40px rgba(255, 215, 0, 0.8),
      0 8px 24px rgba(212, 175, 55, 0.5),
      inset 0 2px 12px rgba(255, 255, 255, 0.5);
  }
  50% {
    box-shadow: 
      0 0 0 5px rgba(255, 215, 0, 0.7),
      0 0 60px rgba(255, 215, 0, 1),
      0 12px 32px rgba(212, 175, 55, 0.7),
      inset 0 2px 16px rgba(255, 255, 255, 0.6);
  }
}

.bet-option.disabled {
  opacity: 0.3;
  cursor: not-allowed;
  filter: grayscale(0.5);
}

.bet-amount {
  position: relative;
  z-index: 2;
  font-size: 32px;
  font-weight: 900;
  color: #1a1a2e;
  margin-bottom: 4px;
  text-shadow: 
    0 1px 2px rgba(255, 255, 255, 0.8),
    0 2px 4px rgba(0, 0, 0, 0.3);
  letter-spacing: 1px;
}

.bet-chips {
  position: relative;
  z-index: 2;
  font-size: 28px;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
}

.custom-bet {
  max-width: 300px;
  margin: 0 auto 30px;
}

.bet-info-text {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  margin-bottom: 30px;
  line-height: 1.8;
}

.payout-info {
  display: flex;
  gap: 20px;
  justify-content: center;
  margin-top: 10px;
  color: #ffd700;
}

.start-btn {
  min-width: 200px;
  height: 50px;
  font-size: 18px;
}

/* 规则弹窗样式覆盖 */
:deep(.el-dialog) {
  background: linear-gradient(
    135deg,
    rgba(26, 26, 46, 0.98) 0%,
    rgba(22, 33, 62, 0.98) 100%
  );
  border: 1px solid rgba(212, 175, 55, 0.3);
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.8);
}

:deep(.el-dialog__header) {
  border-bottom: 1px solid rgba(212, 175, 55, 0.2);
  padding: 20px;
}

:deep(.el-dialog__title) {
  font-size: 24px;
  font-weight: 800;
  background: linear-gradient(135deg, #ffeaa0, #d4af37);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

:deep(.el-dialog__body) {
  padding: 30px;
}

.rules-content {
  color: rgba(255, 255, 255, 0.9);
  line-height: 1.8;
}

.rules-content h3 {
  color: #ffd700;
  margin-top: 24px;
  margin-bottom: 12px;
  font-size: 18px;
  font-weight: 700;
  text-shadow: 0 0 10px rgba(212, 175, 55, 0.3);
}

.rules-content p {
  color: rgba(255, 255, 255, 0.85);
  margin-bottom: 12px;
}

.rules-content ul,
.rules-content ol {
  text-align: left;
  padding-left: 24px;
  color: rgba(255, 255, 255, 0.8);
}

.rules-content li {
  margin-bottom: 10px;
  line-height: 1.6;
}

.rules-content li strong {
  color: #ffeaa0;
  font-weight: 600;
}

.rules-content ul ul {
  margin-top: 8px;
  padding-left: 20px;
}

/* 响应式 */
@media (max-width: 768px) {
  .game-header h2 {
    font-size: 24px;
  }

  .bet-options {
    gap: 10px;
  }

  .bet-option {
    width: 90px;
    height: 90px;
  }

  .bet-amount {
    font-size: 22px;
  }

  .card {
    width: 60px;
    height: 84px;
    font-size: 28px;
  }
}
</style>
