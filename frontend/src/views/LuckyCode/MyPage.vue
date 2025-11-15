<template>
  <div class="my-page">
    <LuckyCodeSubNav />

    <div class="main-content">
    <el-card class="overview-card" shadow="hover">
      <div class="overview-header">
        <div class="user-info">
          <el-avatar :size="80" :src="userStore.user?.avatar_url" class="avatar">
            {{ displayName?.charAt(0) || 'U' }}
          </el-avatar>
          <div class="user-details">
            <h2>{{ displayName }}</h2>
            <div class="rank-badge">
              <span class="rank-icon">{{ getRankIcon(rankInfo.rank) }}</span>
              <span class="rank-text">{{ rankInfo.rank_name }} · Lv.{{ rankInfo.level || 1 }}</span>
            </div>
          </div>
        </div>
        <div class="stats-grid">
          <div class="stat-item">
            <span class="label">总投注</span>
            <span class="value">{{ stats.total_bets }}</span>
          </div>
          <div class="stat-item">
            <span class="label">总中奖</span>
            <span class="value">{{ stats.total_wins }}</span>
          </div>
          <div class="stat-item">
            <span class="label">总盈亏</span>
            <span class="value" :class="stats.net_profit >= 0 ? 'profit' : 'loss'">
              {{ stats.net_profit >= 0 ? '+' : '' }}{{ stats.net_profit }}
            </span>
          </div>
          <div class="stat-item">
            <span class="label">胜率</span>
            <span class="value">{{ (stats.win_rate || 0).toFixed(1) }}%</span>
          </div>
        </div>
      </div>
    </el-card>

    <div class="content-grid">
      <!-- 左侧信息栏 -->
      <div class="left-column">
        <!-- 游戏统计详情卡片 -->
        <el-card class="stats-detail-card" shadow="hover">
          <div class="card-header">
            <h3>📊 游戏统计</h3>
          </div>
          <div class="stats-detail-grid">
            <div class="detail-item">
              <span class="detail-icon">🎯</span>
              <div class="detail-content">
                <span class="detail-label">总投注次数</span>
                <span class="detail-value">{{ stats.total_bets }}</span>
              </div>
            </div>
            <div class="detail-item">
              <span class="detail-icon">🎊</span>
              <div class="detail-content">
                <span class="detail-label">总中奖次数</span>
                <span class="detail-value">{{ stats.total_wins }}</span>
              </div>
            </div>
            <div class="detail-item">
              <span class="detail-icon">💰</span>
              <div class="detail-content">
                <span class="detail-label">总盈亏金额</span>
                <span class="detail-value" :class="stats.net_profit >= 0 ? 'profit' : 'loss'">
                  {{ stats.net_profit >= 0 ? '+' : '' }}{{ stats.net_profit }} 灵石
                </span>
              </div>
            </div>
            <div class="detail-item">
              <span class="detail-icon">📈</span>
              <div class="detail-content">
                <span class="detail-label">胜率</span>
                <span class="detail-value">{{ (stats.win_rate || 0).toFixed(1) }}%</span>
              </div>
            </div>
            <div class="detail-item">
              <span class="detail-icon">🔥</span>
              <div class="detail-content">
                <span class="detail-label">当前连胜</span>
                <span class="detail-value highlight">{{ stats.current_streak || 0 }}</span>
              </div>
            </div>
            <div class="detail-item">
              <span class="detail-icon">🏆</span>
              <div class="detail-content">
                <span class="detail-label">最大连胜</span>
                <span class="detail-value">{{ stats.max_streak || 0 }}</span>
              </div>
            </div>
            <div class="detail-item">
              <span class="detail-icon">✨</span>
              <div class="detail-content">
                <span class="detail-label">连胜倍率</span>
                <span class="detail-value accent">×{{ stats.streak_multiplier || 1 }}</span>
              </div>
            </div>
          </div>
        </el-card>

        <!-- 道具背包 -->
        <el-card class="inventory-card collapsible-card" shadow="hover">
          <div class="card-header clickable" @click="inventoryExpanded = !inventoryExpanded">
            <h3>🎒 道具背包</h3>
            <div class="header-actions">
              <span class="item-count">{{ inventory.length }} 种道具</span>
              <el-icon :class="['expand-icon', inventoryExpanded ? 'expanded' : '']">
                <ArrowDown />
              </el-icon>
            </div>
          </div>

          <el-collapse-transition>
            <div v-show="inventoryExpanded" class="inventory-content">
              <div v-if="inventory.length === 0" class="empty-block">
                <el-empty description="背包空空如也，去商城逛逛吧！">
                  <el-button type="primary" @click="$router.push('/lucky-code/shop')">前往商城</el-button>
                </el-empty>
              </div>

              <div v-else class="inventory-grid">
                <div v-for="item in inventory" :key="item.item_type" class="inventory-item">
                  <div class="item-icon">{{ item.icon || '🎁' }}</div>
                  <div class="item-content">
                    <div class="item-header">
                      <h4>{{ item.item_name || getItemName(item.item_type) }}</h4>
                      <span class="item-qty">× {{ item.quantity }}</span>
                    </div>
                    <p class="item-desc">
                      {{ item.description || getItemDescription(item.item_type) || '暂无描述' }}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </el-collapse-transition>
        </el-card>
      </div>

      <div class="right-column">
        <!-- 账号绑定卡片 -->
        <el-card class="binding-card" shadow="hover">
          <div class="card-header">
            <h3>🔗 账号绑定</h3>
          </div>
          <div class="binding-list">
            <div class="binding-item">
              <div class="label">
                <span class="icon">🐧</span>
                <span>LinuxDo 登录</span>
              </div>
              <div class="value">
                <el-tag :type="linuxdoBound ? 'success' : 'info'" size="small">
                  {{ linuxdoBound ? '已绑定' : '未绑定' }}
                </el-tag>
              </div>
              <div class="action">
                <el-button
                  type="primary"
                  size="small"
                  :loading="bindLoading.linuxdo"
                  @click="handleBindProvider('linuxdo')"
                >
                  {{ linuxdoBound ? '重新绑定 LinuxDo' : '绑定 LinuxDo 账号' }}
                </el-button>
              </div>
            </div>
            <div class="binding-item">
              <div class="label">
                <span class="icon">🐱</span>
                <span>GitHub 登录</span>
              </div>
              <div class="value">
                <el-tag :type="githubBound ? 'success' : 'info'" size="small">
                  {{ githubBound ? '已绑定' : '未绑定' }}
                </el-tag>
              </div>
              <div class="action">
                <el-button
                  type="primary"
                  size="small"
                  :loading="bindLoading.github"
                  @click="handleBindProvider('github')"
                >
                  {{ githubBound ? '重新绑定 GitHub' : '绑定 GitHub 账号' }}
                </el-button>
              </div>
            </div>
          </div>
          <div class="binding-footer">
            <span>绑定后即可直接使用对应方式登录当前账号。</span>
          </div>
        </el-card>

        <el-card class="rank-card" shadow="hover">
          <div class="card-header">
            <h3>🏅 段位与特权</h3>
            <el-button
              v-if="canClaimAny"
              type="primary"
              size="small"
              @click="claimAllPrivileges"
              :loading="claiming"
            >
              一键领取
            </el-button>
          </div>

          <div class="rank-info">
            <p class="rank-name">{{ rankInfo.rank_name }} · Lv.{{ rankInfo.level || 1 }}</p>
            <p class="rank-points">当前积分 {{ rankInfo.points || 0 }}</p>
          </div>

          <div class="points-progress" v-if="rankInfo.next_level_points">
            <div class="progress-label">
              <span>距离升级还需 {{ Math.max(rankInfo.next_level_points - (rankInfo.points || 0), 0) }} 积分</span>
              <span>{{ rankInfo.next_rank_name || '下一级' }}</span>
            </div>
            <el-progress
              :percentage="rankProgress"
              :stroke-width="12"
              :show-text="false"
              color="var(--el-color-primary)"
            />
          </div>

          <div class="streak-section">
            <div class="streak-item">
              <span class="label">当前连胜</span>
              <span class="value highlight">{{ stats.current_streak || 0 }}</span>
            </div>
            <div class="streak-item">
              <span class="label">最大连胜</span>
              <span class="value">{{ stats.max_streak || 0 }}</span>
            </div>
            <div class="streak-item">
              <span class="label">连胜倍率</span>
              <span class="value accent">×{{ stats.streak_multiplier || 1 }}</span>
            </div>
          </div>

          <div class="privileges" v-if="privilegeEntries.length">
            <h4>段位特权</h4>
            <ul>
              <li v-for="entry in privilegeEntries" :key="entry.label" :class="{ 'privilege-claimable': entry.claimable && canClaim(entry.key) }">
                <span class="priv-icon">{{ entry.icon }}</span>
                <span class="priv-label">{{ entry.label }}</span>
                <span class="priv-value">{{ entry.value }}</span>
                <el-button
                  v-if="entry.claimable && canClaim(entry.key)"
                  type="success"
                  size="small"
                  @click="claimPrivilege(entry.key.replace('_gifts', ''))"
                  :loading="claiming"
                  class="claim-btn"
                >
                  领取
                </el-button>
              </li>
            </ul>
          </div>
          <div class="privileges empty" v-else>
            <h4>段位特权</h4>
            <p>当前段位暂无额外特权</p>
          </div>
        </el-card>
      </div>
    </div>

    </div><!-- 关闭 main-content -->
  </div>
