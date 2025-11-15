<template>
  <div class="blackjack-game" @click="handleUserInteraction">
    <!-- 粒子特效画布 -->
    <canvas ref="particleCanvas" class="particle-canvas"></canvas>
    
    <div class="game-container">
      <!-- 标题栏和统计 -->
      <div class="game-header">
        <div class="header-left">
          <h2>⚔️ 悟道对决</h2>
          <el-button text size="small" @click="showRules = true" class="rules-btn">
            <el-icon><QuestionFilled /></el-icon>
            对决规则
          </el-button>
          
          <!-- 音效控制 -->
          <el-button 
            text 
            size="small" 
            @click="toggleSound" 
            class="sound-btn"
          >
            <el-icon>
              <component :is="audioEnabled ? 'VideoPause' : 'VideoPlay'" />
            </el-icon>
            {{ audioEnabled ? '音效:开' : '音效:关' }}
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
          <div class="stat-item streak-item" v-if="stats.current_win_streak > 0">
            <span class="stat-icon fire-icon">🔥</span>
            <span class="stat-text streak-text">{{ stats.current_win_streak }}连胜</span>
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
            <span 
              class="points" 
              v-if="gameState.dealer_points !== null"
              :key="gameState.dealer_points"
            >
              <span class="points-number">{{ gameState.dealer_points }}</span>点
            </span>
            <span class="points hidden" v-else>?</span>
          </div>
          <div class="cards">
            <div 
              v-for="(card, index) in gameState.dealer_hand" 
              :key="'dealer-' + index"
              class="card-wrapper"
              :style="{ animationDelay: `${index * 0.15}s` }"
            >
              <div 
                class="card"
                :class="{ 
                  hidden: card.display === '🂠',
                  'card-flip': shouldFlipDealerCard(index)
                }"
              >
                <div class="card-front">
                  <span class="card-value">{{ card.display }}</span>
                </div>
                <div class="card-back">
                  <span class="card-back-pattern">🂠</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 对战区域 -->
        <div class="vs-area">
          <div class="vs-icon">⚔️</div>
          <div class="bet-info">投入: {{ currentBet }} 灵石</div>
          
          <!-- 牌阵状态 -->
          <div class="shoe-status" v-if="gameState.shoe_status">
            <span class="shoe-icon">🎴</span>
            <span class="shoe-text">
              剩余: {{ gameState.shoe_status.remaining_cards }}/{{ gameState.shoe_status.total_cards }} 
              ({{ gameState.shoe_status.percentage_remaining }}%)
            </span>
            <span class="shuffle-warning" v-if="gameState.shoe_status.will_reshuffle_soon">
              ⚠️ 即将洗牌
            </span>
          </div>
          
          <!-- 连胜奖励提示 -->
          <div class="streak-bonus-tip" v-if="currentStreakBonus > 0">
            <span class="bonus-icon">🎁</span>
            <span class="bonus-text">连胜奖励: +{{ currentStreakBonus }} 灵石</span>
          </div>
        </div>

        <!-- 修士区域 -->
        <div class="player-area">
          <div class="player-label">
            <span class="label-icon">🧑</span>
            <span class="label-text">你的手牌</span>
            <span 
              class="points"
              :key="gameState.player_points"
            >
              <span class="points-number">{{ gameState.player_points }}</span>点
            </span>
            
            <!-- 走火入魔提示 -->
            <span class="bust-warning" v-if="gameState.player_points > 21">
              💥 走火入魔！
            </span>
          </div>
          <div class="cards">
            <div 
              v-for="(card, index) in gameState.player_hand" 
              :key="'player-' + index"
              class="card-wrapper player-card-wrapper"
              :style="{ animationDelay: `${index * 0.1}s` }"
            >
              <div class="card player-card">
                <div class="card-front">
                  <span class="card-value">{{ card.display }}</span>
                </div>
              </div>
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
            class="action-btn hit-btn"
          >
            <span class="btn-icon">👆</span>
            抽牌
          </el-button>
          <el-button 
            type="warning" 
            size="large"
            @click="handleStand"
            :loading="loading"
            class="action-btn stand-btn"
          >
            <span class="btn-icon">✋</span>
            停止
          </el-button>
          <el-button 
            type="info" 
            size="large"
            @click="handleSurrender"
            :loading="loading"
            :disabled="gameState.player_hand.length > 2"
            class="action-btn surrender-btn"
            v-if="gameState.player_hand.length === 2"
          >
            <span class="btn-icon">🏳️</span>
            退出 (返还一半)
          </el-button>
        </div>

        <!-- 结果显示 -->
        <div class="result-area" v-if="gameState.status === 'game_over'">
          <div 
            class="result-card" 
            :class="[gameState.result, { 'surrender': gameState.result === 'surrender' }]"
            ref="resultCard"
          >
            <div class="result-icon-wrapper">
              <span class="result-icon" v-if="gameState.result === 'win'">🎉</span>
              <span class="result-icon" v-else-if="gameState.result === 'surrender'">🏳️</span>
              <span class="result-icon" v-else-if="gameState.result === 'lose'">😢</span>
              <span class="result-icon" v-else>🤝</span>
            </div>
            
            <div class="result-title">
              <span v-if="gameState.result === 'win'">悟道成功！</span>
              <span v-else-if="gameState.result === 'surrender'">中途退出！</span>
              <span v-else-if="gameState.result === 'lose'">你输了！</span>
              <span v-else>平局！</span>
            </div>
            
            <div class="result-amount" v-if="gameState.profit !== 0">
              <span :class="gameState.profit > 0 ? 'win' : 'lose'">
                {{ gameState.profit > 0 ? '+' : '' }}{{ gameState.profit }}$
              </span>
            </div>
            
            <div class="result-details">
              <div class="result-info" v-if="gameState.is_blackjack">
                ⭐ Blackjack!
              </div>
              <div class="result-info" v-if="gameState.is_surrender" style="color: #909399; font-weight: 700;">
                🏳️ 退出返还一半灵石
              </div>
              <div class="result-info" v-if="gameState.is_tie_win" style="color: #10b981; font-weight: 700;">
                🤝 灵力相同，道心更胜！
              </div>
              <div class="result-info" v-if="gameState.is_player_bust">
                💥 走火入魔！
              </div>
              <div class="result-info" v-if="gameState.is_dealer_bust">
                💥 对手走火入魔！
              </div>
              <div class="result-info streak-bonus" v-if="gameState.streak_bonus > 0">
                🎁 连胜奖励: +{{ gameState.streak_bonus }} 灵石
              </div>
              <div class="result-info current-streak" v-if="gameState.current_streak > 1">
                🔥 当前{{ gameState.current_streak }}连胜！
              </div>
            </div>
          </div>
          
          <el-button 
            type="primary" 
            size="large"
            @click="resetGame"
            class="new-game-btn"
          >
            <span class="btn-icon">🎮</span>
            再来一局
          </el-button>
        </div>
      </div>

      <!-- 下注界面 -->
      <div class="betting-area" v-else>
        <div class="betting-title">选择灵石数量</div>
        <div class="bet-options">
          <div 
            v-for="option in config.bet_options" 
            :key="option"
            class="bet-option"
            :class="{ 
              selected: selectedBet === option, 
              disabled: userBalance < option 
            }"
            @click="selectBet(option)"
          >
            <div class="bet-amount">{{ option }}</div>
            <div class="bet-chips">🪙</div>
          </div>
        </div>
        


        <div class="bet-info-text">
          <div>最少: {{ config.min_bet }} 灵石 | 最多: {{ config.max_bet }} 灵石</div>
          <div class="payout-info">
            <span>普通胜利: 1:{{ config.payout_normal }}</span>
            <span>完美悟道: 1:{{ config.payout_blackjack }}</span>
          </div>
          <div class="streak-info" v-if="stats && stats.current_win_streak > 0">
            <span class="fire-emoji">🔥</span>
            当前{{ stats.current_win_streak }}连胜，本局获胜额外奖励{{ (stats.current_win_streak - 1) * 10 }}%！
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
          <span class="btn-icon">⚔️</span>
          开始对决
        </el-button>
      </div>

    </div>

    <!-- 规则弹窗 -->
    <el-dialog
      v-model="showRules"
      title="⚔️ 悟道对决规则"
      width="600px"
    >
      <div class="rules-content">
        <h3>🎯 对决目标</h3>
        <p>让灵力点数尽可能接近21但不超过，比对手更接近21就能悟道成功。</p>

        <h3>🎴 真实牌阵模式</h3>
        <p style="color: #ffd700;">本游戏采用真实修仙规则，使用<strong>6副灵牌（312张）</strong>混合的牌阵：</p>
        <ul>
          <li>所有对决共享同一个牌阵，灵牌会被持续消耗</li>
          <li>当剩余牌少于25%时，系统会自动重新洗牌</li>
          <li>可以实时查看剩余牌数和百分比</li>
        </ul>

        <h3>🃏 牌面点数</h3>
        <ul>
          <li>数字牌 (2-10): 按牌面点数计算</li>
          <li>人头牌 (J/Q/K): 都算10点</li>
          <li>A牌: 可以算1点或11点（自动选择最有利的）</li>
        </ul>

        <h3>🎮 游戏流程</h3>
        <ol>
          <li>选择灵石数量</li>
          <li>你和对手各获得2张灵牌（对手1张暗牌）</li>
          <li>你可以选择：
            <ul>
              <li><strong>抽牌</strong>: 再抽一张灵牌</li>
              <li><strong>停止</strong>: 不再抽牌</li>
              <li><strong>退出</strong>: 中途退出，返还一半灵石（仅前两张牌时可用）</li>
            </ul>
          </li>
          <li>如果点数超过21，走火入魔败北</li>
          <li>停止后，对手自动抽牌（小于17必须抽牌）</li>
          <li>比点数，更接近21的一方获胜</li>
        </ol>

        <h3>✨ 特殊规则</h3>
        <ul>
          <li><strong>完美悟道</strong>: 前两张牌就是21点，获得1.5倍灵石！</li>
          <li><strong>灵力相同</strong>: 双方点数相同，<span style="color: #10b981; font-weight: 700;">修士获胜</span>（有利规则）</li>
          <li><strong>中途退出</strong>: 前两张牌时可选择退出，拿回一半灵石（减少损失）</li>
          <li><strong>走火入魔</strong>: 超过21点，灵力失控直接败北</li>
        </ul>

        <h3>🔥 连胜奖励（新功能）</h3>
        <ul>
          <li>连胜2局: 额外+10%奖金</li>
          <li>连胜3局: 额外+20%奖金</li>
          <li>连胜4局: 额外+30%奖金</li>
          <li>以此类推，最高连胜10局+90%奖金！</li>
        </ul>

        <h3>💰 赔率</h3>
        <ul>
          <li>普通获胜: 1:1（下注100灵石，赢100灵石）</li>
          <li>Blackjack: 1:1.5（下注100灵石，赢150灵石）</li>
          <li>连胜奖励: 基于当前连胜数额外加成</li>
        </ul>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { ElMessage } from 'element-plus'
