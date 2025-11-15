<template>
  <div class="my-page">
    <LuckyCodeSubNav />

    <el-card class="overview-card" shadow="hover">
      <div class="overview-header">
        <div class="user-info">
          <el-avatar :size="86" :src="userAvatar" class="avatar" />
          <div class="user-details">
            <span class="welcome-text">欢迎回来</span>
            <h2>{{ displayName }}</h2>
            <el-tag size="large" :type="getRankType(rankInfo.rank)">
              {{ rankInfo.rank_name }} · Lv.{{ rankInfo.level || 1 }}
            </el-tag>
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
              {{ stats.net_profit >= 0 ? '+' : '' }}{{ stats.net_profit }} 灵石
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
      <!-- 左侧固定信息栏 -->
      <div class="left-column">
        <!-- 成就进度总览卡片 (新增) -->
        <el-card class="achievement-overview-card" shadow="hover">
          <div class="overview-content">
            <div class="progress-circle">
              <el-progress
                type="circle"
                :percentage="overallProgress"
                :width="120"
                :stroke-width="10"
                :color="progressColor"
              >
                <template #default="{ percentage }">
                  <span class="percentage-text">{{ percentage }}%</span>
                  <span class="percentage-label">完成度</span>
                </template>
              </el-progress>
            </div>
            <div class="overview-stats">
              <div class="stat-row">
                <span class="stat-label">已解锁</span>
                <span class="stat-value highlight">{{ unlockedAchievements.length }} / {{ achievements.length }}</span>
              </div>
              <div class="stat-row">
                <span class="stat-label">可领取</span>
                <span class="stat-value claimable">{{ claimableAchievements.length }}</span>
              </div>
              <div class="stat-row">
                <span class="stat-label">总积分</span>
                <span class="stat-value">{{ totalAchievementPoints }}</span>
              </div>
            </div>
            <div class="overview-actions">
              <el-button
                type="primary"
                :disabled="claimableAchievements.length === 0"
                :loading="claimingAll"
                @click="claimAllAchievements"
              >
                一键领取 ({{ claimableAchievements.length }})
              </el-button>
              <el-button :loading="checkingAchievements" @click="checkAchievements">
                检查成就
              </el-button>
            </div>
          </div>
        </el-card>

        <el-card class="achievements-card" shadow="hover">
          <div class="card-header">
            <h3>🏆 成就列表</h3>
            <div class="search-box">
              <el-input
                v-model="searchKeyword"
                placeholder="搜索成就名称..."
                clearable
                size="small"
                :prefix-icon="Search"
                style="width: 220px"
              />
            </div>
          </div>

          <el-tabs v-model="achievementTab" class="achievement-tabs">
            <el-tab-pane name="all">
              <template #label>
                <span class="tab-label"><span class="tab-icon">🎯</span>全部</span>
              </template>
            </el-tab-pane>
            <el-tab-pane name="claimable">
              <template #label>
                <span class="tab-label">
                  <span class="tab-icon">⭐</span>
                  可领取
                  <el-badge v-if="claimableAchievements.length > 0" :value="claimableAchievements.length" class="badge" />
                </span>
              </template>
            </el-tab-pane>
            <el-tab-pane name="starter">
              <template #label>
                <span class="tab-label"><span class="tab-icon">👶</span>新手入门</span>
              </template>
            </el-tab-pane>
            <el-tab-pane name="gameplay">
              <template #label>
                <span class="tab-label"><span class="tab-icon">🎮</span>游戏玩法</span>
              </template>
            </el-tab-pane>
            <el-tab-pane name="wealth">
              <template #label>
                <span class="tab-label"><span class="tab-icon">💰</span>财富成就</span>
              </template>
            </el-tab-pane>
            <el-tab-pane name="competition">
              <template #label>
                <span class="tab-label"><span class="tab-icon">🏆</span>竞技荣耀</span>
              </template>
            </el-tab-pane>
            <el-tab-pane name="item">
              <template #label>
                <span class="tab-label"><span class="tab-icon">🎁</span>道具大师</span>
              </template>
            </el-tab-pane>
            <el-tab-pane name="luck">
              <template #label>
                <span class="tab-label"><span class="tab-icon">🍀</span>运气之神</span>
              </template>
            </el-tab-pane>
            <el-tab-pane name="completed">
              <template #label>
                <span class="tab-label"><span class="tab-icon">✅</span>已完成</span>
              </template>
            </el-tab-pane>
          </el-tabs>

          <!-- 筛选和分页控制 -->
          <div class="achievement-controls">
            <div class="filter-info">
              <span>共 {{ filteredAchievements.length }} 个成就</span>
              <el-select v-model="achievementPageSize" size="small" style="width: 100px">
                <el-option label="12 个/页" :value="12" />
                <el-option label="24 个/页" :value="24" />
                <el-option label="48 个/页" :value="48" />
              </el-select>
            </div>
          </div>

          <div v-if="filteredAchievements.length === 0" class="empty-block">
            <el-empty
              :description="
                achievementTab === 'locked'
                  ? '恭喜你已经解锁全部成就！'
                  : '暂时没有成就数据'
              "
            />
          </div>

          <div v-else>
            <div class="achievements-grid">
              <div
                v-for="achievement in filteredAchievements"
                :key="achievement.code || achievement.achievement_code"
                :class="[
                  'achievement-item',
                  achievement.is_unlocked ? 'unlocked' : 'locked',
                  achievement.is_unlocked && !achievement.is_claimed ? 'claimable' : ''
                ]"
              >
                <div class="icon-wrapper">
                  <span class="icon-bg"></span>
                  <span class="icon-content">
                    {{ achievement.icon || (achievement.is_unlocked ? '🏅' : '🔒') }}
                  </span>
                </div>
                <div class="achievement-info">
                  <div class="achievement-header">
                    <h4 class="achievement-title">{{ achievement.name || '未知成就' }}</h4>
                    <el-tag v-if="!achievement.is_unlocked" size="small" class="status-tag locked-tag">
                      🔒 未解锁
                    </el-tag>
                    <el-tag v-else-if="achievement.is_claimed" size="small" class="status-tag claimed-tag">
                      ✅ 已领取
                    </el-tag>
                    <el-tag v-else size="small" class="status-tag claimable-tag">
                      ⭐ 可领取
                    </el-tag>
                  </div>
                  <p class="achievement-desc">{{ achievement.description || '暂无描述' }}</p>
                  <div class="achievement-footer">
                    <div class="achievement-reward">
                      <span class="reward-icon">💎</span>
                      <span class="reward-points">+{{ achievement.points || 0 }} 积分</span>
                      <span v-if="achievement.reward_description" class="reward-extra">
                        · {{ achievement.reward_description }}
                      </span>
                    </div>
                    <el-button
                      v-if="achievement.is_unlocked && !achievement.is_claimed"
                      size="small"
                      type="primary"
                      class="claim-btn"
                      :loading="claimingAchievements[achievement.code || achievement.achievement_code]"
                      @click="claimAchievement(achievement)"
                    >
                      领取
                    </el-button>
                  </div>
                </div>
              </div>
            </div>

            <!-- 分页 -->
            <div class="achievement-pagination" v-if="totalFilteredAchievements > achievementPageSize">
              <el-pagination
                v-model:current-page="achievementCurrentPage"
                v-model:page-size="achievementPageSize"
                :total="totalFilteredAchievements"
                :page-sizes="[12, 24, 48]"
                layout="prev, pager, next, total"
              />
            </div>
          </div>
        </el-card>

        <!-- 道具背包 - 折叠卡片 -->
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
        <el-card class="rank-card" shadow="hover">
          <div class="card-header">
            <h3>🏅 段位与特权</h3>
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
              <li v-for="entry in privilegeEntries" :key="entry.label">
                <span class="priv-icon">{{ entry.icon }}</span>
                <span class="priv-label">{{ entry.label }}</span>
                <span class="priv-value">{{ entry.value }}</span>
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
  </div>