</template>

<script setup>
import { ref, computed, reactive, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { ArrowDown } from '@element-plus/icons-vue';
import api from '@/api';
import LuckyCodeSubNav from '@/components/LuckyCodeSubNav.vue';
import { useUserStore } from '@/stores/user';
import { getBindUrl } from '@/api/auth';

const userStore = useUserStore();

const stats = ref({
  total_bets: 0,
  total_wins: 0,
  net_profit: 0,
  win_rate: 0,
  current_streak: 0,
  max_streak: 0,
  streak_multiplier: 1,
});

const inventoryExpanded = ref(true);
const inventory = ref([]);
const privilegeSummary = ref({});
const rankInfo = ref({
  rank: 'bronze',
  rank_name: '炼气期',
  level: 1,
  points: 0,
  next_level_points: 0,
  next_rank_name: '',
});

// ------ 登录渠道绑定（GitHub / LinuxDo） ------
const githubBound = computed(() => !!userStore.user?.github_id);
const linuxdoBound = computed(() => !!userStore.user?.linuxdo_id);
const bindLoading = ref({
  github: false,
  linuxdo: false,
});

const handleBindProvider = async (provider) => {
  if (!provider) return;
  if (bindLoading.value[provider]) return;
  bindLoading.value[provider] = true;
  try {
    const res = await getBindUrl(provider);
    if (res?.auth_url) {
      window.location.href = res.auth_url;
    } else {
      ElMessage.error('获取绑定地址失败');
    }
  } catch (error) {
    ElMessage.error(error.response?.data?.detail || error.message || '获取绑定地址失败');
  } finally {
    bindLoading.value[provider] = false;
  }
};

const ITEM_NAME_MAP = {
  time_rewind: '时光倒流卡',
  lucky_charm: '福禄符',
  doubler: '加倍卡',
  revive_ticket: '复活券',
  free_ticket_easy: '简单免费券',
  free_ticket_simple: '简单免费券',  // 兼容旧名称
  free_ticket_standard: '标准免费券',
  free_ticket_hell: '地狱免费券',
};

const ITEM_DESCRIPTION_MAP = {
  time_rewind: '未中奖时可重新选择密码再投注',
  lucky_charm: '本期中奖率提升 20%',
  doubler: '中奖金额翻倍（最高 ×2）',
  revive_ticket: '未中奖返还 50% 投注',
};

const getItemName = (type) => ITEM_NAME_MAP[type] || type;
const getItemDescription = (type) => ITEM_DESCRIPTION_MAP[type];

const displayName = computed(() => userStore.user?.username || '神秘玩家');

const formatGiftBundle = (gifts, unitLabel) => {
  if (!gifts) return '';
  if (typeof gifts === 'number') {
    return gifts > 0 ? `${gifts} 份/${unitLabel}` : '';
  }
  if (typeof gifts !== 'object') return '';
  const parts = Object.entries(gifts)
    .filter(([, quantity]) => Boolean(quantity))
    .map(([type, quantity]) => `${getItemName(type)} ×${quantity}`);
  if (!parts.length) return '';
  return unitLabel ? `${parts.join('、')} /${unitLabel}` : parts.join('、');
};

const formatCountWithUnit = (value, unitText) => {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!numeric) return '';
  return `${numeric}${unitText}`;
};

