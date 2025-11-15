<template>
  <div class="leaderboard-page">
    <LuckyCodeSubNav />
    
    <div class="page-header">
      <div class="title-block">
        <p class="subtitle">排行榜</p>
        <h1>🏆 实力排行</h1>
        <p class="description">查看各维度TOP玩家表现 · 竞争榜单 · 追逐荣耀</p>
      </div>
      <div class="control-panel section-card">
        <div class="control-group">
          <span class="label">榜单类型</span>
          <el-segmented v-model="leaderboardType" :options="leaderboardTypes" size="large" />
        </div>
        <div class="control-group" v-if="showPeriodFilter">
          <span class="label">统计周期</span>
          <el-radio-group v-model="period" @change="loadLeaderboard" class="period-group">
            <el-radio-button label="daily">今日</el-radio-button>
            <el-radio-button label="weekly">本周</el-radio-button>
            <el-radio-button label="monthly">本月</el-radio-button>
            <el-radio-button label="all_time">总榜</el-radio-button>
          </el-radio-group>
        </div>
        <div v-else class="control-hint">
          <el-tag size="small" type="info">该榜单展示长期累计表现</el-tag>
        </div>
      </div>
    </div>

    <!-- 我的排名 -->
    <el-card v-if="myRank" class="my-rank-card section-card" shadow="hover">
      <div class="my-rank-content">
        <div class="rank-badge">
          <span class="rank-number">{{ myRank.rank }}</span>
          <span class="rank-label">我的排名</span>
        </div>
        <div class="rank-details">
          <div class="detail-item">
            <span class="label">{{ getMetricLabel() }}：</span>
            <span class="value">{{ formatMetricValue(myRank.metric_value) }}</span>
          </div>
        </div>
      </div>
    </el-card>

    <!-- 排行榜列表 -->
    <el-card class="leaderboard-card section-card" shadow="hover">
      <div class="card-header leaderboard-header">
        <h3>榜单列表</h3>
        <el-button size="small" type="primary" plain @click="toggleSortOrder">
          {{ sortDescending ? '排序：高→低' : '排序：低→高' }}
        </el-button>
      </div>
      <el-table 
        :data="leaderboardData" 
        v-loading="loading"
        :row-class-name="tableRowClassName"
      >
        <el-table-column label="排名" width="100">
          <template #default="{ row }">
            <div class="rank-cell">
              <span v-if="row.rank <= 3" class="medal">{{ getMedalEmoji(row.rank) }}</span>
              <span v-else class="rank-number">{{ row.rank }}</span>
            </div>
          </template>
        </el-table-column>

        <el-table-column label="用户" width="200">
          <template #default="{ row }">
            <div class="user-cell">
              <el-avatar :size="40" :src="row.avatar_url" />
              <div class="user-info">
                <div class="username">{{ row.username }}</div>
                <el-tag v-if="row.user_rank" size="small" :type="getRankType(row.user_rank)">
                  {{ mapRankName(row.user_rank) }}
                </el-tag>
              </div>
            </div>
          </template>
        </el-table-column>

        <el-table-column :label="getMetricLabel()" width="150">
          <template #default="{ row }">
            <div class="metric-cell">
              <span :class="['metric-value', getMetricClass(row.metric_value)]">
                {{ formatMetricValue(row.metric_value) }}
              </span>
            </div>
          </template>
        </el-table-column>

        <!-- 盈利榜额外信息 -->
        <template v-if="leaderboardType === 'profit'">
          <el-table-column label="总投注" width="120">
            <template #default="{ row }">{{ formatCurrency(row.total_bet) }}</template>
          </el-table-column>
          <el-table-column label="总奖金" width="120">
            <template #default="{ row }">{{ formatCurrency(row.total_prize) }}</template>
          </el-table-column>
          <el-table-column label="回报率" width="100">
            <template #default="{ row }">
              <el-tag :type="row.total_bet > 0 && (row.metric_value / row.total_bet * 100) > 0 ? 'success' : 'danger'" size="small">
                {{ row.total_bet > 0 ? ((row.metric_value / row.total_bet * 100).toFixed(1)) : '0' }}%
              </el-tag>
            </template>
          </el-table-column>
        </template>

        <!-- 胜场榜额外信息 -->
        <template v-if="leaderboardType === 'wins'">
          <el-table-column label="简单模式" width="100">
            <template #default="{ row }">{{ formatNumber(row.easy_wins || 0) }}</template>
          </el-table-column>
          <el-table-column label="标准模式" width="100">
            <template #default="{ row }">{{ formatNumber(row.standard_wins || 0) }}</template>
          </el-table-column>
          <el-table-column label="地狱模式" width="100">
            <template #default="{ row }">{{ formatNumber(row.hell_wins || 0) }}</template>
          </el-table-column>
        </template>

        <!-- 积分榜额外信息 -->
        <template v-if="leaderboardType === 'points'">
          <el-table-column label="段位" width="120">
            <template #default="{ row }">
              <el-tag :type="getRankType(row.user_rank)">
                {{ mapRankName(row.user_rank || 'bronze') }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="等级" width="80">
            <template #default="{ row }">Lv.{{ row.level || 1 }}</template>
          </el-table-column>
        </template>
      </el-table>
    </el-card>

    <!-- 数据可视化 -->
    <el-card v-if="showChart" class="chart-card section-card" shadow="hover">
      <div id="leaderboard-chart" class="chart-container"></div>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue';
import { ElMessage } from 'element-plus';
import * as echarts from 'echarts';
import LuckyCodeSubNav from '@/components/LuckyCodeSubNav.vue';
import api from '@/api';

// 数据
const leaderboardType = ref('profit');
const period = ref('all_time');
const leaderboardRaw = ref([]);
const myRank = ref(null);
const loading = ref(false);
const showChart = ref(true);
const sortDescending = ref(true);
const leaderboardData = computed(() => {
  const list = leaderboardRaw.value ? [...leaderboardRaw.value] : [];
  return sortDescending.value ? list : list.slice().reverse();
});

const leaderboardTypes = [
  { label: '💰 盈利榜', value: 'profit' },
  { label: '🏅 胜场榜', value: 'wins' },
  { label: '🔥 连胜榜', value: 'streak' },
  { label: '⭐ 积分榜', value: 'points' }
];

const showPeriodFilter = computed(() => !['streak', 'points'].includes(leaderboardType.value));

// 监听类型变化
watch(leaderboardType, () => {
  loadLeaderboard();
});
watch(sortDescending, () => {
  nextTick(() => renderChart());
});

// 初始化
onMounted(async () => {
  await loadLeaderboard();
});

// 加载排行榜
const loadLeaderboard = async () => {
  loading.value = true;
  try {
    const params = {
      leaderboard_type: leaderboardType.value,
      limit: 100
    };
    if (showPeriodFilter.value) {
      params.period = period.value;
    }

    const res = await api.luckyCode.getLeaderboard(params);

    leaderboardRaw.value = res?.items || [];
    myRank.value = res?.my_rank
      ? {
          rank: res.my_rank,
          metric_value: res.my_metric_value
        }
      : null;

    await nextTick();
    renderChart();
  } catch (error) {
    console.error('加载排行榜失败', error);
    ElMessage.error('加载排行榜失败');
  } finally {
    loading.value = false;
  }
};

// 渲染图表
let chartInstance = null;

const resizeChart = () => {
  if (chartInstance) {
    chartInstance.resize();
  }
};

const toggleSortOrder = () => {
  sortDescending.value = !sortDescending.value;
};

const renderChart = () => {
  const dataSource = leaderboardData.value;
  if (!showChart.value || dataSource.length === 0) return;

  const chartDom = document.getElementById('leaderboard-chart');
  if (!chartDom) return;

  if (chartInstance) {
    window.removeEventListener('resize', resizeChart);
    chartInstance.dispose();
    chartInstance = null;
  }

  chartInstance = echarts.init(chartDom);

  const option = {
    backgroundColor: 'transparent',
    textStyle: {
      color: '#f0f0f5',
      fontFamily: 'Inter, "PingFang SC", sans-serif'
    },
    title: {
      text: getChartTitle(),
      left: 'center',
      top: 10,
      textStyle: {
        color: '#f7f3dc',
        fontSize: 18,
        fontWeight: 700,
        textShadowColor: 'rgba(0,0,0,0.45)',
        textShadowBlur: 6,
        textShadowOffsetX: 0,
        textShadowOffsetY: 2
      }
    },
    tooltip: {
      trigger: 'axis',
      backgroundColor: 'rgba(26, 28, 42, 0.92)',
      borderColor: 'rgba(212, 175, 55, 0.35)',
      borderWidth: 1,
      textStyle: {
        color: '#f7f3dc'
      },
      axisPointer: {
        type: 'shadow',
        shadowStyle: {
          color: 'rgba(212, 175, 55, 0.12)'
        }
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '6%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: dataSource.slice(0, 20).map(item => item.username),
      axisLabel: {
        rotate: 35,
        interval: 0,
        color: 'rgba(240, 240, 248, 0.78)',
        fontSize: 12
      },
      axisLine: {
        lineStyle: {
          color: 'rgba(212, 175, 55, 0.25)'
        }
      },
      axisTick: {
        show: false
      }
    },
    yAxis: {
      type: 'value',
      name: getMetricLabel(),
      nameTextStyle: {
        color: 'rgba(240, 240, 248, 0.7)',
        fontSize: 12,
        padding: [0, 0, 8, 0]
      },
      axisLabel: {
        color: 'rgba(240, 240, 248, 0.7)',
        formatter: (value) => formatNumber(value)
      },
      splitLine: {
        lineStyle: {
          color: 'rgba(212, 175, 55, 0.12)'
        }
      }
    },
    series: [
      {
        name: getMetricLabel(),
        type: 'bar',
        data: dataSource.slice(0, 20).map(item => item.metric_value),
        itemStyle: {
          borderRadius: [6, 6, 0, 0],
          color: (params) => {
            const colors = [
              'linear-gradient(180deg, #ffeaa0 0%, #d4af37 100%)',
              'linear-gradient(180deg, #d9dcdf 0%, #a7b0b8 100%)',
              'linear-gradient(180deg, #ffcf9f 0%, #cd7f32 100%)',
              'linear-gradient(180deg, #5c6aff 0%, #3b47c5 100%)'
            ];
            return params.dataIndex < 3 ? colors[params.dataIndex] : colors[3];
          }
        },
        label: {
          show: true,
          position: 'top',
          formatter: (params) => formatMetricValue(params.value),
          color: '#ffeaa0',
          fontWeight: 700,
          textBorderColor: 'rgba(10, 12, 20, 0.8)',
          textBorderWidth: 2,
          textShadowColor: 'rgba(0, 0, 0, 0.45)',
          textShadowBlur: 6
        }
      }
    ]
  };

  chartInstance.setOption(option, true);

  window.addEventListener('resize', resizeChart);
};

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeChart);
  if (chartInstance) {
    chartInstance.dispose();
    chartInstance = null;
  }
});