</template>

<script setup>
import { ref, computed, reactive, onMounted } from 'vue';
import { ElMessage } from 'element-plus';
import { Search, ArrowDown } from '@element-plus/icons-vue';
import api from '@/api';
import LuckyCodeSubNav from '@/components/LuckyCodeSubNav.vue';
import { useUserStore } from '@/stores/user';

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

const achievements = ref([]);
const achievementTab = ref('all');
const achievementPageSize = ref(12);
const achievementCurrentPage = ref(1);
const checkingAchievements = ref(false);
const claimingAchievements = reactive({});
const claimingAll = ref(false);
const searchKeyword = ref('');
const inventoryExpanded = ref(false);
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

const ITEM_NAME_MAP = {
  hint_card: '提示卡',
  lucky_charm: '福禄符',
  doubler: '加倍卡',
  revive_ticket: '复活券',
  free_ticket_easy: '简单免费券',
  free_ticket_standard: '标准免费券',
  free_ticket_hell: '地狱免费券',
};

const ITEM_DESCRIPTION_MAP = {
  hint_card: '显示一个正确位置的内容',
  lucky_charm: '本期中奖率提升 20%',
  doubler: '中奖金额翻倍（最高 ×2）',
  revive_ticket: '未中奖返还 50% 投注',
};