const formatPercentage = (value, { sign = '+', fallback = '无' } = {}) => {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!numeric) return fallback;
  return `${sign}${(numeric * 100).toFixed(0)}%`;
};

const privilegeEntries = computed(() => {
  const privileges = privilegeSummary.value?.privileges || privilegeSummary.value || {};
  const configs = [
    {
      key: 'daily_gifts',
      label: '每日礼包',
      icon: '📅',
      formatter: (v) => formatGiftBundle(v, '天') || '无可领取',
      claimable: true
    },
    {
      key: 'weekly_gifts',
      label: '每周礼包',
      icon: '🗓️',
      formatter: (v) => formatGiftBundle(v, '周') || '无可领取',
      claimable: true
    },
    {
      key: 'monthly_gifts',
      label: '每月礼包',
      icon: '🎁',
      formatter: (v) => formatGiftBundle(v, '月') || '无可领取',
      claimable: true
    },
    {
      key: 'free_ticket_per_day',
      label: '每日免费券',
      icon: '🎫',
      formatter: (v) => formatCountWithUnit(v, '张/天') || '暂无',
    },
    {
      key: 'extra_lucky_chance',
      label: '幸运加成',
      icon: '🍀',
      formatter: (v) => formatPercentage(v, { sign: '+', fallback: '无加成' }),
    },
    {
      key: 'revive_bonus',
      label: '复活返还',
      icon: '🛡️',
      formatter: (v) => formatPercentage(v, { sign: '+', fallback: '无加成' }),
    },
    {
      key: 'fee_discount',
      label: '手续费折扣',
      icon: '💸',
      formatter: (v) => formatPercentage(v, { sign: '-', fallback: '无折扣' }),
    },
    {
      key: 'shop_discount',
      label: '商城折扣',
      icon: '🛍️',
      formatter: (v) => formatPercentage(v, { sign: '-', fallback: '无折扣' }),
    },
  ];

  return configs
    .map((item) => {
      const hasKey = Object.prototype.hasOwnProperty.call(privileges, item.key);
      const value = item.formatter ? item.formatter(privileges[item.key], privileges) : privileges[item.key];
      if (value === undefined || value === null || value === '') return null;
      if (!hasKey && typeof value === 'string' && (value === '暂无' || value.startsWith('无'))) return null;
      return {
        key: item.key,
        label: item.label,
        icon: item.icon,
        value,
        claimable: item.claimable || false
      };
      })
      .filter(Boolean);
  });