// 表格行样式
const tableRowClassName = ({ row }) => {
  if (row.rank === 1) return 'first-place';
  if (row.rank === 2) return 'second-place';
  if (row.rank === 3) return 'third-place';
  return '';
};

// 辅助函数
const getMetricLabel = () => {
  const labels = {
    profit: '净盈利',
    wins: '胜场',
    streak: '最高连胜',
    points: '积分'
  };
  return labels[leaderboardType.value] || '';
};

const getChartTitle = () => {
  const titles = {
    profit: '盈利 TOP 20',
    wins: '胜场 TOP 20',
    streak: '连胜 TOP 20',
    points: '积分 TOP 20'
  };
  return titles[leaderboardType.value] || '';
};

const toNumeric = (value) => {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
};

const formatNumber = (value) => toNumeric(value).toLocaleString('zh-CN');

const formatCurrency = (value, { withSign = false } = {}) => {
  const numeric = toNumeric(value);
  if (withSign) {
    if (numeric === 0) return '0 灵石';
    const sign = numeric > 0 ? '+' : '-';
    return `${sign}${formatNumber(Math.abs(numeric))} 灵石`;
  }
  return `${formatNumber(numeric)} 灵石`;
};

const formatMetricValue = (value) => {
  if (leaderboardType.value === 'profit') {
    return formatCurrency(value, { withSign: true });
  }
  return formatNumber(value);
};