import { QuestionFilled, VideoPlay, VideoPause } from '@element-plus/icons-vue'
import { getGameConfig, startGame, playerAction, getUserStats } from '@/api/blackjack'
import { useDashboardStore } from '@/stores/dashboard'
import { useUserStore } from '@/stores/user'
import audioManager from '@/utils/audioManager'
import ParticleEffect from '@/utils/particleEffect'

const dashboardStore = useDashboardStore()
const userStore = useUserStore()
const userBalance = computed(() => userStore.balance || 0)

// 音效和特效
const audioEnabled = ref(true)
const particleCanvas = ref(null)
const resultCard = ref(null)
let particleEffect = null

// 游戏配置
const config = ref({
  enabled: true,
  bet_options: [50, 100, 200, 500, 1000],
  min_bet: 50,
  max_bet: 1000,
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
const currentStreakBonus = ref(0)
const dealerCardFlipped = ref(false)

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
  is_surrender: false,
  streak_bonus: 0,
  current_streak: 0,
  is_tie_win: false,
  shoe_status: null,
  dealer_hidden_card: null
})

// 统计数据
const stats = ref(null)

// 判断庄家牌是否需要翻转动画
const shouldFlipDealerCard = (index) => {
  return index === 1 && dealerCardFlipped.value && gameState.value.status === 'game_over'
}