const getItemName = (type) => ITEM_NAME_MAP[type] || type;
const getItemDescription = (type) => ITEM_DESCRIPTION_MAP[type];

const displayName = computed(() => userStore.user?.username || '神秘玩家');
const userAvatar = computed(() => userStore.user?.avatar || '');

const unlockedAchievements = computed(() =>
  achievements.value.filter((item) => item.is_unlocked)
);

const claimableAchievements = computed(() =>
  achievements.value.filter((item) => item.is_unlocked && !item.is_claimed)
);

const totalAchievementPoints = computed(() =>
  achievements.value.filter((a) => a.is_claimed).reduce((sum, a) => sum + (a.points || 0), 0)
);

const overallProgress = computed(() => {
  if (achievements.value.length === 0) return 0;
  const ratio = unlockedAchievements.value.length / achievements.value.length;
  return Math.min(100, Math.max(0, Number((ratio * 100).toFixed(1))));
});

const progressColor = computed(() => {
  const progress = overallProgress.value;
  if (progress >= 80) return '#75f1a8';
  if (progress >= 50) return '#ffd787';
  if (progress >= 20) return '#7877c6';
  return '#8c8c8c';
});

// 分类映射:将旧分类映射到新分类
const categoryMapping = {
  newbie: 'starter',
  sign_in: 'starter',
  lottery: 'gameplay',
  lucky_code: 'gameplay',
  fortune: 'wealth',
  rank: 'competition',
  unlucky: 'luck',
};

const totalFilteredAchievements = computed(() => {
  let result = [];

  // 搜索过滤
  if (searchKeyword.value.trim()) {
    result = achievements.value.filter((a) =>
      (a.name || '').toLowerCase().includes(searchKeyword.value.toLowerCase())
    );
  } else {
    // 标签过滤
    if (achievementTab.value === 'all') {
      result = achievements.value;
    } else if (achievementTab.value === 'claimable') {
      result = claimableAchievements.value;
    } else if (achievementTab.value === 'completed') {
      result = achievements.value.filter((item) => item.is_claimed);
    } else {
      // 映射旧分类到新分类
      result = achievements.value.filter((a) => {
        const mappedCategory = categoryMapping[a.category] || a.category;
        return mappedCategory === achievementTab.value;
      });
    }
  }

  return result.length;
});