const rankProgress = computed(() => {
  if (!rankInfo.value.next_level_points) return 0;
  const ratio = (rankInfo.value.points || 0) / rankInfo.value.next_level_points;
  return Math.min(100, Math.max(0, Number((ratio * 100).toFixed(1))));
});

const getRankType = (rank) =>
  ({
    bronze: 'info',
    silver: 'info',
    gold: 'warning',
    platinum: 'primary',
    diamond: 'danger',
  }[rank] || 'info');

const getRankIcon = (rank) =>
  ({
    bronze: '🥉',
    silver: '🥈',
    gold: '🥇',
    platinum: '💎',
    diamond: '👑',
  }[rank] || '🎖️');

const claiming = ref(false);

const claimPrivilege = async (type) => {
  if (claiming.value) return;

  claiming.value = true;
  try {
    const result = await api.luckyCode.claimPrivilege(type);
    ElMessage.success(result.message || '领取成功');
    await loadData();
  } catch (error) {
    ElMessage.error(error.response?.data?.detail || '领取失败');
  } finally {
    claiming.value = false;
  }
};

const claimAllPrivileges = async () => {
  if (claiming.value) return;

  claiming.value = true;
  try {
    const result = await api.luckyCode.claimAllPrivileges();
    ElMessage.success(result.message || '领取成功');
    await loadData();
  } catch (error) {
    ElMessage.error(error.response?.data?.detail || '领取失败');
  } finally {
    claiming.value = false;
  }
};

