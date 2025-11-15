<template>
  <div class="lucky-code-navigation">
    <el-menu
      :default-active="activeRoute"
      mode="horizontal"
      :ellipsis="false"
      @select="handleSelect"
    >
      <el-menu-item index="bet">
        <span class="menu-icon">🎲</span>
        <span class="menu-label">投注</span>
      </el-menu-item>

      <el-menu-item index="results">
        <span class="menu-icon">🎉</span>
        <span class="menu-label">开奖结果</span>
      </el-menu-item>

      <el-menu-item index="my">
        <span class="menu-icon">👤</span>
        <span class="menu-label">个人中心</span>
      </el-menu-item>

      <el-menu-item index="leaderboard">
        <span class="menu-icon">🏆</span>
        <span class="menu-label">排行榜</span>
      </el-menu-item>

      <el-menu-item index="shop">
        <span class="menu-icon">🛒</span>
        <span class="menu-label">商城</span>
      </el-menu-item>

      <el-menu-item v-if="isAdmin" index="admin">
        <span class="menu-icon">⚙️</span>
        <span class="menu-label">管理后台</span>
      </el-menu-item>

      <div class="flex-spacer"></div>

      <!-- 快捷信息 -->
      <div class="quick-info">
        <el-tooltip content="累积大奖池" placement="bottom">
          <div class="jackpot-display" @click="showJackpotDialog = true">
            <span class="label">💰</span>
            <span class="value">{{ formatNumber(jackpotAmount) }} $</span>
          </div>
        </el-tooltip>

        <el-tooltip content="下次开奖" placement="bottom">
          <div class="countdown-display">
            <span class="label">⏰</span>
            <span class="value">{{ countdown }}</span>
          </div>
        </el-tooltip>
      </div>
    </el-menu>

    <!-- 移动端快捷信息（小屏显示） -->
    <div class="quick-info-mobile">
      <div class="jackpot-display" @click="showJackpotDialog = true">
        <span class="label">💰</span>
        <span class="value">{{ formatNumber(jackpotAmount) }} $</span>
      </div>
      <div class="countdown-display">
        <span class="label">⏰</span>
        <span class="value">{{ countdown }}</span>
      </div>
    </div>

    <!-- 累积大奖池详情对话框 -->
    <el-dialog v-model="showJackpotDialog" title="💰 百万累积大奖池" width="500px" class="dark-gold-dialog">
      <div class="jackpot-dialog">
        <div class="jackpot-amount">
          <div class="amount-label">当前累积</div>
          <div class="amount-value">{{ formatNumber(jackpotAmount) }} $</div>
        </div>

        <el-divider />

        <div class="jackpot-info">
          <el-alert
            title="触发条件"
            type="info"
            :closable="false"
          >
            <p>• 仅在<strong>地狱模式</strong>中可触发</p>
            <p>• 需要<strong>精确匹配</strong>全部密码</p>
            <p>• 每期有 40% 的投注额进入累积池</p>
            <p>• 触发后重置为 100,000 $</p>
          </el-alert>
        </div>

        <div class="jackpot-history">
          <h4>历史触发记录</h4>
          <el-empty v-if="!jackpotHistory.length" description="暂无触发记录" />
          <div v-else class="history-list">
            <div v-for="record in jackpotHistory" :key="record.id" class="history-item">
              <span class="username">{{ record.username }}</span>
              <span class="amount">{{ formatNumber(record.amount) }} $</span>
              <span class="time">{{ formatTime(record.time) }}</span>
            </div>
          </div>
        </div>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import { useUserStore } from '@/stores/user';
import { checkAdminPermission } from '@/api/admin';
import api from '@/api';

const router = useRouter();
const route = useRoute();
const userStore = useUserStore();

// 数据
const jackpotAmount = ref(0);
const countdown = ref('--:--:--');
const showJackpotDialog = ref(false);
const jackpotHistory = ref([]);
let countdownTimer = null;

// 计算属性
const activeRoute = computed(() => {
  const path = route.path;
  if (path.includes('/lucky-code/bet')) return 'bet';
  if (path.includes('/lucky-code/results')) return 'results';
  if (path.includes('/lucky-code/my')) return 'my';
  if (path.includes('/lucky-code/leaderboard')) return 'leaderboard';
  if (path.includes('/lucky-code/shop')) return 'shop';
  if (path.includes('/lucky-code/admin')) return 'admin';
  return 'bet';
});

const isAdmin = ref(false);

// 初始化
onMounted(async () => {
  loadJackpotInfo();
  startCountdown();
  
  // 检查管理员权限
  try {
    await checkAdminPermission();
    isAdmin.value = true;
  } catch {
    isAdmin.value = false;
  }
});

onUnmounted(() => {
  if (countdownTimer) {
    clearInterval(countdownTimer);
  }
});

// 加载大奖池信息
const loadJackpotInfo = async () => {
  try {
    const res = await api.luckyCode.getJackpot();
    // 处理不同的响应格式
    if (res.data && res.data.total_amount !== undefined) {
      jackpotAmount.value = res.data.total_amount;
    } else if (res.total_amount !== undefined) {
      jackpotAmount.value = res.total_amount;
    } else {
      jackpotAmount.value = 1000000; // 默认值
    }
  } catch (error) {
    console.error('加载大奖池失败:', error);
    jackpotAmount.value = 1000000; // 默认值
  }
};