// 加载配置和统计
onMounted(async () => {
  await dashboardStore.loadDashboard()
  await loadConfig()
  await loadStats()
  
  // 初始化粒子特效
  if (particleCanvas.value) {
    particleEffect = new ParticleEffect()
    particleEffect.init(particleCanvas.value)
  }
})

onUnmounted(() => {
  if (particleEffect) {
    particleEffect.destroy()
  }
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

// 用户交互（恢复AudioContext）
const handleUserInteraction = () => {
  audioManager.resume()
}

// 切换音效
const toggleSound = () => {
  audioEnabled.value = !audioEnabled.value
  audioManager.setEnabled(audioEnabled.value)
  audioManager.playClick()
}

// 选择下注金额
const selectBet = (amount) => {
  if (userBalance.value < amount) {
    ElMessage.warning('余额不足')
    return
  }
  selectedBet.value = amount
  customBet.value = null
  audioManager.playClick()
}

// 开始新游戏
const startNewGame = async () => {
  const bet = customBet.value || selectedBet.value
  
  if (!bet) {
    ElMessage.warning('请选择下注金额')
    return
  }

  if (bet < config.value.min_bet || bet > config.value.max_bet) {
    ElMessage.warning(`下注金额必须在 ${config.value.min_bet}-${config.value.max_bet} 灵石之间`)
    return
  }

  if (userBalance.value < bet) {
    ElMessage.warning('余额不足')
    return
  }

  loading.value = true
  dealerCardFlipped.value = false
  
  try {
    const response = await startGame(bet)
    gameState.value = response
    currentBet.value = bet
    gameStarted.value = true
    
    // 计算连胜奖励预估
    if (stats.value && stats.value.current_win_streak > 0) {
      const estimatedBonus = Math.floor(bet * (stats.value.current_win_streak - 1) * 0.1)
      currentStreakBonus.value = estimatedBonus
    } else {
      currentStreakBonus.value = 0
    }

    // 播放发牌音效
    response.player_hand.forEach((_, index) => {
      setTimeout(() => audioManager.playDeal(), index * 150)
    })
    
    await dashboardStore.loadDashboard()

    // 检查是否直接结束（Blackjack）
    if (response.status === 'game_over') {
      await loadStats()
      // 立即显示结果和播放音效特效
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
  audioManager.playClick()
  loading.value = true
  
  try {
    const response = await playerAction('hit', {
      ...gameState.value,
      bet: currentBet.value
    })
    
    // 播放发牌音效
    audioManager.playDeal()
    
    gameState.value = response

    if (response.status === 'game_over') {
      await dashboardStore.loadDashboard()
      await loadStats()
      
      // 翻牌和显示结果
      dealerCardFlipped.value = true
      // 短暂延迟让翻牌动画开始，然后立即播放音效和特效
      setTimeout(() => {
        showResult(response)
      }, 200)
    }
  } catch (error) {
    const detail = error.response?.data?.detail
    ElMessage.error(detail || '操作失败')
  } finally {
    loading.value = false
  }
}

// 投降
const handleSurrender = async () => {
  audioManager.playClick()
  loading.value = true
  dealerCardFlipped.value = true
  
  try {
    const response = await playerAction('surrender', {
      ...gameState.value,
      bet: currentBet.value
    })
    gameState.value = response

    await dashboardStore.loadDashboard()
    await loadStats()
    
    // 短暂延迟后显示结果
    setTimeout(() => {
      showResult(response)
    }, 300)
  } catch (error) {
    const detail = error.response?.data?.detail
    ElMessage.error(detail || '操作失败')
  } finally {
    loading.value = false
  }
}

// 停牌
const handleStand = async () => {
  audioManager.playClick()
  loading.value = true
  dealerCardFlipped.value = true
  
  try {
    // 播放翻牌音效
    setTimeout(() => audioManager.playFlip(), 300)
    
    const response = await playerAction('stand', {
      ...gameState.value,
      bet: currentBet.value
    })
    gameState.value = response

    await dashboardStore.loadDashboard()
    await loadStats()
    
    // 短暂延迟让翻牌动画完成，然后立即播放音效和特效
    setTimeout(() => {
      showResult(response)
    }, 300)
  } catch (error) {
    const detail = error.response?.data?.detail
    ElMessage.error(detail || '操作失败')
  } finally {
    loading.value = false
  }
}

// 显示结果提示和特效
const showResult = (response) => {
  nextTick(() => {
    // 立即播放音效和特效（不等消息）
    if (response.result === 'win') {
      // 播放胜利音效
      if (response.is_blackjack || response.current_streak >= 3) {
        audioManager.playBigWin()
      } else {
        audioManager.playWin()
      }
      
      // 播放粒子特效
      if (resultCard.value && particleEffect) {
        const rect = resultCard.value.getBoundingClientRect()
        const centerX = rect.left + rect.width / 2
        const centerY = rect.top + rect.height / 2
        
        if (response.is_blackjack || response.current_streak >= 3) {
          particleEffect.createBigWinEffect(centerX, centerY)
        } else {
          particleEffect.createWinEffect(centerX, centerY)
        }
      }
      
      // 播放连胜音效（稍微延迟）
      if (response.current_streak >= 2) {
        setTimeout(() => {
          audioManager.playStreak(response.current_streak)
        }, 300)
      }
      
      // 延迟显示消息提示（让用户先看到结果卡片和特效）
      setTimeout(() => {
        if (response.is_blackjack && response.is_tie_win) {
          ElMessage.success({
            message: `🎉 双方Blackjack！按新规则玩家获胜，赢得 ${response.profit} 灵石`,
            duration: 3500
          })
        } else if (response.is_blackjack) {
          ElMessage.success({
            message: `🎉 Blackjack! 赢得 ${response.profit} 灵石`,
            duration: 3000
          })
        } else if (response.is_tie_win) {
          ElMessage.success({
            message: `🎉 点数相同！按新规则玩家获胜，赢得 ${response.profit} 灵石`,
            duration: 3500
          })
        } else if (response.streak_bonus > 0) {
          ElMessage.success({
            message: `🎉 你赢了！赢得 ${response.profit} 灵石 (含连胜奖励${response.streak_bonus} 灵石)`,
            duration: 3000
          })
        } else {
          ElMessage.success({
            message: `🎉 你赢了！赢得 ${response.profit} 灵石`,
            duration: 3000
          })
        }
      }, 800) // 延迟800ms显示消息，让用户先看到结果卡片
      
    } else if (response.result === 'surrender') {
      // 投降
      audioManager.playLose()
      
      setTimeout(() => {
        ElMessage.info({
          message: `🏳️ 投降！拿回一半赌注 ${response.payout} 灵石（输掉 ${Math.abs(response.profit)} 灵石）`,
          duration: 3500
        })
      }, 800)
      
    } else if (response.result === 'tie') {
      // 平局（实际上按新规则已经改为win，这里是兼容旧数据）
      setTimeout(() => {
        ElMessage.info({
          message: '🤝 平局！按新规则玩家获胜，赢得 ' + response.profit + '$',
          duration: 3000
        })
      }, 800)
    } else if (response.result === 'lose') {
      // 播放失败音效
      if (response.is_player_bust) {
        audioManager.playBust()
      } else {
        audioManager.playLose()
      }
      
      // 延迟显示消息
      setTimeout(() => {
        if (response.is_player_bust) {
          ElMessage.warning({
            message: `💥 走火入魔！损失 ${Math.abs(response.profit)} 灵石`,
            duration: 3000
          })
        } else {
          ElMessage.warning({
            message: `😢 输了 ${Math.abs(response.profit)} 灵石`,
            duration: 3000
          })
        }
      }, 800)
    } else {
      setTimeout(() => {
        ElMessage.info({
          message: '🤝 平局！退还下注',
          duration: 3000
        })
      }, 800)
    }
  })
}

// 重置游戏
const resetGame = () => {
  audioManager.playClick()
  gameStarted.value = false
  selectedBet.value = null
  customBet.value = null
  currentBet.value = 0
  currentStreakBonus.value = 0
  dealerCardFlipped.value = false
  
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
    is_surrender: false,
    streak_bonus: 0,
    current_streak: 0,
    is_tie_win: false,
    shoe_status: null,
    dealer_hidden_card: null
  }
  
  // 清空粒子
  if (particleEffect) {
    particleEffect.clear()
  }
}
</script>

<style scoped>
/* 基础布局 */
.blackjack-game {
  width: 100%;
  min-height: calc(100vh - 64px);
  padding: 20px;
  position: relative;
  overflow: hidden;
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

.particle-canvas {
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 999;
}

.game-container {
  position: relative;
  z-index: 1;
  max-width: 1200px;
  margin: 0 auto;
}

/* 标题栏 */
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

.rules-btn, .sound-btn {
  color: rgba(255, 255, 255, 0.7) !important;
  font-size: 14px;
  transition: all 0.3s;
}

.rules-btn:hover, .sound-btn:hover {
  color: #ffd700 !important;
  transform: translateY(-2px);
}

/* 统计信息 */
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

.stat-item.streak-item {
  background: linear-gradient(135deg, rgba(255, 100, 50, 0.2), rgba(255, 150, 0, 0.2));
  border: 1px solid rgba(255, 100, 50, 0.4);
  animation: streakPulse 1.5s ease-in-out infinite;
}

@keyframes streakPulse {
  0%, 100% {
    box-shadow: 0 0 10px rgba(255, 100, 50, 0.3);
  }
  50% {
    box-shadow: 0 0 20px rgba(255, 100, 50, 0.6);
  }
}

.fire-icon {
  animation: fire 0.8s ease-in-out infinite alternate;
}

@keyframes fire {
  0% { transform: scale(1) rotate(-5deg); }
  100% { transform: scale(1.2) rotate(5deg); }
}

.streak-text {
  color: #ff6432 !important;
  font-weight: 700;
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

.dealer-area, .player-area {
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
  display: flex;
  align-items: baseline;
  gap: 4px;
}

.points-number {
  display: inline-block;
  animation: pointsChange 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes pointsChange {
  0% {
    transform: scale(0.5);
    opacity: 0;
  }
  50% {
    transform: scale(1.3);
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}

.points.hidden {
  color: rgba(255, 255, 255, 0.3);
}

.bust-warning {
  margin-left: 10px;
  color: #ff4444;
  font-size: 14px;
  font-weight: bold;
  animation: shake 0.5s ease-in-out infinite;
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-3px); }
  75% { transform: translateX(3px); }
}

/* 卡牌容器 */
.cards {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
  perspective: 1000px;
}

.card-wrapper {
  animation: dealCard 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

.player-card-wrapper {
  animation: dealCardPlayer 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) both;
}

@keyframes dealCard {
  0% {
    transform: translateY(-100px) translateX(-50px) rotateY(180deg) scale(0.3);
    opacity: 0;
  }
  60% {
    opacity: 1;
  }
  100% {
    transform: translateY(0) translateX(0) rotateY(0) scale(1);
    opacity: 1;
  }
}

@keyframes dealCardPlayer {
  0% {
    transform: translateY(100px) translateX(50px) rotateY(180deg) scale(0.3);
    opacity: 0;
  }
  60% {
    opacity: 1;
  }
  100% {
    transform: translateY(0) translateX(0) rotateY(0) scale(1);
    opacity: 1;
  }
}

/* 3D卡牌 */
.card {
  position: relative;
  width: 100px;
  height: 140px;
  transform-style: preserve-3d;
  transition: transform 0.6s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: pointer;
}

.card:hover {
  transform: translateY(-8px) scale(1.05) !important;
}

.card-flip {
  animation: flipCard 0.6s ease-in-out forwards;
}

@keyframes flipCard {
  0% {
    transform: rotateY(180deg);
  }
  100% {
    transform: rotateY(0deg);
  }
}

.card-front, .card-back {
  position: absolute;
  width: 100%;
  height: 100%;
  backface-visibility: hidden;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48px;
  border: 2px solid #8b7355;
  box-shadow: 
    0 4px 12px rgba(0, 0, 0, 0.35),
    0 1px 3px rgba(0, 0, 0, 0.25);
}

.card-front {
  background: linear-gradient(to bottom, 
    #e8dcc8 0%,
    #f0e5d3 20%,
    #f5eadb 50%,
    #f0e5d3 80%,
    #e8dcc8 100%
  );
  box-shadow: 
    0 4px 12px rgba(0, 0, 0, 0.35),
    inset 0 0 0 3px #c9a961,
    inset 0 0 0 5px #e8dcc8,
    inset 0 0 0 8px #c9a961;
}

.card-front::before {
  content: '';
  position: absolute;
  inset: 10px;
  border: 1px solid rgba(201, 169, 97, 0.4);
  border-radius: 4px;
  pointer-events: none;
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

.card-back {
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
  transform: rotateY(180deg);
  box-shadow: 
    0 4px 12px rgba(0, 0, 0, 0.4),
    inset 0 0 0 3px #d4af37,
    inset 0 0 0 4px #5d3a1a,
    inset 0 0 0 8px #d4af37;
}

.card-back-pattern {
  font-size: 56px;
  color: #d4af37;
  animation: cardPulse 2s ease-in-out infinite;
  text-shadow: 
    0 0 10px rgba(212, 175, 55, 0.8),
    0 0 20px rgba(212, 175, 55, 0.5);
}

.card.hidden .card-front {
  display: none;
}

@keyframes cardPulse {
  0%, 100% {
    text-shadow: 
      0 0 10px rgba(212, 175, 55, 0.8),
      0 0 20px rgba(212, 175, 55, 0.5);
  }
  50% {
    text-shadow: 
      0 0 20px rgba(255, 215, 0, 1),
      0 0 40px rgba(212, 175, 55, 0.8),
      0 0 60px rgba(212, 175, 55, 0.4);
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

.streak-bonus-tip {
  margin-top: 10px;
  padding: 8px 16px;
  background: linear-gradient(135deg, rgba(255, 100, 50, 0.2), rgba(255, 150, 0, 0.2));
  border: 1px solid rgba(255, 100, 50, 0.4);
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  animation: bonusPulse 1.5s ease-in-out infinite;
}

@keyframes bonusPulse {
  0%, 100% {
    transform: scale(1);
    box-shadow: 0 0 10px rgba(255, 100, 50, 0.3);
  }
  50% {
    transform: scale(1.05);
    box-shadow: 0 0 20px rgba(255, 100, 50, 0.6);
  }
}

.bonus-icon {
  font-size: 18px;
}

.bonus-text {
  color: #ff6432;
  font-weight: 700;
  font-size: 14px;
}

/* 牌堆状态 */
.shoe-status {
  margin-top: 10px;
  padding: 8px 16px;
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(212, 175, 55, 0.3);
  border-radius: 8px;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.shoe-icon {
  font-size: 16px;
}

.shoe-text {
  color: rgba(255, 255, 255, 0.8);
  font-weight: 500;
}

.shuffle-warning {
  color: #ff9800;
  font-weight: 700;
  animation: warningBlink 1s ease-in-out infinite;
}

@keyframes warningBlink {
  0%, 100% {
    opacity: 1;
  }
  50% {
    opacity: 0.5;
  }
}

/* 操作按钮 */
.actions {
  display: flex;
  gap: 15px;
  justify-content: center;
  margin-top: 20px;
}

.action-btn {
  min-width: 150px;
  height: 50px;
  font-size: 16px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.action-btn:hover {
  transform: translateY(-3px) scale(1.05);
}

.action-btn:active {
  transform: translateY(-1px) scale(1.02);
}

.action-btn.surrender-btn {
  background: linear-gradient(135deg, #909399, #757575);
  border: none;
}

.action-btn.surrender-btn:hover {
  background: linear-gradient(135deg, #757575, #606266);
}

.action-btn.surrender-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-icon {
  font-size: 20px;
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
  animation: resultSlideIn 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes resultSlideIn {
  0% {
    transform: scale(0.8) translateY(30px);
    opacity: 0;
  }
  100% {
    transform: scale(1) translateY(0);
    opacity: 1;
  }
}

.result-card.win {
  border: 2px solid #10b981;
  box-shadow: 0 0 30px rgba(16, 185, 129, 0.4);
}

.result-card.lose {
  border: 2px solid #ef4444;
  box-shadow: 0 0 30px rgba(239, 68, 68, 0.4);
}

.result-card.tie {
  border: 2px solid #6b7280;
}

.result-card.surrender {
  border: 2px solid #909399;
  box-shadow: 0 0 20px rgba(144, 147, 153, 0.3);
}

.result-icon-wrapper {
  margin-bottom: 12px;
}

.result-icon {
  font-size: 64px;
  display: inline-block;
  animation: resultIconBounce 0.8s cubic-bezier(0.68, -0.55, 0.265, 1.55);
}

@keyframes resultIconBounce {
  0% {
    transform: scale(0) rotate(-180deg);
    opacity: 0;
  }
  50% {
    transform: scale(1.3) rotate(10deg);
  }
  100% {
    transform: scale(1) rotate(0deg);
    opacity: 1;
  }
}

.result-title {
  font-size: 32px;
  font-weight: bold;
  color: #fff;
  margin-bottom: 12px;
  animation: resultTextSlide 0.5s ease-out 0.2s both;
}

@keyframes resultTextSlide {
  0% {
    transform: translateY(20px);
    opacity: 0;
  }
  100% {
    transform: translateY(0);
    opacity: 1;
  }
}

.result-amount {
  font-size: 36px;
  font-weight: bold;
  margin-bottom: 16px;
  animation: resultAmountPop 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55) 0.3s both;
}

@keyframes resultAmountPop {
  0% {
    transform: scale(0);
  }
  50% {
    transform: scale(1.2);
  }
  100% {
    transform: scale(1);
  }
}

.result-amount .win {
  color: #10b981;
  text-shadow: 0 0 20px rgba(16, 185, 129, 0.6);
}

.result-amount .lose {
  color: #ef4444;
  text-shadow: 0 0 20px rgba(239, 68, 68, 0.6);
}

.result-details {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.result-info {
  font-size: 16px;
  color: #ffd700;
  animation: resultInfoFade 0.5s ease-out 0.5s both;
}

.result-info.streak-bonus {
  color: #ff6432;
  font-weight: 700;
  font-size: 18px;
}

.result-info.current-streak {
  color: #ff6432;
  font-weight: 700;
  font-size: 18px;
  animation: streakBounce 0.8s cubic-bezier(0.68, -0.55, 0.265, 1.55) 0.6s both;
}

@keyframes resultInfoFade {
  0% {
    opacity: 0;
    transform: translateY(10px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes streakBounce {
  0% {
    transform: scale(0);
  }
  50% {
    transform: scale(1.2);
  }
  100% {
    transform: scale(1);
  }
}

.new-game-btn {
  min-width: 200px;
  height: 50px;
  font-size: 18px;
  animation: btnFadeIn 0.5s ease-out 0.8s both;
}

@keyframes btnFadeIn {
  0% {
    opacity: 0;
    transform: translateY(20px);
  }
  100% {
    opacity: 1;
    transform: translateY(0);
  }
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
  color: #ffd700;
  background: linear-gradient(135deg, #ffeaa0, #d4af37);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  letter-spacing: 2px;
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

.bet-option:hover:not(.disabled) {
  transform: translateY(-8px) scale(1.1) rotate(5deg);
  box-shadow: 
    0 16px 40px rgba(212, 175, 55, 0.6),
    inset 0 2px 12px rgba(255, 255, 255, 0.4);
}

.bet-option.selected {
  border-width: 5px;
  box-shadow: 
    0 0 0 3px rgba(255, 215, 0, 0.5),
    0 0 40px rgba(255, 215, 0, 0.8);
  animation: chipGlow 1.5s ease-in-out infinite;
}

@keyframes chipGlow {
  0%, 100% {
    box-shadow: 
      0 0 0 3px rgba(255, 215, 0, 0.5),
      0 0 40px rgba(255, 215, 0, 0.8);
  }
  50% {
    box-shadow: 
      0 0 0 5px rgba(255, 215, 0, 0.7),
      0 0 60px rgba(255, 215, 0, 1);
  }
}

.bet-option.disabled {
  opacity: 0.3;
  cursor: not-allowed;
  filter: grayscale(0.5);
}

.bet-amount {
  font-size: 28px;
  font-weight: 900;
  color: #3d2a1f;
  margin-bottom: 4px;
  text-shadow: 
    0 1px 2px rgba(255, 255, 255, 0.3),
    0 2px 4px rgba(0, 0, 0, 0.3);
  letter-spacing: 1px;
  z-index: 2;
}

.bet-chips {
  font-size: 28px;
  z-index: 2;
}

.custom-bet {
  max-width: 300px;
  margin: 0 auto 30px;
}

.bet-info-text {
  color: rgba(255, 255, 255, 0.7);
  font-size: 14px;
  margin-bottom: 30px;
  line-height: 2;
}

.payout-info {
  display: flex;
  gap: 20px;
  justify-content: center;
  margin-top: 10px;
  color: #ffd700;
}

.streak-info {
  margin-top: 15px;
  padding: 10px 20px;
  background: linear-gradient(135deg, rgba(255, 100, 50, 0.2), rgba(255, 150, 0, 0.2));
  border: 1px solid rgba(255, 100, 50, 0.4);
  border-radius: 8px;
  color: #ff6432;
  font-weight: 700;
  display: inline-block;
  animation: streakInfoPulse 1.5s ease-in-out infinite;
}

@keyframes streakInfoPulse {
  0%, 100% {
    transform: scale(1);
    box-shadow: 0 0 10px rgba(255, 100, 50, 0.3);
  }
  50% {
    transform: scale(1.05);
    box-shadow: 0 0 20px rgba(255, 100, 50, 0.6);
  }
}

.fire-emoji {
  display: inline-block;
  animation: fire 0.8s ease-in-out infinite alternate;
}

.start-btn {
  min-width: 200px;
  height: 50px;
  font-size: 18px;
  font-weight: 700;
}

/* 规则弹窗 */
:deep(.el-dialog) {
  background: linear-gradient(
    135deg,
    rgba(26, 26, 46, 0.98) 0%,
    rgba(22, 33, 62, 0.98) 100%
  );
  border: 1px solid rgba(212, 175, 55, 0.3);
}

:deep(.el-dialog__title) {
  font-size: 24px;
  font-weight: 800;
  background: linear-gradient(135deg, #ffeaa0, #d4af37);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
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
}

.rules-content p {
  color: rgba(255, 255, 255, 0.85);
  margin-bottom: 12px;
}

.rules-content ul, .rules-content ol {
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

/* 响应式 */
@media (max-width: 768px) {
  .blackjack-game {
    padding: 12px;
  }
  
  .game-header {
    flex-direction: column;
    gap: 12px;
    padding: 16px 20px;
  }
  
  .game-header h2 {
    font-size: 22px;
  }
  
  .stats-inline {
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
  }
  
  .stat-item {
    padding: 6px 10px;
    font-size: 12px;
  }
  
  .stat-icon {
    font-size: 16px;
  }
  
  .game-area {
    padding: 20px 16px;
  }
  
  /* 卡牌区域 */
  .dealer-area, .player-area {
    margin-bottom: 16px;
  }
  
  .cards {
    gap: 8px;
    justify-content: center;
  }
  
  .card {
    width: 60px;
    height: 84px;
    font-size: 32px;
  }
  
  .card-value {
    font-size: 32px;
  }
  
  /* VS区域 */
  .vs-area {
    margin: 12px 0;
  }
  
  .bet-info {
    font-size: 16px;
  }
  
  .shoe-status {
    margin-top: 8px;
    padding: 6px 12px;
    font-size: 11px;
    flex-wrap: wrap;
    justify-content: center;
  }
  
  .shoe-icon {
    font-size: 14px;
  }
  
  .shoe-text {
    font-size: 11px;
  }
  
  .streak-bonus-tip {
    margin-top: 8px;
    padding: 6px 12px;
    font-size: 12px;
  }
  
  /* 操作按钮 */
  .actions {
    flex-direction: row;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 16px;
    justify-content: center;
  }
  
  .action-btn {
    flex: 1;
    min-width: 0;
    max-width: 48%;
    height: 44px;
    font-size: 13px;
    padding: 0 8px;
  }
  
  .action-btn.surrender-btn {
    flex: 1 1 100%;
    max-width: 100%;
    margin-top: 4px;
  }
  
  .btn-icon {
    font-size: 16px;
  }
  
  /* 结果区域 */
  .result-card {
    padding: 24px 20px;
  }
  
  .result-icon {
    font-size: 48px;
  }
  
  .result-title {
    font-size: 26px;
  }
  
  .result-amount {
    font-size: 28px;
  }
  
  .result-info {
    font-size: 14px;
  }
  
  .new-game-btn {
    width: 100%;
    min-width: auto;
  }
  
  /* 下注界面 */
  .betting-area {
    padding: 30px 20px;
  }
  
  .betting-title {
    font-size: 20px;
  }
  
  .bet-options {
    gap: 10px;
  }
  
  .bet-option {
    width: 85px;
    height: 85px;
  }
  
  .bet-amount {
    font-size: 24px;
  }
  
  .bet-chips {
    font-size: 24px;
  }
  
  .custom-bet {
    max-width: 100%;
  }
  
  .bet-info-text {
    font-size: 13px;
  }
  
  .start-btn {
    width: 100%;
    min-width: auto;
  }
}
</style>
