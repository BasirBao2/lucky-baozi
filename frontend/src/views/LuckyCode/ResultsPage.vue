<template>
  <div class="results-page">
    <LuckyCodeSubNav />
    
    <el-card class="latest-draw-card" shadow="hover">
      <div class="card-header">
        <div class="title-block">
          <p class="card-label">即时播报</p>
          <h2>🎉 最新开奖</h2>
        </div>
        <div v-if="latestDraw" class="meta-block">
          <span class="meta-chip">第 {{ latestDraw.period }} 期</span>
          <el-tag size="small" :type="getModeType(latestDraw.mode)">
            {{ getModeName(latestDraw.mode) }}
          </el-tag>
          <span class="meta-chip">{{ formatDateTime(latestDraw.draw_time) }}</span>
        </div>
      </div>

      <el-skeleton v-if="loadingLatest" :rows="6" animated />

      <div v-else-if="latestDraw" class="draw-container">
        <div class="draw-header">
          <div class="header-item">
            <span class="label">开奖期号</span>
            <span class="value">{{ latestDraw.period }}</span>
          </div>
          <div class="header-item">
            <span class="label">投注总额</span>
            <span class="value highlight">{{ latestDraw.total_amount }} 灵石</span>
          </div>
          <div class="header-item">
            <span class="label">投注人数</span>
            <span class="value">{{ latestDraw.total_bets }}</span>
          </div>
          <div class="header-item">
            <span class="label">中奖人数</span>
            <span class="value">{{ latestDraw.winners_count }}</span>
          </div>
        </div>

        <div v-if="showAnimation" class="winning-code-animation">
          <div class="animation-container">
            <div
              v-for="(code, index) in winningCode"
              :key="index"
              :class="['code-slot', animating ? 'rolling' : 'revealed']"
              :style="{ animationDelay: `${index * 0.18}s` }"
            >
              <div class="code-value">{{ animating ? '?' : getSymbolEmoji(code) }}</div>
              <div class="position-label">位置 {{ index + 1 }}</div>
            </div>
          </div>
          <div class="animation-message">
            <span v-if="animating">🎲 开奖动画播放中...</span>
            <span v-else>✨ 开奖完成，祝你好运！</span>
          </div>
        </div>

        <div v-else class="winning-code-display">
          <div class="code-label">中奖密码</div>
          <div class="code-items">
            <div v-for="(code, index) in winningCode" :key="index" class="code-item">
              <span class="code-symbol">{{ getSymbolEmoji(code) }}</span>
            </div>
          </div>
        </div>

        <div class="draw-stats">
          <div class="stat-item">
            <span class="stat-label">开奖模式</span>
            <span class="stat-value">{{ getModeName(latestDraw.mode) }}</span>
          </div>
          <div class="stat-item">
            <span class="stat-label">开奖时间</span>
            <span class="stat-value">{{ formatDateTime(latestDraw.draw_time) }}</span>
          </div>
          <div class="stat-item" :class="{ 'jackpot-triggered': latestDraw.jackpot_triggered, 'jackpot-pending': !latestDraw.jackpot_triggered }">
            <span class="stat-label">累积大奖</span>
            <span class="stat-value">
              {{ latestDraw.jackpot_triggered ? '✅ 已触发' : '⏳ 未触发' }}
            </span>
          </div>
          <div class="stat-item">
            <span class="stat-label">公平性种子</span>
            <div class="seed-container">
              <span class="stat-value seed">
                {{ latestDraw.seed_hash ? latestDraw.seed_hash.slice(0, 12) + '…' : '-' }}
              </span>
              <el-button 
                v-if="latestDraw.seed_hash"
                type="primary" 
                size="small" 
                class="copy-btn"
                @click="copySeedHash"
              >
                📋 复制完整种子
              </el-button>
            </div>
          </div>
        </div>

        <div class="verification-section">
          <el-button type="primary" @click="handleVerify">
            🛡️ 验证开奖公平性
          </el-button>
        </div>
      </div>

      <div v-else class="empty-state">
        <el-empty description="暂无开奖数据" />
      </div>
    </el-card>

    <el-card class="my-prizes-card" shadow="hover">
      <div class="card-header">
        <h3>💰 我的中奖记录</h3>
        <el-radio-group v-model="prizeFilter" size="small">
          <el-radio-button label="all">全部</el-radio-button>
          <el-radio-button label="pending">待领取</el-radio-button>
          <el-radio-button label="claimed">已领取</el-radio-button>
        </el-radio-group>
      </div>

      <div class="table-responsive">
      <el-table :data="pagedPrizes" stripe v-loading="loadingPrizes" empty-text="暂无中奖记录">
        <el-table-column prop="period" label="期号" width="110" />
        <el-table-column label="模式" width="110">
          <template #default="{ row }">
            <el-tag size="small" :type="getModeType(row.mode)">
              {{ getModeName(row.mode) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="奖项" width="120">
          <template #default="{ row }">
            <el-tag size="small" :type="getPrizeTypeTag(row.prize_type)">
              {{ row.prize_name || '-' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="奖金" width="180">
          <template #default="{ row }">
            <div class="prize-amount">
              <span class="base">基础：{{ row.base_prize }} 灵石</span>
              <span class="final">最终：{{ row.final_amount }} 灵石</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="加成">
          <template #default="{ row }">
            <div class="bonuses">
              <el-tag v-if="row.position_bonus > 0" size="small" type="warning">
                位置+{{ row.position_bonus }}
              </el-tag>
              <el-tag v-if="row.symbol_bonus > 0" size="small" type="success">
                符号+{{ row.symbol_bonus }}
              </el-tag>
              <el-tag v-if="row.streak_multiplier > 1" size="small" type="danger">
                连击×{{ row.streak_multiplier }}
              </el-tag>
              <el-tag v-if="row.jackpot_amount > 0" size="small">
                大奖+{{ row.jackpot_amount }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag size="small" :type="row.status === 'claimed' ? 'success' : 'warning'">
              {{ row.status === 'claimed' ? '已领取' : '待领取' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 'pending'"
              type="primary"
              size="small"
              :loading="!!claiming[row.id || row.prize_id]"
              @click="claimPrize(row)"
            >
              领取奖金
            </el-button>
            <span v-else class="claimed-time">{{ formatDateTime(row.claimed_at) }}</span>
          </template>
        </el-table-column>
      </el-table>
      </div>

      <el-pagination
        v-if="totalPrizes > pageSize"
        class="pagination"
        :current-page="currentPage"
        :page-size="pageSize"
        :total="totalPrizes"
        layout="prev, pager, next"
        @current-change="handlePageChange"
      />
    </el-card>

    <el-card class="history-draws-card" shadow="hover">
      <div class="card-header">
        <h3>📜 历史开奖</h3>
        <el-select v-model="historyMode" placeholder="选择模式" size="small" @change="loadHistoryDraws">
          <el-option label="全部模式" value="" />
          <el-option label="简单模式" value="easy" />
          <el-option label="标准模式" value="standard" />
          <el-option label="地狱模式" value="hell" />
        </el-select>
      </div>

      <div class="table-responsive">
      <el-table :data="historyDraws" stripe v-loading="loadingHistory" empty-text="暂无历史数据">
        <el-table-column prop="period" label="期号" width="120" />
        <el-table-column label="模式" width="110">
          <template #default="{ row }">
            <el-tag size="small" :type="getModeType(row.mode)">
              {{ getModeName(row.mode) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="中奖密码" width="260">
          <template #default="{ row }">
            <div class="code-display">
              <span
                v-for="(code, index) in formatWinningCode(row.winning_code)"
                :key="index"
                class="code-item-small"
              >
                {{ getSymbolEmoji(code) }}
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="total_bets" label="投注数" width="100" />
        <el-table-column prop="winners_count" label="中奖人数" width="100" />
        <el-table-column prop="total_amount" label="投注总额" width="120">
          <template #default="{ row }">{{ row.total_amount }} 灵石</template>
        </el-table-column>
        <el-table-column prop="refund_amount" label="返还金额" width="120">
          <template #default="{ row }">
            <span v-if="row.refund_amount && row.refund_amount > 0" class="refund-amount">
              {{ row.refund_amount }} 灵石
            </span>
            <span v-else class="no-refund">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="draw_time" label="开奖时间" width="180">
          <template #default="{ row }">{{ formatDateTime(row.draw_time) }}</template>
        </el-table-column>
      </el-table>
      </div>
    </el-card>

    <el-dialog
      v-model="verificationDialog.visible"
      width="520px"
      :close-on-click-modal="false"
      destroy-on-close
      class="dark-gold-dialog"
    >
      <template #header>
        <div class="dialog-title">开奖公平性验证</div>
      </template>

      <el-skeleton v-if="verificationDialog.loading" :rows="4" animated />

      <div v-else-if="verificationDialog.data" class="verification-info">
        <p><span>期号</span>{{ verificationDialog.data.period }}</p>
        <p><span>模式</span>{{ getModeName(verificationDialog.data.mode) }}</p>
        <p><span>种子哈希</span>{{ verificationDialog.data.seed_hash }}</p>
        <p><span>验证结果</span>{{ verificationDialog.data.is_valid ? '通过' : '存在异常' }}</p>
        <p><span>系统说明</span>{{ verificationDialog.data.message }}</p>
      </div>

      <div v-else class="verification-info">
        <p>暂无验证数据</p>
      </div>

      <template #footer>
        <el-button type="primary" @click="verificationDialog.visible = false">明白了</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, watch } from 'vue';
import { ElMessage } from 'element-plus';
import api from '@/api';
import LuckyCodeSubNav from '@/components/LuckyCodeSubNav.vue';

// 从后端获取的符号emoji映射表
const symbolEmojiMap = ref({});

const latestDraw = ref(null);
const loadingLatest = ref(false);
const winningCode = ref([]);
const showAnimation = ref(false);
const animating = ref(false);

const prizeFilter = ref('all');
const prizes = ref([]);
const loadingPrizes = ref(false);
const claiming = reactive({});
const currentPage = ref(1);
const pageSize = 10;

const historyMode = ref('');
const historyDraws = ref([]);
const loadingHistory = ref(false);

const verificationDialog = reactive({
  visible: false,
  loading: false,
  data: null,
});

const filteredPrizes = computed(() => {
  if (prizeFilter.value === 'all') return prizes.value;
  return prizes.value.filter((item) => item.status === prizeFilter.value);
});

const totalPrizes = computed(() => filteredPrizes.value.length);

const pagedPrizes = computed(() => {
  const start = (currentPage.value - 1) * pageSize;
  return filteredPrizes.value.slice(start, start + pageSize);
});

watch(prizeFilter, () => {
  currentPage.value = 1;
});

const getModeName = (mode) => {
  const map = {
    easy: '简单模式',
    simple: '简单模式',
    standard: '标准模式',
    hell: '地狱模式',
  };
  return map[mode] || mode || '-';
};

const getModeType = (mode) => {
  const map = {
    easy: 'success',
    simple: 'success',
    standard: 'warning',
    hell: 'danger',
  };
  return map[mode] || 'info';
};

const getPrizeTypeTag = (type) => {
  const map = {
    grand: 'danger',
    jackpot: 'danger',
    bonus: 'warning',
    consolation: 'info',
  };
  return map[type] || 'success';
};

// 更稳健的开奖码解析：
// - 优先接受数组
// - 字符串先尝试 JSON 解析
// - 再尝试按常见分隔符切分（逗号/空格/竖线/连字符等）
// - 最后使用 Array.from 以 Unicode 码点拆分，避免 Emoji 被 split('') 拆成两个半字
const formatWinningCode = (code) => {
  if (!code) return [];
  if (Array.isArray(code)) return code;

  const raw = String(code).trim();
  if (!raw) return [];

  // 1) JSON 数组字符串
  if ((raw.startsWith('[') && raw.endsWith(']')) || raw.includes('","')) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    } catch {}
  }

  // 2) 按分隔符切分（保留 Emoji 完整性）
  const bySep = raw
    .split(/\s*[\,\，\|\·\/\-\s]+\s*/)
    .map((t) => t.replace(/^"|"$/g, '').trim())
    .filter(Boolean);
  if (bySep.length > 1) return bySep;

  // 3) 回退：按 Unicode 码点拆分，避免 Emoji 断裂
  return Array.from(raw).filter((ch) => ch.trim().length);
};

const formatDateTime = (value) => {
  if (!value) return '--';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return typeof value === 'string' ? value.replace('T', ' ') : String(value);
  }
  const pad = (num) => String(num).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} `
    + `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
};

// 从符号key获取emoji的辅助函数 - 完全从数据库获取
const getSymbolEmoji = (symbolKey) => {
  // 从后端获取的映射表查找
  if (symbolEmojiMap.value[symbolKey]) {
    return symbolEmojiMap.value[symbolKey];
  }
  // 数字和字母直接返回
  if (typeof symbolKey === 'string' && symbolKey.length === 1 && (symbolKey.match(/[0-9A-Z]/))) {
    return symbolKey;
  }
  // 未找到时返回 '❓' 表示数据未加载
  return '❓';
};

const triggerAnimation = (codes) => {
  winningCode.value = codes;
  showAnimation.value = true;
  animating.value = true;

  setTimeout(() => {
    animating.value = false;
  }, 1600);

  setTimeout(() => {
    showAnimation.value = false;
  }, 2600);
};

const loadLatestDraw = async () => {
  loadingLatest.value = true;
  try {
    const res = await api.luckyCode.getLatestDraw();
    const list = Array.isArray(res) ? res : res?.data || [];
    latestDraw.value = list.length ? list[0] : null;
    if (latestDraw.value?.winning_code) {
      triggerAnimation(formatWinningCode(latestDraw.value.winning_code));
    } else {
      winningCode.value = [];
      showAnimation.value = false;
    }
  } catch (error) {
    console.error(error);
    ElMessage.error('加载最新开奖失败，请稍后重试');
  } finally {
    loadingLatest.value = false;
  }
};

const loadPrizes = async () => {
  loadingPrizes.value = true;
  try {
    const res = await api.luckyCode.getMyPrizes();
    prizes.value = Array.isArray(res) ? res : [];
  } catch (error) {
    console.error(error);
    ElMessage.error('加载中奖记录失败');
  } finally {
    loadingPrizes.value = false;
  }
};

const loadHistoryDraws = async () => {
  loadingHistory.value = true;
  try {
    const res = await api.luckyCode.getLatestDraw(historyMode.value || undefined);
    historyDraws.value = Array.isArray(res) ? res : [];
  } catch (error) {
    console.error(error);
    ElMessage.error('加载历史开奖记录失败');
  } finally {
    loadingHistory.value = false;
  }
};

const handleVerify = async () => {
  if (!latestDraw.value) {
    ElMessage.warning('暂无可验证的开奖信息');
    return;
  }
  verificationDialog.visible = true;
  verificationDialog.loading = true;
  verificationDialog.data = null;
  try {
    const res = await api.luckyCode.verifyDraw(latestDraw.value.period, latestDraw.value.mode);
    verificationDialog.data = res;
  } catch (error) {
    console.error(error);
    ElMessage.error('验证开奖失败，请稍后再试');
  } finally {
    verificationDialog.loading = false;
  }
};

const claimPrize = async (row) => {
  const prizeId = row?.prize_id || row?.id;
  if (!prizeId) return;
  claiming[prizeId] = true;
  try {
    await api.luckyCode.claimPrize(prizeId);
    ElMessage.success('奖金领取成功');
    await loadPrizes();
  } catch (error) {
    console.error(error);
    const message = error?.response?.data?.detail || error?.message || '领取失败';
    ElMessage.error(message);
  } finally {
    delete claiming[prizeId];
  }
};

const handlePageChange = (page) => {
  currentPage.value = page;
};

// 复制公平性种子
const copySeedHash = async () => {
  if (!latestDraw.value?.seed_hash) return;
  
  try {
    await navigator.clipboard.writeText(latestDraw.value.seed_hash);
    ElMessage.success('种子哈希已复制到剪贴板');
  } catch (error) {
    // 降级方案：使用传统方法
    const textarea = document.createElement('textarea');
    textarea.value = latestDraw.value.seed_hash;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    try {
      document.execCommand('copy');
      ElMessage.success('种子哈希已复制到剪贴板');
    } catch (err) {
      ElMessage.error('复制失败，请手动复制');
    }
    document.body.removeChild(textarea);
  }
};

// 加载符号映射表
const loadSymbolMap = async () => {
  try {
    const symbols = await api.luckyCode.getSymbols();
    if (Array.isArray(symbols) && symbols.length > 0) {
      // 构建 symbol -> emoji 的映射表
      symbolEmojiMap.value = symbols.reduce((map, s) => {
        if (s.symbol && s.emoji) {
          map[s.symbol] = s.emoji;
        }
        return map;
      }, {});
    } else {
      ElMessage.warning('符号数据未成功加载，显示可能异常');
    }
  } catch (error) {
    console.error('加载符号映射表失败:', error);
    ElMessage.error('符号数据加载失败，请刷新页面重试');
  }
};

onMounted(async () => {
  await Promise.all([loadSymbolMap(), loadLatestDraw(), loadPrizes(), loadHistoryDraws()]);
});
</script>

<style scoped lang="scss">
@use './styles-override' as *;

.results-page {
  --el-color-primary: #D4AF37;
  --el-border-color: rgba(212, 175, 55, 0.22);
  --el-border-color-hover: rgba(212, 175, 55, 0.38);
  --el-fill-color-blank: rgba(18, 18, 20, 0.9);
  --el-bg-color-overlay: rgba(28, 28, 30, 0.92);
  --el-text-color-regular: #f2f2f7;
  --el-text-color-placeholder: rgba(242, 242, 247, 0.52);

  @include lucky-page-shell;
  padding-top: 12px;

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 18px;

    .title-block {
      display: flex;
      flex-direction: column;
      gap: 6px;

      .card-label {
        margin: 0;
        font-size: 13px;
        letter-spacing: 0.4px;
        color: rgba(240, 240, 248, 0.55);
      }

      h2 {
        margin: 0;
        font-size: 30px;
        font-weight: 800;
        letter-spacing: 0.8px;
        display: inline-flex;
        align-items: center;
        gap: 10px;
        @include gradient-text;
      }
    }

    .meta-block {
      display: flex;
      align-items: center;
      gap: 12px;

      .meta-chip {
        @include pill-badge(rgba(255, 240, 182, 0.22), #ffeaa0);
      }
    }
  }

  .latest-draw-card {
    margin-bottom: 28px;

    .draw-container {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .draw-header {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 16px;
      padding: 18px 20px;
      border-radius: 18px;
      background: rgba(22, 24, 34, 0.8);
      border: 1px solid rgba(255, 226, 150, 0.12);
      box-shadow: inset 0 0 0 1px rgba(255, 226, 150, 0.08);

      .header-item {
        display: flex;
        flex-direction: column;
        gap: 6px;

        .label {
          font-size: 12px;
          letter-spacing: 0.3px;
          color: rgba(240, 240, 248, 0.55);
        }

        .value {
          font-size: 18px;
          font-weight: 700;
          color: #fff5d6;
          letter-spacing: 0.6px;

          &.highlight {
            color: #75f1a8;
          }

          &.seed {
            font-size: 14px;
            color: rgba(240, 240, 248, 0.7);
          }
        }
      }
    }

    .winning-code-animation {
      padding: 30px 24px;
      border-radius: 22px;
      background: linear-gradient(135deg, rgba(230, 189, 88, 0.92), rgba(122, 90, 40, 0.9));
      box-shadow: 0 24px 42px rgba(212, 175, 55, 0.35);

      .animation-container {
        display: flex;
        justify-content: center;
        flex-wrap: wrap;
        gap: 18px;
        margin-bottom: 20px;

        .code-slot {
          width: 76px;
          height: 96px;
          border-radius: 16px;
          background: rgba(26, 22, 18, 0.82);
          box-shadow: inset 0 0 0 1px rgba(255, 236, 179, 0.15), 0 12px 22px rgba(0, 0, 0, 0.28);
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 6px;
          color: #ffeebd;

          @keyframes roll {
            0%, 100% {
              transform: translateY(0);
            }
            50% {
              transform: translateY(-9px);
            }
          }

          @keyframes reveal {
            0% {
              transform: scale(0.85);
              opacity: 0.3;
            }
            100% {
              transform: scale(1);
              opacity: 1;
            }
          }

          &.rolling {
            animation: roll 0.55s ease-in-out infinite;
          }

          &.revealed {
            animation: reveal 0.6s ease-out forwards;
          }

          .code-value {
            font-size: 30px;
            font-weight: 800;
          }

          .position-label {
            font-size: 12px;
            color: rgba(255, 236, 179, 0.65);
          }
        }
      }

      .animation-message {
        text-align: center;
        font-size: 18px;
        font-weight: 700;
        letter-spacing: 0.5px;
        color: rgba(24, 18, 12, 0.95);
      }
    }

    .winning-code-display {
      padding: 26px 22px;
      border-radius: 20px;
      background: rgba(24, 26, 36, 0.8);
      border: 1px solid rgba(255, 226, 150, 0.1);
      text-align: center;

      .code-label {
        font-size: 13px;
        letter-spacing: 0.4px;
        color: rgba(240, 240, 248, 0.55);
        margin-bottom: 16px;
      }

      .code-items {
        display: flex;
        justify-content: center;
        flex-wrap: wrap;
        gap: 14px;

        .code-item {
          width: 58px;
          height: 58px;
          border-radius: 14px;
          background: rgba(42, 44, 64, 0.85);
          box-shadow: inset 0 0 0 1px rgba(255, 236, 179, 0.14), 0 10px 20px rgba(0, 0, 0, 0.22);
          display: flex;
          align-items: center;
          justify-content: center;

          .code-symbol {
            font-size: 26px;
            font-weight: 700;
            color: #fff5d6;
          }
        }
      }
    }

    .draw-stats {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
      gap: 18px;

      .stat-item {
        padding: 18px;
        border-radius: 18px;
        background: linear-gradient(135deg, rgba(32, 34, 48, 0.9), rgba(18, 18, 26, 0.88));
        border: 1px solid rgba(255, 226, 150, 0.1);
        text-align: center;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        gap: 10px;

        // 累积大奖已触发 - 绿色
        &.jackpot-triggered .stat-value {
          color: #75f1a8;
          text-shadow: 0 4px 16px rgba(117, 241, 168, 0.35);
        }
        
        // 累积大奖未触发 - 红色
        &.jackpot-pending .stat-value {
          color: #ffafaf;
          text-shadow: 0 4px 16px rgba(255, 100, 100, 0.35);
        }

        .stat-label {
          font-size: 12px;
          letter-spacing: 0.4px;
          color: rgba(240, 240, 248, 0.6);
          flex-shrink: 0;
        }

        .stat-value {
          font-size: 24px;
          font-weight: 800;
          letter-spacing: 0.6px;
          color: #75f1a8;

          &.seed {
            color: rgba(240, 240, 248, 0.75);
            font-size: 14px;
            word-break: break-all;
            overflow-wrap: break-word;
            white-space: normal;
            line-height: 1.6;
            max-width: 100%;
          }
        }
      }
      
      // 种子容器样式
      .seed-container {
        display: flex;
        flex-direction: column;
        gap: 10px;
        align-items: center;
        width: 100%;
        
        .copy-btn {
          font-size: 12px;
          padding: 6px 12px;
          border-radius: 8px;
          font-weight: 600;
          letter-spacing: 0.3px;
          transition: all 0.25s;
          
          &:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(212, 175, 55, 0.4);
          }
        }
      }
    }

    .verification-section {
      display: flex;
      justify-content: center;

      .el-button {
        font-weight: 700;
        letter-spacing: 0.5px;
      }
    }
  }

  .my-prizes-card,
  .history-draws-card {
    margin-bottom: 28px;

    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 14px;
      flex-wrap: wrap;
      margin-bottom: 18px;

      h3 {
        @include section-title;
      }
    }
  }

  :deep(.el-radio-group) {
    background: rgba(26, 28, 40, 0.78);
    border-radius: 999px;
    padding: 4px;
    border: 1px solid rgba(255, 226, 150, 0.16);
  }

  :deep(.el-radio-button__inner) {
    border: none;
    background: transparent;
    color: rgba(240, 240, 248, 0.6);
    font-weight: 600;
  }

  :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
    background: linear-gradient(135deg, rgba(212, 175, 55, 0.92), rgba(122, 93, 36, 0.88));
    color: #1f1505;
    border-radius: 999px;
  }

  :deep(.el-table) {
    background: transparent;
    color: #e7ecf6;
    --el-table-border-color: rgba(255, 236, 179, 0.12);
    --el-table-row-hover-background-color: rgba(212, 175, 55, 0.12);
    --el-table-header-background-color: rgba(24, 26, 34, 0.9);
    --el-table-text-color: #e7ecf6;
    --el-table-header-text-color: #e5d9a3;
  }

  :deep(.el-table th.el-table__cell) {
    background: rgba(24, 26, 34, 0.9);
    color: #e5d9a3;
    font-weight: 700;
    letter-spacing: 0.4px;
  }

  :deep(.el-table tr.el-table__row) {
    background: rgba(20, 24, 34, 0.76);
  }

  :deep(.el-table__inner-wrapper::before) {
    background-color: transparent;
  }

  :deep(.el-table__header-wrapper thead),
  :deep(.el-table__header-wrapper thead tr),
  :deep(.el-table__header-wrapper thead th) {
    background: rgba(24, 26, 34, 0.9) !important;
  }

  :deep(.el-table__body-wrapper) {
    background: rgba(20, 24, 34, 0.76);
  }

  :deep(.el-table .cell) {
    font-size: 13px;
    letter-spacing: 0.2px;
  }

  :deep(.el-tag) {
    border: none;
    background: rgba(42, 44, 64, 0.65);
    color: rgba(240, 240, 248, 0.85);
    font-weight: 600;
    letter-spacing: 0.3px;
  }

  :deep(.el-tag.el-tag--success) {
    background: rgba(117, 241, 168, 0.18);
    color: #75f1a8;
  }

  :deep(.el-tag.el-tag--warning) {
    background: rgba(255, 214, 120, 0.22);
    color: #ffd786;
  }

  :deep(.el-tag.el-tag--danger) {
    background: rgba(255, 155, 155, 0.2);
    color: #ffa6a6;
  }

  .prize-amount {
    display: flex;
    flex-direction: column;
    gap: 4px;

    .base {
      font-size: 12px;
      color: rgba(240, 240, 248, 0.45);
    }

    .final {
      font-size: 14px;
      font-weight: 700;
      color: #75f1a8;
    }
  }

  .bonuses {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
  }

  .claimed-time {
    font-size: 12px;
    color: rgba(240, 240, 248, 0.45);
  }

  .code-display {
    display: flex;
    gap: 8px;

    .code-item-small {
      min-width: 28px;
      height: 28px;
      background: rgba(44, 46, 64, 0.75);
      border-radius: 8px;
      font-size: 15px;
      font-weight: 600;
      color: #fff5d6;
      display: flex;
      align-items: center;
      justify-content: center;
    }
  }

  .refund-amount {
    color: #ffd786;
    font-weight: 600;
  }

  .no-refund {
    color: rgba(240, 240, 248, 0.3);
  }

  .pagination {
    margin-top: 18px;
    display: flex;
    justify-content: center;
  }

  .dialog-title {
    font-weight: 700;
    letter-spacing: 0.5px;
  }

  .verification-info {
    display: flex;
    flex-direction: column;
    gap: 10px;

    p {
      margin: 0;
      display: flex;
      gap: 10px;
      font-size: 13px;
      color: rgba(240, 240, 248, 0.85);

      span {
        min-width: 90px;
        color: rgba(240, 240, 248, 0.55);
      }
    }
  }
}

@keyframes roll {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-9px);
  }
}

@keyframes reveal {
  0% {
    transform: scale(0.85);
    opacity: 0.3;
  }
  100% {
    transform: scale(1);
    opacity: 1;
  }
}
</style>