const filteredAchievements = computed(() => {
  let result = [];

  // 搜索过滤
  if (searchKeyword.value.trim()) {
    result = achievements.value.filter((a) =>
      (a.name || '').toLowerCase().includes(searchKeyword.value.toLowerCase())
    );
  } else {
    // 标签过滤
    if (achievementTab.value === 'all') {
      result = achievements.value;
    } else if (achievementTab.value === 'claimable') {
      result = claimableAchievements.value;
    } else if (achievementTab.value === 'completed') {
      result = achievements.value.filter((item) => item.is_claimed);
    } else {
      result = achievements.value.filter((a) => {
        const mappedCategory = categoryMapping[a.category] || a.category;
        return mappedCategory === achievementTab.value;
      });
    }
  }

  // 可领取置顶排序
  result.sort((a, b) => {
    const aClaimable = a.is_unlocked && !a.is_claimed;
    const bClaimable = b.is_unlocked && !b.is_claimed;
    if (aClaimable && !bClaimable) return -1;
    if (!aClaimable && bClaimable) return 1;
    return 0;
  });

  // 分页
  const start = (achievementCurrentPage.value - 1) * achievementPageSize.value;
  const end = start + achievementPageSize.value;
  return result.slice(start, end);
});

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
  const data = privilegeSummary.value || {};
  const configs = [
    {
      key: 'daily_gifts',
      label: '每日礼包',
      icon: '📅',
      formatter: (v) => formatGiftBundle(v, '天') || '无可领取',
    },
    {
      key: 'weekly_gifts',
      label: '每周礼包',
      icon: '🗓️',
      formatter: (v) => formatGiftBundle(v, '周') || '无可领取',
    },
    {
      key: 'monthly_gifts',
      label: '每月礼包',
      icon: '🎁',
      formatter: (v) => formatGiftBundle(v, '月') || '无可领取',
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
      key: 'hint_discount',
      label: '提示卡折扣',
      icon: '💡',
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
      const hasKey = Object.prototype.hasOwnProperty.call(data, item.key);
      const value = item.formatter ? item.formatter(data[item.key], data) : data[item.key];
      if (value === undefined || value === null || value === '') return null;
      if (!hasKey && typeof value === 'string' && (value === '暂无' || value.startsWith('无'))) return null;
      return {
        label: item.label,
        icon: item.icon,
        value,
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

const loadData = async () => {
  try {
    const [statsRes, achievementsRes, inventoryRes, privilegeRes, rankRes] = await Promise.all([
      api.luckyCode.getPersonalStats().catch(() => null),
      api.luckyCode.getAchievements().catch(() => []),
      api.luckyCode.getInventory().catch(() => []),
      api.luckyCode.getPrivilegeSummary().catch(() => null),
      api.luckyCode.getMyRank().catch(() => null),
    ]);

    if (statsRes) stats.value = { ...stats.value, ...statsRes };
    // 兼容新成就API返回结构（AchievementListResponse）
    const achievementList = achievementsRes?.achievements || achievementsRes || [];
    achievements.value = (achievementList || []).map((a) => {
      const unlocked = typeof a?.is_unlocked === 'boolean'
        ? a.is_unlocked
        : Boolean(a?.unlocked_at)
      const claimed = typeof a?.is_claimed === 'boolean'
        ? a.is_claimed
        : Boolean(a?.claimed_at)
      return {
        ...a,
        code: a.achievement_code || a.code || '',
        // 标准化字段：只要已领取就强制视为已解锁
        is_unlocked: unlocked || claimed,
        is_claimed: claimed,
      }
    });
    inventory.value = inventoryRes || [];
    privilegeSummary.value = privilegeRes?.privileges || {};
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

const checkAchievements = async () => {
  checkingAchievements.value = true;
  try {
    await api.luckyCode.checkAchievements();
    ElMessage.success('成就状态已更新');
    await loadData();
  } catch (error) {
    console.error(error);
    ElMessage.error('检查成就失败');
  } finally {
    checkingAchievements.value = false;
  }
};

const claimAchievement = async (achievement) => {
  const code = achievement?.code || achievement?.achievement_code;
  if (!code) {
    ElMessage.error('未找到成就编号，无法领取');
    return;
  }
  claimingAchievements[code] = true;
  try {
    await api.luckyCode.claimAchievement(code);
    ElMessage.success('奖励已领取');
    await loadData();

  } catch (error) {
    console.error(error);
    ElMessage.error(error?.response?.data?.detail || '领取奖励失败');
  } finally {
    claimingAchievements[code] = false;
  }
};

const claimAllAchievements = async () => {
  if (claimableAchievements.value.length === 0) {
    ElMessage.warning('没有可领取的成就');
    return;
  }

  claimingAll.value = true;
  let successCount = 0;
  let failCount = 0;

  try {
    // 批量领取所有可领取的成就
    for (const achievement of claimableAchievements.value) {
      const code = achievement?.code || achievement?.achievement_code;
      if (!code) continue;

      try {
        await api.luckyCode.claimAchievement(code);
        successCount++;
      } catch (error) {
        console.error(`领取成就 ${code} 失败:`, error);
        failCount++;
      }
    }

    if (successCount > 0) {
      ElMessage.success(`成功领取 ${successCount} 个成就奖励`);
      await loadData();

    }

    if (failCount > 0) {
      ElMessage.warning(`${failCount} 个成就领取失败`);
    }
  } catch (error) {
    console.error(error);
    ElMessage.error('批量领取失败');
  } finally {
    claimingAll.value = false;
  }
};

onMounted(loadData);
</script>

<style scoped lang="scss">
@use './styles-override' as *;

.my-page {
  @include lucky-page-shell;
  padding-top: 12px;

  .overview-card {
    margin-bottom: 28px;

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
      gap: 20px;

      .avatar {
        box-shadow: 0 12px 24px rgba(0, 0, 0, 0.35);
      }

      .user-details {
        display: flex;
        flex-direction: column;
        gap: 8px;

        .welcome-text {
          font-size: 13px;
          color: rgba(240, 240, 248, 0.55);
          letter-spacing: 0.4px;
        }

        h2 {
          margin: 0;
          font-size: 30px;
          font-weight: 800;
          letter-spacing: 0.8px;
          @include gradient-text;
        }

        :deep(.el-tag) {
          border: none;
          background: rgba(42, 44, 64, 0.65);
          color: rgba(240, 240, 248, 0.9);
          font-weight: 700;
          letter-spacing: 0.4px;
        }
      }
    }

    .stats-grid {
      flex: 1;
      min-width: 300px;
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); // 更灵活的列宽
      gap: 14px;

      .stat-item {
        border-radius: 18px;
        padding: 18px;
        text-align: center;
        background: linear-gradient(135deg, rgba(32, 34, 48, 0.92), rgba(18, 18, 26, 0.9));
        border: 1px solid rgba(255, 226, 150, 0.12);

        .label {
          display: block;
          font-size: 13px;
          letter-spacing: 0.4px;
          color: rgba(240, 240, 248, 0.55);
          margin-bottom: 8px;
        }

        .value {
          font-size: 26px;
          font-weight: 800;
          letter-spacing: 0.6px;
          color: #fff5d6;

          &.profit {
            color: #75f1a8;
            text-shadow: 0 4px 12px rgba(117, 241, 168, 0.35);
          }

          &.loss {
            color: #ffa6a6;
            text-shadow: 0 4px 12px rgba(255, 120, 120, 0.35);
          }
        }
      }
    }
  }

  .content-grid {
    display: grid;
    grid-template-columns: 2fr 1fr; // 左侧占2/3，右侧占1/3
    gap: 24px;
    align-items: start;
    max-width: none;

    .left-column {
      display: flex;
      flex-direction: column;
      gap: 24px;
      min-width: 0;
    }

    .right-column {
      display: flex;
      flex-direction: column;
      gap: 24px;
      position: sticky;
      top: 30px;
      align-self: start;
    }
  }

  // 中等屏幕：调整比例
  @media (max-width: 1400px) {
    .content-grid {
      grid-template-columns: 1.5fr 1fr; // 左侧占 60%，右侧占 40%
    }
  }

  // 小屏幕：改为单列布局
  @media (max-width: 992px) {
    .content-grid {
      grid-template-columns: 1fr;

      .right-column {
        position: static; // 取消固定定位
      }
    }
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;

    h3 {
      @include section-title;
      margin: 0;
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

    .search-box {
      :deep(.el-input__wrapper) {
        border-radius: 20px;
      }
    }
  }

  // 成就进度总览卡片
  .achievement-overview-card {
    background: linear-gradient(150deg, rgba(32, 34, 48, 0.92), rgba(18, 18, 26, 0.95));
    border: 1px solid rgba(255, 226, 150, 0.18);
    box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35), inset 0 0 0 1px rgba(255, 226, 150, 0.08);

    .overview-content {
      display: flex;
      align-items: center;
      gap: 24px;
      flex-wrap: wrap;

      .progress-circle {
        flex-shrink: 0;

        :deep(.el-progress__text) {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 4px;

          .percentage-text {
            font-size: 28px;
            font-weight: 800;
            color: #fff5d6;
          }

          .percentage-label {
            font-size: 12px;
            color: rgba(240, 240, 248, 0.55);
          }
        }
      }

      .overview-stats {
        flex: 1;
        min-width: 280px;
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 16px;

        .stat-row {
          display: flex;
          flex-direction: column;
          gap: 6px;

          .stat-label {
            font-size: 13px;
            color: rgba(240, 240, 248, 0.55);
          }

          .stat-value {
            font-size: 22px;
            font-weight: 800;
            color: #fff5d6;

            &.highlight {
              color: #75f1a8;
            }

            &.claimable {
              color: #ffd787;
              animation: pulse 2s ease-in-out infinite;
            }
          }
        }
      }

      .overview-actions {
        flex-shrink: 0;
        display: flex;
        gap: 12px;
        width: 100%;
        margin-top: 8px;

        .el-button {
          flex: 1;
          font-weight: 600;
        }
      }
    }

    @media (max-width: 768px) {
      .overview-content {
        .progress-circle {
          margin: 0 auto;
        }

        .overview-stats {
          grid-template-columns: repeat(3, 1fr);
          width: 100%;
        }

        .overview-actions {
          flex-direction: column;

          .el-button {
            width: 100%;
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

  .achievement-stats {
    display: flex;
    align-items: center;
    gap: 14px;
    font-size: 13px;
    color: rgba(240, 240, 248, 0.65);
  }

  .achievements-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 18px;

    .achievement-item {
      display: flex;
      flex-direction: column;
      padding: 20px;
      border-radius: 20px;
      background: rgba(27, 30, 42, 0.82);
      border: 1px solid rgba(255, 226, 150, 0.12);
      box-shadow: 0 8px 20px rgba(0, 0, 0, 0.25), inset 0 0 0 1px rgba(255, 226, 150, 0.06);
      transition: all 0.3s ease;
      position: relative;
      overflow: hidden;

      &::before {
        content: '';
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        height: 4px;
        background: linear-gradient(90deg, transparent, rgba(255, 226, 150, 0.3), transparent);
        opacity: 0;
        transition: opacity 0.3s ease;
      }

      &:hover {
        transform: translateY(-4px);
        box-shadow: 0 12px 28px rgba(0, 0, 0, 0.35), inset 0 0 0 1px rgba(255, 226, 150, 0.12);
      }

      &.unlocked {
        background: linear-gradient(150deg, rgba(70, 114, 92, 0.28), rgba(27, 30, 42, 0.86));
        border-color: rgba(117, 241, 168, 0.25);

        &::before {
          background: linear-gradient(90deg, transparent, rgba(117, 241, 168, 0.4), transparent);
        }
      }

      &.claimable {
        border-color: rgba(255, 215, 0, 0.5);
        box-shadow: 0 8px 24px rgba(255, 215, 0, 0.2), 0 0 0 2px rgba(255, 215, 0, 0.15), inset 0 0 0 1px rgba(255, 215, 0, 0.1);
        animation: shimmer 3s ease-in-out infinite;

        &::before {
          opacity: 1;
          background: linear-gradient(90deg, transparent, rgba(255, 215, 0, 0.6), transparent);
          animation: glow-slide 2s ease-in-out infinite;
        }
      }

      &.locked {
        opacity: 0.7;

        .icon-wrapper {
          filter: grayscale(0.8);
        }
      }

      .icon-wrapper {
        width: 64px;
        height: 64px;
        border-radius: 18px;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 36px;
        background: radial-gradient(circle at 35% 35%, rgba(255, 240, 200, 0.55), rgba(212, 175, 55, 0.24));
        box-shadow: inset 0 0 0 1px rgba(255, 236, 179, 0.16), 0 4px 12px rgba(0, 0, 0, 0.25);
        margin-bottom: 16px;
        position: relative;

        .icon-bg {
          position: absolute;
          inset: 0;
          border-radius: 18px;
          background: radial-gradient(circle at 35% 35%, rgba(255, 240, 200, 0.55), rgba(212, 175, 55, 0.24));
          animation: icon-pulse 3s ease-in-out infinite;
        }

        .icon-content {
          position: relative;
          z-index: 1;
        }
      }

      .achievement-info {
        flex: 1;
        display: flex;
        flex-direction: column;
        gap: 10px;

        .achievement-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;

          .achievement-title {
            flex: 1;
            margin: 0;
            font-size: 17px;
            font-weight: 700;
            color: #fff5d6;
            line-height: 1.4;
          }

          .status-tag {
            flex-shrink: 0;
            border: none;
            font-weight: 600;
            font-size: 11px;
            padding: 4px 10px;

            &.locked-tag {
              background: rgba(140, 140, 140, 0.25);
              color: rgba(240, 240, 248, 0.65);
            }

            &.claimed-tag {
              background: rgba(117, 241, 168, 0.2);
              color: #75f1a8;
            }

            &.claimable-tag {
              background: rgba(255, 215, 0, 0.25);
              color: #ffd700;
              animation: tag-pulse 2s ease-in-out infinite;
            }
          }
        }

        .achievement-desc {
          margin: 0;
          font-size: 13px;
          color: rgba(240, 240, 248, 0.65);
          line-height: 1.6;
        }

        .achievement-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-top: auto;
          padding-top: 8px;

          .achievement-reward {
            display: flex;
            align-items: center;
            gap: 8px;
            flex: 1;

            .reward-icon {
              font-size: 16px;
            }

            .reward-points {
              font-size: 14px;
              font-weight: 700;
              color: #ffd787;
            }

            .reward-extra {
              font-size: 12px;
              color: rgba(240, 240, 248, 0.55);
            }
          }

          .claim-btn {
            flex-shrink: 0;
            font-weight: 700;
            animation: button-pulse 2s ease-in-out infinite;
          }
        }
      }
    }
  }

  // 动画效果
  @keyframes shimmer {
    0%, 100% {
      box-shadow: 0 8px 24px rgba(255, 215, 0, 0.2), 0 0 0 2px rgba(255, 215, 0, 0.15), inset 0 0 0 1px rgba(255, 215, 0, 0.1);
    }
    50% {
      box-shadow: 0 8px 28px rgba(255, 215, 0, 0.35), 0 0 0 2px rgba(255, 215, 0, 0.25), inset 0 0 0 1px rgba(255, 215, 0, 0.2);
    }
  }

  @keyframes glow-slide {
    0% {
      transform: translateX(-100%);
    }
    100% {
      transform: translateX(100%);
    }
  }

  @keyframes pulse {
    0%, 100% {
      opacity: 1;
    }
    50% {
      opacity: 0.7;
    }
  }

  @keyframes tag-pulse {
    0%, 100% {
      transform: scale(1);
      opacity: 1;
    }
    50% {
      transform: scale(1.05);
      opacity: 0.85;
    }
  }

  @keyframes button-pulse {
    0%, 100% {
      transform: scale(1);
    }
    50% {
      transform: scale(1.03);
    }
  }

  @keyframes icon-pulse {
    0%, 100% {
      opacity: 0.8;
      transform: scale(1);
    }
    50% {
      opacity: 1;
      transform: scale(1.05);
    }
  }

  .inventory-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 14px;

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
        grid-template-columns: 28px 1fr auto;
        align-items: center;
        gap: 10px;
        font-size: 13px;
        color: rgba(240, 240, 248, 0.7);

        .priv-icon {
          font-size: 16px;
        }

        .priv-label {
          letter-spacing: 0.3px;
        }

        .priv-value {
          @include pill-badge(rgba(255, 236, 179, 0.2), #ffeaa0);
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

  .empty-block {
    padding: 32px 0;
    text-align: center;

    :deep(.el-empty__description) {
      color: rgba(240, 240, 248, 0.6);
    }
  }
  /* 成就系统增强样式 */
  .achievement-controls {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 0;
    margin: 16px 0;
    border-bottom: 1px solid rgba(120, 119, 198, 0.1);

    .filter-info {
      display: flex;
      align-items: center;
      gap: 16px;
      font-size: 13px;
      color: rgba(240, 240, 248, 0.65);
    }
  }

  .achievement-pagination {
    display: flex;
    justify-content: center;
    padding: 20px 0;
    margin-top: 20px;
    border-top: 1px solid rgba(120, 119, 198, 0.1);
  }

  /* 成就标签页增强样式 */
  .achievement-tabs {
    margin: 16px 0;

    :deep(.el-tabs__nav-wrap) {
      background: rgba(18, 18, 26, 0.5);
      border-radius: 12px;
      padding: 8px;
    }

    :deep(.el-tabs__item) {
      padding: 0;
      height: auto;
      line-height: normal;
      border: none;
      color: rgba(240, 240, 248, 0.65);
      transition: all 0.3s ease;
    }

    :deep(.el-tabs__item.is-active) {
      color: #fff5d6;

      .tab-label {
        background: linear-gradient(135deg, rgba(255, 236, 179, 0.25), rgba(255, 226, 150, 0.15));
        border-color: rgba(255, 215, 0, 0.5);
        box-shadow: 0 4px 12px rgba(255, 215, 0, 0.25);
      }

      .tab-icon {
        transform: scale(1.15);
        filter: drop-shadow(0 2px 4px rgba(255, 215, 0, 0.4));
      }
    }

    :deep(.el-tabs__item:hover) {
      color: rgba(255, 245, 214, 0.9);

      .tab-label {
        background: rgba(255, 236, 179, 0.15);
        transform: translateY(-2px);
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
      }

      .tab-icon {
        transform: scale(1.08);
      }
    }

    :deep(.el-tabs__active-bar) {
      display: none;
    }

    .tab-label {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 10px 16px;
      border-radius: 10px;
      background: rgba(27, 30, 42, 0.6);
      border: 1px solid rgba(255, 226, 150, 0.15);
      transition: all 0.3s ease;
      font-size: 14px;
      font-weight: 600;
      white-space: nowrap;
      cursor: pointer;
    }

    .tab-icon {
      font-size: 18px;
      line-height: 1;
      transition: all 0.3s ease;
      filter: drop-shadow(0 1px 2px rgba(0, 0, 0, 0.3));
    }
  }
}
</style>