// 开始倒计时
const startCountdown = () => {
  const updateCountdown = () => {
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
  };
  
  updateCountdown();
  countdownTimer = setInterval(updateCountdown, 1000);
};

// 菜单选择
const handleSelect = (index) => {
  router.push(`/lucky-code/${index}`);
};

// 辅助函数
const formatNumber = (num) => {
  return num?.toLocaleString() || '0';
};

const formatTime = (timeStr) => {
  if (!timeStr) return '-';
  return new Date(timeStr).toLocaleString('zh-CN');
};
</script>

<style scoped lang="scss">
.lucky-code-navigation {
  margin-bottom: 0;
  position: relative;
  z-index: 100;

  :deep(.el-menu) {
    background: rgba(20, 25, 35, 0.9);
    backdrop-filter: blur(20px);
    border-bottom: 2px solid rgba(60, 70, 90, 0.6);
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;

    .el-menu-item {
      font-size: 16px;
      padding: 0 30px;
      color: #b0b0c0;
      background: transparent;

      .menu-icon {
        font-size: 20px;
        margin-right: 8px;
      }

      &:hover {
        background-color: rgba(60, 70, 90, 0.3);
        color: #e0e0e0;
      }

      &.is-active {
        color: #D4AF37;
        border-bottom-color: #D4AF37;
        background: rgba(60, 70, 90, 0.2);
      }
    }
  }

  /* 不同屏宽下的菜单项间距与字号 */
  @media (max-width: 992px) {
    :deep(.el-menu .el-menu-item) { padding: 0 20px; font-size: 14px; }
  }
  @media (max-width: 768px) {
    :deep(.el-menu .el-menu-item) { padding: 0 14px; font-size: 13px; }
  }
  @media (max-width: 420px) {
    .menu-label { display: none; }
    :deep(.el-menu .el-menu-item) { padding: 0 10px; font-size: 12px; }
  }

  .flex-spacer {
    flex: 1;
  }

  .quick-info {
    display: flex;
    align-items: center;
    gap: 20px;
    padding: 0 20px;

    .jackpot-display,
    .countdown-display {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 15px;
      background: linear-gradient(135deg, #FFD700, #FFA500);
      border-radius: 20px;
      color: white;
      font-weight: bold;
      cursor: pointer;
      transition: all 0.3s;

      &:hover {
        transform: scale(1.05);
        box-shadow: 0 4px 12px rgba(255, 165, 0, 0.3);
      }

      .label {
        font-size: 18px;
      }

      .value {
        font-size: 14px;
      }
    }

    .countdown-display {
      background: linear-gradient(135deg, #D4AF37, #7A5D24);
    }
  }

  /* 移动端在菜单下方展示简化的快捷信息 */
  .quick-info-mobile {
    display: none;
    padding: 8px 12px 10px;
    gap: 10px;
    align-items: center;
    border-top: 1px solid rgba(212, 175, 55, 0.12);

    .jackpot-display,
    .countdown-display {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 12px;
      background: rgba(212, 175, 55, 0.14);
      color: #ffeaa0;
      font-weight: 600;
      flex: 1 1 0;
      min-width: 0;
    }
    .countdown-display { background: rgba(122, 93, 36, 0.18); }
  }

  @media (max-width: 768px) {
    .flex-spacer { display: none; }
    .quick-info { display: none; }
    .quick-info-mobile { display: flex; }
  }

  .jackpot-dialog {
    :deep(.el-dialog) {
      background: rgba(30, 30, 46, 0.95);
      backdrop-filter: blur(20px);
    }
    
    .jackpot-amount {
      text-align: center;
      padding: 30px;
      background: linear-gradient(135deg, #FFD700, #FFA500);
      border-radius: 12px;
      color: white;
      margin-bottom: 20px;

      .amount-label {
        font-size: 16px;
        margin-bottom: 10px;
        opacity: 0.9;
      }

      .amount-value {
        font-size: 48px;
        font-weight: bold;
      }
    }

    .jackpot-info {
      :deep(.el-alert) {
        background: rgba(30, 35, 45, 0.6);
        border: 1px solid rgba(60, 70, 90, 0.5);
        
        p {
          margin: 8px 0;
          font-size: 14px;
          color: #b0b0c0;

          strong {
            color: #D4AF37;
          }
        }
      }
    }

    .jackpot-history {
      margin-top: 20px;

      h4 {
        margin: 0 0 15px 0;
        color: #e0e0e0;
      }

      .history-list {
        max-height: 300px;
        overflow-y: auto;

        .history-item {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 12px;
          border-bottom: 1px solid rgba(80, 80, 100, 0.5);
          background: rgba(40, 40, 55, 0.4);
          margin-bottom: 8px;
          border-radius: 8px;

          &:last-child {
            border-bottom: none;
          }

          .username {
            font-weight: bold;
            color: #e0e0e0;
          }

          .amount {
            color: #67C23A;
            font-weight: bold;
          }

          .time {
            font-size: 12px;
            color: #9090a0;
          }
        }
      }
    }
  }
}
</style>