const canClaimDaily = computed(() => privilegeSummary.value?.can_claim_daily || false);
const canClaimWeekly = computed(() => privilegeSummary.value?.can_claim_weekly || false);
const canClaimMonthly = computed(() => privilegeSummary.value?.can_claim_monthly || false);
const canClaimAny = computed(() => canClaimDaily.value || canClaimWeekly.value || canClaimMonthly.value);

const canClaim = (key) => {
  if (key === 'daily_gifts') return canClaimDaily.value;
  if (key === 'weekly_gifts') return canClaimWeekly.value;
  if (key === 'monthly_gifts') return canClaimMonthly.value;
  return false;
};

const loadData = async () => {
  try {
    const [statsRes, inventoryRes, privilegeRes, rankRes] = await Promise.all([
      api.luckyCode.getPersonalStats().catch(() => null),
      api.luckyCode.getInventory().catch(() => []),
      api.luckyCode.getPrivilegeSummary().catch(() => null),
      api.luckyCode.getMyRank().catch(() => null),
    ]);

    if (statsRes) stats.value = { ...stats.value, ...statsRes };
    inventory.value = inventoryRes || [];
    privilegeSummary.value = privilegeRes || {};
    if (rankRes) {
      rankInfo.value = {
        ...rankInfo.value,
        ...rankRes,
        points: rankRes.total_points ?? rankRes.points ?? rankInfo.value.points,
        next_rank_name: rankRes.next_rank_name || rankInfo.value.next_rank_name || '下一级',
      };
    }
  } catch (error) {
    console.error(error);
    ElMessage.error('加载个人信息失败，请稍后再试');
  }
};

onMounted(async () => {
  await Promise.allSettled([loadData()]);
});
</script>

<style scoped lang="scss">
@use './styles-override' as *;