const getMetricClass = (value) => {
  if (leaderboardType.value === 'profit') {
    return value >= 0 ? 'profit' : 'loss';
  }
  return '';
};

const getMedalEmoji = (rank) => {
  const medals = {
    1: '🥇',
    2: '🥈',
    3: '🥉'
  };
  return medals[rank] || '';
};

const rankNameMap = {
  bronze: '炼气期',
  silver: '筑基期',
  gold: '金丹期',
  platinum: '元婴期',
  diamond: '化神期',
  king: '化神期'
};

const mapRankName = (rank) => rankNameMap[rank] || rank;

const getRankType = (rank) => {
  const types = {
    bronze: 'info',
    silver: '',
    gold: 'warning',
    platinum: 'primary',
    diamond: 'danger'
  };
  return types[rank] || 'info';
};
</script>

<style scoped lang="scss">
@use './styles-override' as *;

.leaderboard-page {
  @include lucky-page-shell;
  padding-top: 12px;

  .section-card {
    margin-bottom: 24px;
  }

  .page-header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 24px;
    margin-bottom: 24px;

    .title-block {
      max-width: 60%;

      .subtitle {
        margin: 0 0 8px;
        font-size: 14px;
        letter-spacing: 2px;
        text-transform: uppercase;
        color: rgba(255, 236, 179, 0.75);
      }

      h1 {
        margin: 0 0 12px;
        font-size: 30px;
        font-weight: 800;
        letter-spacing: 0.8px;
        color: #f7f3dc;
        text-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
      }

      .description {
        margin: 0;
        font-size: 14px;
        line-height: 1.6;
        color: rgba(240, 240, 248, 0.68);
      }
    }

    .control-panel {
      @include glass-card;
      border: 1px solid rgba(212, 175, 55, 0.22);
      border-radius: 20px;
      padding: 20px 24px;
      min-width: 320px;
      display: flex;
      flex-direction: column;
      gap: 18px;
      box-shadow: 0 18px 36px rgba(0, 0, 0, 0.38);

      .control-group {
        display: flex;
        flex-direction: column;
        gap: 12px;

        .label {
          font-size: 12px;
          letter-spacing: 1px;
          text-transform: uppercase;
          color: rgba(240, 240, 248, 0.65);
        }

        :deep(.el-segmented) {
          background: rgba(18, 20, 30, 0.78);
          padding: 6px;
          border-radius: 14px;
          border: 1px solid rgba(212, 175, 55, 0.16);
          box-shadow: inset 0 0 0 1px rgba(255, 236, 179, 0.06);
          position: relative;
          overflow: visible;

          .el-segmented__indicator {
            display: none !important;
          }

          .el-segmented__item {
            color: rgba(240, 240, 248, 0.75);
            font-weight: 600;
            border-radius: 12px;
            transition: $transition;
            border: 1px solid transparent;
            box-shadow: none;
            position: relative;
            background: transparent !important;
            min-height: 36px;

            &:focus-visible {
              outline: none;
              box-shadow: 0 0 0 2px rgba(212, 175, 55, 0.25);
            }

            &:hover {
              background: rgba(212, 175, 55, 0.12);
              color: #f7f3dc;
            }

            &::after,
            &::before {
              display: none !important;
            }

            &.is-selected {
              background: linear-gradient(135deg, $primary-color 0%, $secondary-color 100%) !important;
              box-shadow: 0 10px 24px rgba(212, 175, 55, 0.26);
              border-color: transparent !important;
              outline: none !important;
              color: #1f1505 !important;
              font-weight: 700;
              transform: translateY(-1px);
            }
          }

          .el-segmented__item.is-selected .el-segmented__item-label {
            background: transparent !important;
            border-radius: 10px;
            box-shadow: none;
            color: inherit;
            font-weight: inherit;
            position: relative;
            z-index: 2;
          }

          .el-segmented__group,
          .el-segmented__wrapper {
            background: transparent;
          }

          .el-segmented__content {
            border: none !important;
            background: transparent !important;
          }
        }

        .period-group {
          display: flex;
          flex-wrap: wrap;
          gap: 10px;

          :deep(.el-radio-button__inner) {
            background: rgba(24, 26, 40, 0.78);
            border: 1px solid rgba(212, 175, 55, 0.16);
            color: rgba(240, 240, 248, 0.7);
            transition: $transition;
          }

          :deep(.el-radio-button__original-radio:checked + .el-radio-button__inner) {
            background: linear-gradient(135deg, $primary-color 0%, $secondary-color 100%);
            color: #1a1b22;
            box-shadow: 0 10px 24px rgba(212, 175, 55, 0.26);
          }
        }
      }

      .control-panel .control-hint {
        color: rgba(240, 240, 248, 0.65);
        font-size: 12px;
        letter-spacing: 0.4px;
      }
    }
  }

  .my-rank-card {
    background: linear-gradient(135deg, rgba(212, 175, 55, 0.25), rgba(26, 28, 42, 0.88));
    border: 1px solid rgba(212, 175, 55, 0.2);

    .my-rank-content {
      display: flex;
      align-items: center;
      gap: 28px;
      color: #f7f3dc;

      .rank-badge {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        min-width: 120px;
        padding: 16px;
        border-radius: 16px;
        background: rgba(18, 20, 32, 0.55);
        border: 1px solid rgba(212, 175, 55, 0.22);
        box-shadow: inset 0 0 0 1px rgba(255, 236, 179, 0.08);

        .rank-number {
          font-size: 42px;
          font-weight: 800;
        }

        .rank-label {
          margin-top: 6px;
          font-size: 13px;
          letter-spacing: 0.6px;
          color: rgba(240, 240, 248, 0.7);
        }
      }

      .rank-details {
        flex: 1;

        .detail-item {
          display: flex;
          align-items: baseline;
          gap: 8px;
          font-size: 16px;

          .label {
            color: rgba(240, 240, 248, 0.68);
            letter-spacing: 0.3px;
          }

          .value {
            font-weight: 700;
            font-size: 24px;
            color: #ffeaa0;
            letter-spacing: 0.6px;
          }
        }
      }
    }
  }

  .leaderboard-card {
    .leaderboard-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 16px;

      h3 {
        margin: 0;
        font-size: 18px;
        color: #f7f3dc;
        letter-spacing: 0.4px;
      }

      :deep(.el-button) {
        border-radius: 999px;
        border: 1px solid rgba(212, 175, 55, 0.45);
        background: rgba(24, 26, 40, 0.75);
        color: #ffeaa0;
        font-weight: 600;
        box-shadow: 0 8px 14px rgba(0, 0, 0, 0.35);
        transition: $transition;

        &:hover {
          background: rgba(212, 175, 55, 0.18);
          color: #1f1505;
        }

        &.el-button--primary {
          background: rgba(24, 26, 40, 0.75);
          color: #ffeaa0;
          border-color: rgba(212, 175, 55, 0.45);
        }
      }
    }

    .rank-cell {
      display: flex;
      align-items: center;
      justify-content: center;

      .medal {
        font-size: 30px;
      }

      .rank-number {
        font-size: 18px;
        font-weight: 700;
        color: #f7f3dc;
      }
    }

    .user-cell {
      display: flex;
      align-items: center;
      gap: 12px;

      .user-info {
        .username {
          font-weight: 700;
          margin-bottom: 4px;
          color: #f7f3dc;
        }
      }
    }

    .metric-cell {
      .metric-value {
        font-size: 18px;
        font-weight: 700;
        letter-spacing: 0.4px;
        color: #ffeaa0;

        &.profit {
          color: #75f1a8;
        }

        &.loss {
          color: #ff9c9c;
        }
      }
    }

    :deep(.first-place td) {
      background: rgba(212, 175, 55, 0.18) !important;
    }

    :deep(.second-place td) {
      background: rgba(192, 192, 192, 0.12) !important;
    }

    :deep(.third-place td) {
      background: rgba(205, 127, 50, 0.12) !important;
    }
  }

  .chart-card {
    .chart-container {
      width: 100%;
      height: 420px;
    }
  }

  :deep(.el-table) {
    --el-table-text-color: rgba(240, 240, 248, 0.85);
    --el-table-header-text-color: #ffeaa0;
    --el-table-header-background-color: rgba(24, 26, 34, 0.9);
    --el-table-border-color: rgba(255, 236, 179, 0.08);
    --el-table-row-hover-background-color: rgba(212, 175, 55, 0.12);
  }

  :deep(.el-table__header-wrapper),
  :deep(.el-table__body-wrapper) {
    background: transparent;
  }

  :deep(.el-table tr.el-table__row) {
    background: rgba(20, 22, 32, 0.78);
  }

  :deep(.el-table th.el-table__cell) {
    background: rgba(26, 28, 40, 0.9) !important;
    font-weight: 700;
    letter-spacing: 0.3px;
  }

  :deep(.el-table__inner-wrapper::before) {
    background-color: transparent;
  }

  :deep(.el-tag.el-tag--danger) {
    background: rgba(235, 87, 87, 0.18);
    color: #ff9c9c;
  }

  // 移动端优化
  @media (max-width: 768px) {
    padding: 0 12px;

    .page-header {
      flex-direction: column;
      gap: 16px;
      margin-bottom: 16px;

      .title-block {
        max-width: 100%;

        .subtitle {
          font-size: 12px;
          margin-bottom: 6px;
        }

        h1 {
          font-size: 24px;
          margin-bottom: 8px;
        }

        .description {
          font-size: 13px;
        }
      }

      .control-panel {
        width: 100%;
        min-width: auto;
        max-width: 100%;
        padding: 16px;
        border-radius: 16px;
        gap: 14px;
        overflow: hidden;

        .control-group {
          gap: 10px;
          width: 100%;

          .label {
            font-size: 11px;
          }

          :deep(.el-segmented) {
            padding: 4px;
            border-radius: 12px;
            width: 100%;
            max-width: 100%;
            overflow-x: auto;

            .el-segmented__item {
              min-height: 32px;
              font-size: 12px;
              padding: 0 8px;
              flex: 1;
              min-width: 0;
            }
          }

          .period-group {
            gap: 8px;
            display: grid;
            grid-template-columns: repeat(2, 1fr);

            :deep(.el-radio-button) {
              .el-radio-button__inner {
                width: 100%;
                padding: 8px 10px;
                font-size: 13px;
              }
            }
          }
        }
      }
    }

    .section-card {
      margin-bottom: 16px;
    }

    .my-rank-card {
      .my-rank-content {
        flex-direction: column;
        gap: 16px;
        text-align: center;

        .rank-badge {
          min-width: 100px;
          padding: 12px;

          .rank-number {
            font-size: 36px;
          }

          .rank-label {
            font-size: 12px;
          }
        }

        .rank-details {
          width: 100%;

          .detail-item {
            font-size: 14px;

            .label {
              font-size: 13px;
            }

            .value {
              font-size: 15px;
            }
          }
        }
      }
    }

    .leaderboard-card {
      .card-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 12px;

        h3 {
          font-size: 16px;
        }

        .el-button {
          width: 100%;
        }
      }

      // 表格优化 - 隐藏部分列，只显示核心信息
      :deep(.el-table) {
        font-size: 13px;

        .el-table__header-wrapper {
          th {
            padding: 10px 0;
          }
        }

        .el-table__body-wrapper {
          td {
            padding: 10px 0;
          }
        }

        // 排名列
        .el-table__cell:nth-child(1) {
          width: 60px !important;

          .rank-cell {
            .medal {
              font-size: 20px;
            }

            .rank-number {
              font-size: 14px;
            }
          }
        }

        // 用户列
        .el-table__cell:nth-child(2) {
          .user-cell {
            gap: 8px;

            .el-avatar {
              width: 32px !important;
              height: 32px !important;
            }

            .user-info {
              .username {
                font-size: 13px;
              }

              .el-tag {
                font-size: 10px;
                padding: 0 4px;
                height: 18px;
                line-height: 18px;
              }
            }
          }
        }

        // 指标列
        .el-table__cell:nth-child(3) {
          .metric-cell {
            .metric-value {
              font-size: 15px;
            }
          }
        }

        // 隐藏额外列（在移动端）
        .el-table__cell:nth-child(n+4) {
          display: none !important;
        }
      }
    }

    .chart-card {
      .chart-container {
        height: 300px;
      }
    }
  }

  // 超小屏幕优化
  @media (max-width: 480px) {
    .page-header {
      .title-block {
        h1 {
          font-size: 20px;
        }

        .description {
          font-size: 12px;
        }
      }

      .control-panel {
        padding: 12px;

        .control-group {
          :deep(.el-segmented__item) {
            font-size: 11px;
            padding: 0 6px;
          }

          .period-group {
            gap: 6px;

            :deep(.el-radio-button__inner) {
              padding: 6px 6px;
              font-size: 11px;
            }
          }
        }
      }
    }

    .leaderboard-card {
      :deep(.el-table) {
        font-size: 12px;

        .el-table__cell:nth-child(1) {
          width: 50px !important;
        }

        .user-cell {
          .user-info {
            .username {
              font-size: 12px;
              max-width: 80px;
              overflow: hidden;
              text-overflow: ellipsis;
              white-space: nowrap;
            }
          }
        }

        .metric-cell {
          .metric-value {
            font-size: 14px;
          }
        }
      }
    }
  }
}
</style>