.my-page {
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

  @media (max-width: 768px) {
    padding: 0 12px;
    gap: 12px;
  }

  .overview-card {
    margin-bottom: 8px;

    .overview-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 24px;
      flex-wrap: wrap;
    }

    .user-info {
      display: flex;
      align-items: center;
      gap: 16px;

      .avatar {
        box-shadow: 0 8px 20px rgba(0, 0, 0, 0.35);
        flex-shrink: 0;
      }

      .user-details {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 8px;
        flex: 1;

        h2 {
          margin: 0;
          font-size: 26px;
          font-weight: 800;
          letter-spacing: 0.6px;
          @include gradient-text;
          line-height: 1.2;
        }

        .rank-badge {
          display: inline-flex;
          align-items: center;
          align-self: flex-start;
          gap: 6px;
          padding: 6px 14px;
          background: linear-gradient(135deg,
            rgba(212, 175, 55, 0.25),
            rgba(122, 93, 36, 0.2)
          );
          border-radius: 10px;
          border: 1px solid rgba(212, 175, 55, 0.4);
          box-shadow: 0 2px 8px rgba(212, 175, 55, 0.3);

          .rank-icon {
            font-size: 18px;
            line-height: 1;
            filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
          }

          .rank-text {
            font-size: 15px;
            font-weight: 700;
            color: #ffd786;
            letter-spacing: 0.4px;
            text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
            white-space: nowrap;
          }
        }
      }
    }

    .stats-grid {
      flex: 1;
      min-width: 300px;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
      gap: 14px;

      .stat-item {
        border-radius: 14px;
        padding: 12px 16px;
        text-align: center;
        background: linear-gradient(135deg, rgba(32, 34, 48, 0.92), rgba(18, 18, 26, 0.9));
        border: 1px solid rgba(255, 226, 150, 0.12);

        .label {
          display: block;
          font-size: 12px;
          letter-spacing: 0.3px;
          color: rgba(240, 240, 248, 0.55);
          margin-bottom: 6px;
        }

        .value {
          font-size: 22px;
          font-weight: 700;
          letter-spacing: 0.4px;
          color: #fff5d6;

          &.profit {
            color: #75f1a8;
            text-shadow: 0 2px 8px rgba(117, 241, 168, 0.3);
          }

          &.loss {
            color: #ffa6a6;
            text-shadow: 0 2px 8px rgba(255, 120, 120, 0.3);
          }
        }
      }
    }
  }

  .content-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 420px);
    gap: 20px;
    align-items: start;

    .left-column {
      display: flex;
      flex-direction: column;
      gap: 20px;
      min-width: 0;
    }

    .right-column {
      display: flex;
      flex-direction: column;
      gap: 20px;
      position: sticky;
      top: 20px;
      align-self: start;
    }
  }

  @media (max-width: 1200px) {
    .content-grid {
      grid-template-columns: 1fr;

      .right-column {
        position: static;
      }
    }
  }

  // 移动端优化
  @media (max-width: 768px) {
    .overview-card {
      .overview-header {
        flex-direction: column;
        gap: 16px;
      }

      .user-info {
        width: 100%;
        
        .avatar {
          width: 60px !important;
          height: 60px !important;
        }

        .user-details {
          h2 {
            font-size: 20px;
          }

          .rank-badge {
            padding: 4px 10px;

            .rank-icon {
              font-size: 16px;
            }

            .rank-text {
              font-size: 13px;
            }
          }
        }
      }

      .stats-grid {
        width: 100%;
        grid-template-columns: repeat(2, 1fr);
        gap: 10px;

        .stat-item {
          padding: 10px 12px;
          border-radius: 12px;

          .label {
            font-size: 11px;
            margin-bottom: 4px;
          }

          .value {
            font-size: 18px;
          }
        }
      }
    }

    .stats-detail-card {
      .stats-detail-grid {
        grid-template-columns: 1fr;
        gap: 10px;

        .detail-item {
          padding: 12px;
          gap: 10px;

          .detail-icon {
            font-size: 20px;
          }

          .detail-content {
            .detail-label {
              font-size: 12px;
            }

            .detail-value {
              font-size: 16px;
            }
          }
        }
      }
    }

    .content-grid {
      gap: 12px;
    }
  }

  // 超小屏幕优化
  @media (max-width: 480px) {
    .overview-card {
      .stats-grid {
        .stat-item {
          padding: 8px 10px;

          .label {
            font-size: 10px;
          }

          .value {
            font-size: 16px;
          }
        }
      }
    }
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 16px;

    h3 {
      @include section-title;
      margin: 0;
      font-size: 18px;
    }

    &.clickable {
      cursor: pointer;
      transition: all 0.3s ease;

      &:hover {
        opacity: 0.85;
      }
    }

    .header-actions {
      display: flex;
      align-items: center;
      gap: 12px;

      .item-count {
        font-size: 13px;
        color: rgba(240, 240, 248, 0.65);
      }

      .expand-icon {
        font-size: 18px;
        transition: transform 0.3s ease;
        color: rgba(240, 240, 248, 0.65);

        &.expanded {
          transform: rotate(180deg);
        }
      }
    }
  }

  // 游戏统计详情卡片
  .stats-detail-card {
    .stats-detail-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 14px;

      .detail-item {
        display: flex;
        align-items: center;
        gap: 14px;
        padding: 18px;
        border-radius: 16px;
        background: rgba(27, 30, 42, 0.78);
        border: 1px solid rgba(255, 226, 150, 0.12);
        transition: all 0.3s ease;

        &:hover {
          transform: translateY(-2px);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.3);
          border-color: rgba(255, 226, 150, 0.2);
        }

        .detail-icon {
          font-size: 28px;
          filter: drop-shadow(0 2px 8px rgba(0, 0, 0, 0.3));
        }

        .detail-content {
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 4px;

          .detail-label {
            font-size: 12px;
            color: rgba(240, 240, 248, 0.55);
            letter-spacing: 0.4px;
          }

          .detail-value {
            font-size: 20px;
            font-weight: 800;
            color: #fff5d6;

            &.profit {
              color: #75f1a8;
            }

            &.loss {
              color: #ffa6a6;
            }

            &.highlight {
              color: #7877c6;
            }

            &.accent {
              color: #75f1a8;
            }
          }
        }
      }
    }
  }

  // 道具背包折叠卡片
  .collapsible-card {
    .inventory-content {
      padding-top: 16px;
    }
  }

  .inventory-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 12px;

    .inventory-item {
      display: flex;
      gap: 16px;
      padding: 18px;
      border-radius: 18px;
      background: rgba(27, 30, 42, 0.78);
      border: 1px solid rgba(255, 226, 150, 0.12);
      box-shadow: inset 0 0 0 1px rgba(255, 226, 150, 0.06);

      .item-icon {
        width: 48px;
        height: 48px;
        border-radius: 16px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 26px;
        background: radial-gradient(circle at 35% 35%, rgba(255, 240, 200, 0.55), rgba(212, 175, 55, 0.24));
        box-shadow: inset 0 0 0 1px rgba(255, 236, 179, 0.16);
      }

      .item-content {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 6px;

        .item-header {
          display: flex;
          align-items: center;
          justify-content: space-between;

          h4 {
            margin: 0;
            font-size: 16px;
            font-weight: 700;
            color: #fff5d6;
          }

          .item-qty {
            font-size: 12px;
            color: rgba(240, 240, 248, 0.55);
          }
        }

        .item-desc {
          margin: 0;
          font-size: 12px;
          color: rgba(240, 240, 248, 0.55);
          line-height: 1.5;
        }
      }
    }
  }

  .rank-card {
    .rank-info {
      text-align: center;
      margin-bottom: 16px;

      .rank-name {
        margin: 0;
        font-size: 22px;
        font-weight: 700;
        color: #fff5d6;
      }

      .rank-points {
        margin: 4px 0 0;
        font-size: 13px;
        color: rgba(240, 240, 248, 0.55);
      }
    }

    .points-progress {
      margin-bottom: 18px;

      .progress-label {
        display: flex;
        justify-content: space-between;
        font-size: 12px;
        color: rgba(240, 240, 248, 0.55);
        margin-bottom: 8px;
      }
    }

    .streak-section {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
      gap: 12px;
      margin: 18px 0;

      .streak-item {
        text-align: center;
        padding: 14px;
        border-radius: 16px;
        background: rgba(27, 30, 42, 0.78);
        border: 1px solid rgba(120, 119, 198, 0.24);

        .label {
          display: block;
          font-size: 12px;
          color: rgba(240, 240, 248, 0.55);
          margin-bottom: 8px;
        }

        .value {
          font-size: 24px;
          font-weight: 800;
          letter-spacing: 0.6px;
          color: #fff5d6;

          &.highlight {
            color: #7877c6;
          }

          &.accent {
            color: #75f1a8;
          }
        }
      }
    }

    .privileges {
      h4 {
        margin: 10px 0 14px;
        font-size: 15px;
        font-weight: 700;
        color: rgba(240, 240, 248, 0.8);
      }

      ul {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 10px;
      }

      li {
        display: grid;
        grid-template-columns: 28px 1fr auto auto;
        align-items: center;
        gap: 10px;
        font-size: 13px;
        color: rgba(240, 240, 248, 0.7);
        padding: 8px 12px;
        border-radius: 8px;
        transition: all 0.2s;

        &.privilege-claimable {
          background: rgba(117, 241, 168, 0.08);
          border: 1px solid rgba(117, 241, 168, 0.2);
        }

        .priv-icon {
          font-size: 16px;
        }

        .priv-label {
          letter-spacing: 0.3px;
        }

        .priv-value {
          @include pill-badge(rgba(255, 236, 179, 0.2), #ffeaa0);
        }

        .claim-btn {
          margin-left: 8px;
        }
      }

      &.empty {
        text-align: center;

        p {
          margin: 6px 0 0;
          font-size: 13px;
          color: rgba(240, 240, 248, 0.6);
        }
      }
    }
  }

  .binding-card {
    .binding-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      margin-top: 8px;
    }

    .binding-item {
      display: grid;
      grid-template-columns: auto 1fr auto;
      align-items: center;
      gap: 12px;
      padding: 8px 0;

      .label {
        display: flex;
        align-items: center;
        gap: 6px;
        font-size: 13px;
        color: rgba(240, 240, 248, 0.8);

        .icon {
          font-size: 16px;
        }
      }

      .value {
        justify-self: flex-start;
      }

      .action {
        justify-self: flex-end;
      }
    }

    .binding-footer {
      margin-top: 10px;
      font-size: 12px;
      color: rgba(240, 240, 248, 0.6);
    }
  }

  .empty-block {
    padding: 32px 0;
    text-align: center;

    :deep(.el-empty__description) {
      color: rgba(240, 240, 248, 0.6);
    }
  }
}
</style>
