<template>
  <div class="admin-page">
    <div class="page-hero">
      <div class="hero-grid">
        <div class="title-block">
          <p class="subtitle">运营控制台</p>
          <h1>幸运密码管理面板</h1>
          <p class="description">
            实时监控奖池健康度、玩家活跃度与盈利表现，快速执行管理操作
          </p>

          <div class="hero-highlights" v-if="overview">
            <div class="highlight-card">
              <span class="label">总投注额</span>
              <span class="value">{{ formatCurrency(overview?.total_bet_amount ?? 0) }}</span>
            </div>
            <div class="highlight-card">
              <span class="label">历史开奖期</span>
              <span class="value">{{ formatNumber(overview?.total_draws ?? 0) }}</span>
            </div>
            <div class="highlight-card">
              <span class="label">活跃玩家(7天)</span>
              <span class="value">{{ formatNumber(overview?.active_users_7d ?? 0) }}</span>
            </div>
          </div>
        </div>

        <div class="hero-metrics" v-if="overview">
          <div class="metric-card">
            <span class="label">当前奖池</span>
            <span class="value">{{ formatCurrency(overview?.current_pool_total ?? 0) }}</span>
          </div>
          <div class="metric-card">
            <span class="label">累积大奖</span>
            <span class="value accent">{{ formatCurrency(overview?.jackpot_amount ?? 0) }}</span>
          </div>
          <div class="metric-card">
            <span class="label">盈利率</span>
            <span class="value" :class="overview?.profit_rate >= 0 ? 'positive' : 'negative'">
              {{ (overview?.profit_rate ?? 0).toFixed(2) }}%
            </span>
          </div>
        </div>
      </div>
    </div>

    <!-- 统计总览 -->
    <el-card class="overview-card section-card" shadow="hover" v-loading="loadingOverview">
      <h2>📊 数据统计总览</h2>

      <div class="stats-grid" v-if="overview">
        <div class="stat-card">
          <div class="stat-icon">🎲</div>
          <div class="stat-content">
            <div class="stat-value">{{ formatNumber(overview?.total_bets) }}</div>
            <div class="stat-label">总投注数</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">💰</div>
          <div class="stat-content">
            <div class="stat-value">{{ formatCurrency(overview?.total_bet_amount) }}</div>
            <div class="stat-label">总投注额</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">🎯</div>
          <div class="stat-content">
            <div class="stat-value">{{ formatNumber(overview?.total_draws) }}</div>
            <div class="stat-label">总开奖期数</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">🏆</div>
          <div class="stat-content">
            <div class="stat-value">{{ formatNumber(overview?.total_prizes) }}</div>
            <div class="stat-label">总中奖人次</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">💎</div>
          <div class="stat-content">
            <div class="stat-value">{{ formatCurrency(overview?.total_prize_amount) }}</div>
            <div class="stat-label">总中奖金额</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">👥</div>
          <div class="stat-content">
            <div class="stat-value">{{ formatNumber(overview?.total_users) }}</div>
            <div class="stat-label">总用户数</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">🔥</div>
          <div class="stat-content">
            <div class="stat-value">{{ formatNumber(overview?.active_users_7d) }}</div>
            <div class="stat-label">活跃用户(7天)</div>
          </div>
        </div>

        <div class="stat-card">
          <div class="stat-icon">📈</div>
          <div class="stat-content">
            <div class="stat-value">
              <span :class="overview?.profit_rate >= 0 ? 'positive' : 'negative'">
                {{ (overview?.profit_rate ?? 0).toFixed(2) }}%
              </span>
            </div>
            <div class="stat-label">盈利率(RTP)</div>
          </div>
        </div>
      </div>
    </el-card>

    <el-tabs v-model="activeTab" class="admin-tabs">
      <!-- 配置管理 -->
      <el-tab-pane label="⚙️ 配置管理" name="config">
        <!-- 模式配置 -->
        <el-card shadow="hover" class="section-card">
          <h3>模式配置</h3>

          <div class="table-responsive mode-table">
          <el-table :data="modeConfigs" stripe>
            <el-table-column prop="name" label="模式名称" width="120" />
            <el-table-column prop="code_length" label="密码长度" width="100" />
            <el-table-column prop="bet_amount" label="问道消耗(灵石)" width="140">
              <template #default="{ row }">
                <el-input-number
                  v-model="row.bet_amount"
                  :min="1"
                  size="small"
                  @input="markChanged(row)"
                  @change="markChanged(row)"
                />
              </template>
            </el-table-column>
            <el-table-column label="分配比例" width="140">
              <template #default="{ row }">
                <el-input-number
                  v-model="row.pool_distribute_rate"
                  :min="0"
                  :max="1"
                  :step="0.01"
                  size="small"
                  @input="markChanged(row)"
                  @change="markChanged(row)"
                />
              </template>
            </el-table-column>
            <el-table-column label="累积比例" width="140">
              <template #default="{ row }">
                <el-input-number
                  v-model="row.pool_accumulate_rate"
                  :min="0"
                  :max="1"
                  :step="0.01"
                  size="small"
                  @input="markChanged(row)"
                  @change="markChanged(row)"
                />
              </template>
            </el-table-column>
            <el-table-column label="系统抽成" width="140">
              <template #default="{ row }">
                <el-input-number
                  v-model="row.system_fee_rate"
                  :min="0"
                  :max="1"
                  :step="0.01"
                  size="small"
                  @input="markChanged(row)"
                  @change="markChanged(row)"
                />
              </template>
            </el-table-column>
            <el-table-column label="跨池分配(JSON)" min-width="240">
              <template #default="{ row }">
                <el-input
                  class="cross-pool-input"
                  type="textarea"
                  v-model="row.cross_pool_config_text"
                  :autosize="{ minRows: 2, maxRows: 4 }"
                  placeholder='例如 {"hell":0.15}'
                  @input="markChanged(row)"
                />
              </template>
            </el-table-column>
            <el-table-column prop="min_rank" label="最低段位" width="100" />
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-switch
                  v-model="row.is_active"
                  @change="markChanged(row)"
                />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="120" fixed="right">
              <template #default="{ row }">
                <el-button
                  v-if="row.changed"
                  type="primary"
                  size="small"
                  @click="updateModeConfig(row)"
                  :loading="saving"
                  icon="Check"
                >
                  保存
                </el-button>
                <span v-else style="color: #999; font-size: 12px;">
                  修改后保存
                </span>
              </template>
            </el-table-column>
          </el-table>
          </div>
        </el-card>

        <!-- 符号配置 -->
        <el-card shadow="hover" class="section-card">
          <h3>符号配置</h3>

          <div class="table-responsive symbol-table">
          <el-table :data="symbolConfigs" stripe column-key="symbol-table">
            <el-table-column
              type="index"
              label="#"
              width="60"
              :index="index => index + 1"
            />
            <el-table-column label="符号" width="160">
              <template #default="{ row }">
                <div class="symbol-badge">
                  <el-input
                    v-model="row.symbol"
                    size="small"
                    placeholder="输入 Emoji 或标识"
                    @input="markSymbolChanged(row)"
                    @change="markSymbolChanged(row)"
                  />
                </div>
              </template>
            </el-table-column>
            <!-- 隐藏：名称列（不再前端展示） -->
            <el-table-column label="稀有度" width="160">
              <template #default="{ row }">
                <el-select v-model="row.rarity" size="small" @change="markSymbolChanged(row)">
                  <el-option v-for="opt in rarityOptions" :key="opt.value" :label="opt.label" :value="opt.value" />
                </el-select>
              </template>
            </el-table-column>
            <!-- 隐藏：排序列（不再前端展示） -->
            <el-table-column label="权重" width="180">
              <template #default="{ row }">
                <el-input-number
                  v-model="row.weight"
                  :min="0"
                  :max="1"
                  :step="0.01"
                  size="small"
                  @input="markSymbolChanged(row)"
                  @change="markSymbolChanged(row)"
                />
              </template>
            </el-table-column>
            <el-table-column label="单独造化(灵石)" width="180">
              <template #default="{ row }">
                <el-input-number
                  v-model="row.solo_prize"
                  :min="0"
                  size="small"
                  @input="markSymbolChanged(row)"
                  @change="markSymbolChanged(row)"
                />
              </template>
            </el-table-column>
            <el-table-column label="颜色" width="160">
              <template #default="{ row }">
                <el-input
                  v-model="row.color"
                  size="small"
                  placeholder="#RRGGBB 或主题色名"
                  @input="markSymbolChanged(row)"
                  @change="markSymbolChanged(row)"
                />
              </template>
            </el-table-column>
            <el-table-column label="特效名" width="160">
              <template #default="{ row }">
                <el-input
                  v-model="row.effect_name"
                  size="small"
                  placeholder="前端特效 Key"
                  @input="markSymbolChanged(row)"
                  @change="markSymbolChanged(row)"
                />
              </template>
            </el-table-column>
            <el-table-column label="状态" width="110" align="center">
              <template #default="{ row }">
                <el-switch 
                  v-model="row.is_active"
                  @change="markSymbolChanged(row)"
                />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="140" align="center">
              <template #default="{ row }">
                <el-button
                  v-if="row.changed"
                  type="primary"
                  size="small"
                  @click="updateSymbolConfig(row)"
                  :loading="saving"
                  icon="Check"
                >
                  保存
                </el-button>
                <span v-else style="color: #999; font-size: 12px;">
                  修改后保存
                </span>
              </template>
           </el-table-column>
          </el-table>
          </div>
        </el-card>

        <!-- 已移除：GeminiCli 投喂配置（该配置在全局 Admin 页面统一管理） -->
      </el-tab-pane>

      <!-- 奖池管理 -->
      <el-tab-pane label="💰 奖池管理" name="pool">
        <el-card shadow="hover" class="section-card">
          <div class="card-header">
            <h3>奖池信息</h3>
            <el-button type="primary" @click="showAdjustPoolDialog = true">
              手动调整奖池
            </el-button>
          </div>

          <div class="pool-info">
            <div class="pool-item">
              <div class="pool-label">当前奖池总额</div>
              <div class="pool-value">{{ formatCurrency(overview?.current_pool_total) }}</div>
            </div>
            <div class="pool-item jackpot">
              <div class="pool-label">累积大奖池</div>
              <div class="pool-value">{{ formatCurrency(overview?.jackpot_amount) }}</div>
            </div>
          </div>

          <el-divider />

          <h4>调整历史</h4>
          <el-table :data="adjustmentHistory" stripe>
            <el-table-column prop="period" label="期号" width="120" />
            <el-table-column prop="mode" label="模式" width="100" />
            <el-table-column label="调整金额" width="150">
              <template #default="{ row }">
                <span :class="row.adjustment > 0 ? 'positive' : 'negative'">
                  {{ row.adjustment > 0 ? '+' : '' }}{{ formatNumber(row.adjustment) }} 灵石
                </span>
              </template>
            </el-table-column>
            <el-table-column prop="reason" label="原因" />
            <el-table-column prop="operator" label="操作人" width="120" />
            <el-table-column prop="created_at" label="时间" width="180" />
          </el-table>
        </el-card>
      </el-tab-pane>

      <!-- 用户管理 -->
      <el-tab-pane label="👥 用户管理" name="users">
        <el-card shadow="hover" class="section-card">
          <div class="card-header">
            <h3>用户列表</h3>
            <el-input
              v-model="userSearch"
              placeholder="搜索用户名"
              style="width: 300px;"
              clearable
              @change="loadUsers"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>
          </div>

          <el-table :data="users" stripe v-loading="loadingUsers" empty-text="暂无用户数据">
            <el-table-column prop="id" label="ID" width="80" />
            <el-table-column prop="username" label="用户名" width="150" />
            <el-table-column prop="linuxdo_id" label="LinuxDo ID" width="150" />
            <el-table-column label="段位" width="120">
              <template #default="{ row }">
                <el-tag :type="getRankType(row.rank)">{{ row.rank }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="level" label="等级" width="80" />
            <el-table-column prop="total_points" label="积分" width="100" />
            <el-table-column label="状态" width="100">
              <template #default="{ row }">
                <el-tag :type="row.is_active === 1 ? 'success' : 'danger'">
                  {{ row.is_active === 1 ? '正常' : '已禁用' }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="created_at" label="注册时间" width="180" />
            <el-table-column label="操作" width="150" fixed="right">
              <template #default="{ row }">
                <el-button
                  :type="row.is_active === 1 ? 'danger' : 'success'"
                  size="small"
                  @click="toggleUserStatus(row)"
                >
                  {{ row.is_active === 1 ? '禁用' : '启用' }}
                </el-button>
              </template>
            </el-table-column>
          </el-table>

          <el-pagination
            v-if="totalUsers > userPageSize"
            class="pagination"
            :current-page="userPage"
            :page-size="userPageSize"
            :total="totalUsers"
            layout="prev, pager, next"
            @current-change="handleUserPageChange"
          />
        </el-card>
      </el-tab-pane>

      <!-- 开奖管理 -->
      <el-tab-pane label="🎲 开奖管理" name="draws">
        <el-card shadow="hover" class="section-card">
          <div class="card-header">
            <h3>最近开奖</h3>
            <el-button type="danger" @click="openForceDrawDialog">
              强制开奖
            </el-button>
          </div>

          <el-table :data="recentDraws" stripe v-loading="loadingDraws">
            <el-table-column prop="period" label="期号" width="120" />
            <el-table-column prop="mode" label="模式" width="100">
              <template #default="{ row }">
                <el-tag>{{ getModeNameByCode(row.mode) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="total_bets" label="投注数" width="100" />
            <el-table-column prop="total_amount" label="问道额(灵石)" width="140">
              <template #default="{ row }">
                {{ formatCurrency(row.total_amount) }}
              </template>
            </el-table-column>
            <el-table-column prop="winners_count" label="中奖人数" width="100" />
            <el-table-column label="触发大奖" width="100">
              <template #default="{ row }">
                <el-tag v-if="row.jackpot_triggered" type="danger">是</el-tag>
                <span v-else>-</span>
              </template>
            </el-table-column>
            <el-table-column prop="draw_time" label="开奖时间" width="180">
              <template #default="{ row }">{{ formatTime(row.draw_time) }}</template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>

      <!-- 返还审计 -->
      <el-tab-pane label="🧾 返还审计" name="refund">
        <el-card shadow="hover" class="section-card">
          <div class="card-header">
            <h3>返还审计（时光倒流卡/复活券）</h3>
            <div class="filters">
              <el-input v-model="auditFilter.period" placeholder="期号(可选)" style="width: 200px; margin-right: 8px;" clearable />
              <el-select v-model="auditFilter.mode" placeholder="模式(可选)" style="width: 160px; margin-right: 8px;" clearable>
                <el-option label="简单" value="easy" />
                <el-option label="标准" value="standard" />
                <el-option label="地狱" value="hell" />
              </el-select>
              <el-button type="primary" @click="loadRefundAudit">查询</el-button>
            </div>
          </div>
          <el-table :data="refundAudit.items" stripe>
            <el-table-column prop="period" label="期号" width="140" />
            <el-table-column prop="mode" label="模式" width="100">
              <template #default="{ row }">
                <el-tag size="small">{{ getModeNameByCode(row.mode) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="时光倒流(次数/金额)" min-width="200">
              <template #default="{ row }">
                <el-tag size="small" type="info">{{ row.time_rewind_count }}</el-tag>
                <span style="margin-left:8px;">{{ formatCurrency(row.time_rewind_amount) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="复活券(次数/金额)" min-width="200">
              <template #default="{ row }">
                <el-tag size="small" type="warning">{{ row.revive_count }}</el-tag>
                <span style="margin-left:8px;">{{ formatCurrency(row.revive_amount) }}</span>
              </template>
            </el-table-column>
            <el-table-column label="合计返还" width="160">
              <template #default="{ row }">
                <span class="total-refund">{{ formatCurrency(row.total_refund) }}</span>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <!-- 调整奖池对话框 -->
    <el-dialog v-model="showAdjustPoolDialog" title="调整奖池" width="500px" class="dark-gold-dialog">
      <el-form :model="adjustForm" label-width="100px">
        <el-form-item label="期号">
          <el-input v-model="adjustForm.period" placeholder="例如: 20250104-1" />
        </el-form-item>
        
        <el-form-item label="模式">
          <el-select v-model="adjustForm.mode" placeholder="选择模式">
            <el-option label="简单模式" value="simple" />
            <el-option label="标准模式" value="standard" />
            <el-option label="地狱模式" value="hell" />
          </el-select>
        </el-form-item>

        <el-form-item label="调整金额">
          <el-input-number 
            v-model="adjustForm.adjustment" 
            placeholder="正数为增加，负数为减少"
            style="width: 100%;"
          />
        </el-form-item>

        <el-form-item label="原因">
          <el-input 
            v-model="adjustForm.reason" 
            type="textarea"
            :rows="3"
            placeholder="请输入调整原因"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showAdjustPoolDialog = false">取消</el-button>
        <el-button type="primary" @click="adjustPool" :loading="adjusting">
          确认调整
        </el-button>
      </template>
    </el-dialog>

    <!-- 强制开奖对话框 -->
    <el-dialog v-model="showForceDrawDialog" title="⚠️ 强制开奖" width="500px" class="dark-gold-dialog">
      <el-alert
        title="警告：此操作会立即触发开奖，请谨慎使用！"
        type="warning"
        :closable="false"
        style="margin-bottom: 20px;"
      />

      <el-form :model="forceDrawForm" label-width="100px" v-loading="loadingPeriods">
        <el-form-item label="未开奖期号">
          <el-select 
            v-model="forceDrawForm.period" 
            placeholder="选择未开奖的期号"
            filterable
            @change="handlePeriodChange"
          >
            <el-option
              v-for="item in undrawnPeriods"
              :key="item.period + '-' + item.mode"
              :label="`${item.period} (${getModeNameByCode(item.mode)}) - ${item.total_bets}注`"
              :value="item.period"
            >
              <div style="display: flex; justify-content: space-between;">
                <span>{{ item.period }}</span>
                <el-tag size="small">{{ getModeNameByCode(item.mode) }}</el-tag>
                <span style="color: #909399;">{{ item.total_bets }}注</span>
              </div>
            </el-option>
          </el-select>
          <div v-if="undrawnPeriods.length === 0 && !loadingPeriods" style="margin-top: 10px; color: #909399; font-size: 12px;">
            暂无未开奖期号
          </div>
        </el-form-item>
        
        <el-form-item label="模式">
          <el-select v-model="forceDrawForm.mode" placeholder="选择模式" disabled>
            <el-option label="简单模式" value="simple" />
            <el-option label="标准模式" value="standard" />
            <el-option label="地狱模式" value="hell" />
          </el-select>
          <div style="margin-top: 5px; color: #909399; font-size: 12px;">
            * 模式会根据选择的期号自动填充
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="showForceDrawDialog = false">取消</el-button>
        <el-button type="danger" @click="forceDraw" :loading="forcing" :disabled="!forceDrawForm.period">
          确认开奖
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, nextTick } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import api from '@/api';
import { useUserStore } from '@/stores/user';

const userStore = useUserStore();

// 数据
const activeTab = ref('config');
const loadingOverview = ref(false);
const overview = ref({
  total_bets: 0,
  total_bet_amount: 0,
  total_draws: 0,
  total_prizes: 0,
  total_prize_amount: 0,
  total_users: 0,
  active_users_7d: 0,
  current_pool_total: 0,
  jackpot_amount: 0,
  profit_rate: 0
});
const modeConfigs = ref([]);
const symbolConfigs = ref([]);
const rarityOptions = [
  { label: '普通', value: 'common' },
  { label: '稀有', value: 'rare' },
  { label: '史诗', value: 'epic' },
  { label: '传说', value: 'legendary' },
];
const adjustmentHistory = ref([]);
const users = ref([]);
const userSearch = ref('');
const userPage = ref(1);
const userPageSize = ref(20);
const totalUsers = ref(0);
const recentDraws = ref([]);
const saving = ref(false);
const loadingUsers = ref(false);
const loadingDraws = ref(false);
const showAdjustPoolDialog = ref(false);
const showForceDrawDialog = ref(false);
const adjusting = ref(false);
const forcing = ref(false);
const undrawnPeriods = ref([]);
const loadingPeriods = ref(false);

const adjustForm = ref({
  period: '',
  mode: '',
  adjustment: 0,
  reason: ''
});

const forceDrawForm = ref({
  period: '',
  mode: ''
});

// 返还审计
const refundAudit = ref({ items: [], total: 0 });
const auditFilter = ref({ period: '', mode: '' });

// 已移除：GeminiCli 投喂配置本地状态

// 初始化数据加载函数
const initData = async () => {
  await loadOverview();
  await loadConfigs();
  await loadUsers();
  await loadRefundAudit();
  await loadRecentDraws();
};

// 初始化
onMounted(async () => {
  // 刷新用户余额
  try {
      // 全局导航已统一刷新余额，这里不再手动刷新
  } catch (err) {
    console.error('刷新用户信息失败:', err);
  }
  
  initData();
});

// 加载统计总览
const loadOverview = async () => {
  loadingOverview.value = true;
  const maxRetries = 3;
  let retryCount = 0;

  const tryLoad = async () => {
    try {
      const res = await api.luckyCode.getAdminOverview();
      if (res && typeof res === 'object') {
        // API返回直接对象，不是包装在data中
        overview.value = res;
      } else {
        console.error('API returned unexpected data:', res);
        ElMessage.error('统计数据格式错误');
      }
    } catch (error) {
      console.error(`loadOverview error (attempt ${retryCount + 1}):`, error);

      // 如果是网络错误或超时，可以重试
      if (retryCount < maxRetries && (error.code === 'ECONNABORTED' || error.message.includes('Network Error'))) {
        retryCount++;
        console.log(`Retrying loadOverview, attempt ${retryCount}`);
        await new Promise(resolve => setTimeout(resolve, 1000 * retryCount)); // 递增延迟
        return tryLoad();
      } else {
        if (error.response?.status === 403) {
          ElMessage.error('无管理员权限，请使用管理员账号登录');
        } else if (error.code === 'ECONNABORTED') {
          ElMessage.error('请求超时，请检查网络连接或稍后重试');
        } else {
          ElMessage.error('加载统计数据失败: ' + (error.response?.data?.detail || error.message));
        }

        // 保持默认值，不设为undefined
        overview.value = {
          total_bets: 0,
          total_bet_amount: 0,
          total_draws: 0,
          total_prizes: 0,
          total_prize_amount: 0,
          total_users: 0,
          active_users_7d: 0,
          current_pool_total: 0,
          jackpot_amount: 0,
          profit_rate: 0
        };
      }
    }
  };

  await tryLoad();
  loadingOverview.value = false;
};

// 加载配置
const loadConfigs = async () => {
  const maxRetries = 3;
  let retryCount = 0;

  const tryLoad = async () => {
    try {
      const [modesRes, symbolsRes] = await Promise.all([
        api.luckyCode.getAdminModes(),
        api.luckyCode.getAdminSymbols()
      ]);

      if (modesRes && modesRes.modes) {
        modeConfigs.value = modesRes.modes.map(m => ({
          ...m,
          system_fee_rate: m.system_fee_rate ?? 0,
          cross_pool_config_text: JSON.stringify(m.cross_pool_config || {}, null, 2),
          changed: false
        }));
      } else {
        console.error('API returned unexpected modes data:', modesRes);
        modeConfigs.value = [];
      }

      if (symbolsRes && symbolsRes.symbols) {
        symbolConfigs.value = symbolsRes.symbols.map(s => ({ ...s, original_symbol: s.symbol, changed: false }));
      } else {
        console.error('API returned unexpected symbols data:', symbolsRes);
        symbolConfigs.value = [];
      }
    } catch (error) {
      console.error(`loadConfigs error (attempt ${retryCount + 1}):`, error);

      // 如果是网络错误或超时，可以重试
      if (retryCount < maxRetries && (error.code === 'ECONNABORTED' || error.message.includes('Network Error'))) {
        retryCount++;
        console.log(`Retrying loadConfigs, attempt ${retryCount}`);
        await new Promise(resolve => setTimeout(resolve, 1000 * retryCount)); // 递增延迟
        return tryLoad();
      } else {
        if (error.response?.status === 403) {
          ElMessage.error('无管理员权限，请使用管理员账号登录');
        } else if (error.code === 'ECONNABORTED') {
          ElMessage.error('请求超时，请检查网络连接或稍后重试');
        } else {
          ElMessage.error('加载配置失败: ' + (error.response?.data?.detail || error.message));
        }
        console.error('loadConfigs error:', error);
        modeConfigs.value = [];
        symbolConfigs.value = [];
      }
    }
  };

  await tryLoad();
};

// 标记更改
const markChanged = (row) => {
  console.log('Marking row as changed:', row); // 调试信息
  row.changed = true;
};

const markSymbolChanged = (row) => {
  console.log('Marking symbol row as changed:', row); // 调试信息
  row.changed = true;
};

// 更新模式配置
const updateModeConfig = async (row) => {
  saving.value = true;
  try {
    let crossConfig = {};
    if (row.cross_pool_config_text) {
      try {
        const parsed = JSON.parse(row.cross_pool_config_text);
        if (typeof parsed === 'object' && parsed !== null) {
          crossConfig = parsed;
        } else {
          throw new Error('not object');
        }
      } catch (err) {
        ElMessage.error('跨池分配配置不是合法的 JSON 对象');
        saving.value = false;
        return;
      }
    }

    await api.luckyCode.updateModeConfig(row.mode, {
      bet_amount: row.bet_amount,
      pool_distribute_rate: row.pool_distribute_rate,
      pool_accumulate_rate: row.pool_accumulate_rate,
      system_fee_rate: row.system_fee_rate,
      cross_pool_config: crossConfig,
      is_active: row.is_active
    });

    row.cross_pool_config_text = JSON.stringify(crossConfig, null, 2);
    ElMessage.success('配置更新成功');
    row.changed = false;
  } catch (error) {
    ElMessage.error('更新失败');
  } finally {
    saving.value = false;
  }
};

// 更新符号配置
const updateSymbolConfig = async (row) => {
  saving.value = true;
  try {
    await api.luckyCode.updateSymbolConfig(row.original_symbol || row.symbol, {
      symbol: row.symbol,
      rarity: row.rarity,
      color: row.color,
      effect_name: row.effect_name,
      weight: row.weight,
      solo_prize: row.solo_prize,
      is_active: row.is_active
    });

    ElMessage.success('配置更新成功');
    row.changed = false;
    row.original_symbol = row.symbol;
  } catch (error) {
    ElMessage.error('更新失败');
  } finally {
    saving.value = false;
  }
};

// 加载返还审计
const loadRefundAudit = async () => {
  try {
    const res = await api.luckyCode.getRefundAudit({
      period: auditFilter.value.period || undefined,
      mode: auditFilter.value.mode || undefined,
      limit: 500,
    });
    refundAudit.value = res || { items: [], total: 0 };
  } catch (e) {
    console.error('loadRefundAudit error:', e);
    refundAudit.value = { items: [], total: 0 };
  }
};

// 已移除：GeminiCli 投喂配置逻辑

// 调整奖池
const adjustPool = async () => {
  if (!adjustForm.value.period || !adjustForm.value.mode || !adjustForm.value.reason) {
    ElMessage.warning('请填写完整信息');
    return;
  }

  adjusting.value = true;
  try {
    await api.luckyCode.adjustPool(
      adjustForm.value.period,
      adjustForm.value.mode,
      {
        adjustment: adjustForm.value.adjustment,
        reason: adjustForm.value.reason
      }
    );

    ElMessage.success('奖池调整成功');
    showAdjustPoolDialog.value = false;
    await loadOverview();
  } catch (error) {
    ElMessage.error('调整失败');
  } finally {
    adjusting.value = false;
  }
};

// 加载用户列表
const loadUsers = async () => {
  loadingUsers.value = true;
  const maxRetries = 3;
  let retryCount = 0;

  const tryLoad = async () => {
    try {
      const res = await api.luckyCode.getAdminUsers({
        page: userPage.value,
        page_size: userPageSize.value,
        search: userSearch.value || undefined
      });

      if (res && res.users) {
        users.value = res.users;
        totalUsers.value = res.total || 0;
        console.log('Users loaded:', res.users); // 调试信息
      } else {
        console.error('API returned unexpected data:', res);
        users.value = [];
        totalUsers.value = 0;
      }
    } catch (error) {
      console.error(`loadUsers error (attempt ${retryCount + 1}):`, error);

      // 如果是网络错误或超时，可以重试
      if (retryCount < maxRetries && (error.code === 'ECONNABORTED' || error.message.includes('Network Error'))) {
        retryCount++;
        console.log(`Retrying loadUsers, attempt ${retryCount}`);
        await new Promise(resolve => setTimeout(resolve, 1000 * retryCount)); // 递增延迟
        return tryLoad();
      } else {
        if (error.response?.status === 403) {
          ElMessage.error('无管理员权限，请使用管理员账号登录');
        } else if (error.code === 'ECONNABORTED') {
          ElMessage.error('请求超时，请检查网络连接或稍后重试');
        } else {
          ElMessage.error('加载用户列表失败: ' + (error.response?.data?.detail || error.message));
        }
        console.error('loadUsers error:', error);
        users.value = [];
        totalUsers.value = 0;
      }
    }
  };

  await tryLoad();
  loadingUsers.value = false;
};

// 切换用户状态
const toggleUserStatus = async (user) => {
  try {
    await ElMessageBox.confirm(
      `确认${user.is_active === 1 ? '禁用' : '启用'}用户 ${user.username} 吗？`,
      '确认操作',
      {
        confirmButtonText: '确认',
        cancelButtonText: '取消',
        type: 'warning'
      }
    );

    await api.luckyCode.toggleUserStatus(user.id);
    ElMessage.success('操作成功');
    await loadUsers();
  } catch (error) {
    if (error !== 'cancel') {
      ElMessage.error('操作失败');
    }
  }
};

// 加载最近开奖
const loadRecentDraws = async () => {
  loadingDraws.value = true;
  const maxRetries = 3;
  let retryCount = 0;

  const tryLoad = async () => {
    try {
      const res = await api.luckyCode.getAdminRecentDraws({
        limit: 20
      });

      if (res && res.draws) {
        recentDraws.value = res.draws;
      } else {
        console.error('API returned unexpected data:', res);
        recentDraws.value = [];
      }
    } catch (error) {
      console.error(`loadRecentDraws error (attempt ${retryCount + 1}):`, error);

      // 如果是网络错误或超时，可以重试
      if (retryCount < maxRetries && (error.code === 'ECONNABORTED' || error.message.includes('Network Error'))) {
        retryCount++;
        console.log(`Retrying loadRecentDraws, attempt ${retryCount}`);
        await new Promise(resolve => setTimeout(resolve, 1000 * retryCount)); // 递增延迟
        return tryLoad();
      } else {
        if (error.response?.status === 403) {
          ElMessage.error('无管理员权限，请使用管理员账号登录');
        } else if (error.code === 'ECONNABORTED') {
          ElMessage.error('请求超时，请检查网络连接或稍后重试');
        } else {
          ElMessage.error('加载开奖记录失败: ' + (error.response?.data?.detail || error.message));
        }
        console.error('loadRecentDraws error:', error);
        recentDraws.value = [];
      }
    }
  };

  await tryLoad();
  loadingDraws.value = false;
};

// 加载未开奖期号
const loadUndrawnPeriods = async () => {
  loadingPeriods.value = true;
  try {
    const data = await api.luckyCode.getUndrawnPeriods();
    undrawnPeriods.value = data || [];
    
    // 如果有未开奖期号，自动选择第一个
    if (undrawnPeriods.value.length > 0 && !forceDrawForm.value.period) {
      const firstPeriod = undrawnPeriods.value[0];
      forceDrawForm.value.period = firstPeriod.period;
      forceDrawForm.value.mode = firstPeriod.mode;
    }
  } catch (error) {
    ElMessage.error('获取未开奖期号失败');
    console.error('loadUndrawnPeriods error:', error);
    undrawnPeriods.value = [];
  } finally {
    loadingPeriods.value = false;
  }
};

// 打开强制开奖对话框
const openForceDrawDialog = async () => {
  showForceDrawDialog.value = true;
  forceDrawForm.value = {
    period: '',
    mode: ''
  };
  await loadUndrawnPeriods();
};

// 处理期号变化
const handlePeriodChange = (period) => {
  const selectedPeriod = undrawnPeriods.value.find(p => p.period === period);
  if (selectedPeriod) {
    forceDrawForm.value.mode = selectedPeriod.mode;
  }
};

// 强制开奖
const forceDraw = async () => {
  if (!forceDrawForm.value.period || !forceDrawForm.value.mode) {
    ElMessage.warning('请填写完整信息');
    return;
  }

  forcing.value = true;
  try {
    await api.luckyCode.forceDraw(forceDrawForm.value);
    ElMessage.success('开奖成功');
    showForceDrawDialog.value = false;
    await loadRecentDraws();
  } catch (error) {
    ElMessage.error('开奖失败: ' + (error.response?.data?.detail || error.message));
  } finally {
    forcing.value = false;
  }
};

// 分页
const handleUserPageChange = (page) => {
  userPage.value = page;
  loadUsers();
};

// 辅助函数
const getRarityType = (rarity) => {
  const types = {
    '普通': 'info',
    '稀有': 'success',
    '史诗': 'warning',
    '传说': 'danger'
  };
  return types[rarity] || 'info';
};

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

const getModeNameByCode = (code) => {
  const names = {
    simple: '简单模式',
    standard: '标准模式',
    hell: '地狱模式'
  };
  return names[code] || code;
};

const toNumeric = (value) => {
  const number = Number(value);
  return Number.isNaN(number) ? 0 : number;
};

const formatNumber = (value) => toNumeric(value).toLocaleString('zh-CN');

const formatCurrency = (value, suffix = ' 灵石') => `${formatNumber(value)}${suffix}`;

const formatTime = (timeStr) => {
  if (!timeStr) return '-';
  return new Date(timeStr).toLocaleString('zh-CN');
};
</script>

<style scoped lang="scss">
@use './styles-override' as *;

.admin-page {
  @include lucky-page-shell;

  .section-card {
    margin-bottom: 24px;
    position: relative;

    h2,
    h3,
    h4 {
      @include section-title;
      font-size: 20px;
      margin-bottom: 18px;
    }

    h2 {
      font-size: 22px;
    }
  }

  .page-hero {
    position: relative;
    margin-bottom: 32px;
    padding: 32px;
    border-radius: 32px;
    background: radial-gradient(circle at top left, rgba(212, 175, 55, 0.2), rgba(17, 19, 32, 0.9));
    border: 1px solid rgba(212, 175, 55, 0.2);
    box-shadow: 0 30px 60px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(255, 236, 179, 0.08);
    overflow: hidden;
  }

  .page-hero::before {
    content: '';
    position: absolute;
    inset: 0;
    background: radial-gradient(circle at 30% 20%, rgba(255, 255, 255, 0.15), transparent 55%),
      radial-gradient(circle at 80% 0%, rgba(122, 93, 36, 0.25), transparent 45%),
      linear-gradient(120deg, rgba(13, 16, 29, 0.7), rgba(8, 10, 20, 0.8));
    opacity: 0.65;
    pointer-events: none;
  }

  .hero-grid {
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr) 280px;
    gap: 32px;
    align-items: stretch;
  }

  .title-block {
    max-width: 100%;

    .subtitle {
      margin: 0 0 10px 0;
      font-size: 15px;
      letter-spacing: 2px;
      text-transform: uppercase;
      color: rgba(255, 236, 179, 0.8);
    }

    h1 {
      margin: 0 0 12px 0;
      font-size: 34px;
      font-weight: 800;
      letter-spacing: 1px;
      color: #f7f3dc;
      text-shadow: 0 10px 30px rgba(0, 0, 0, 0.5);
    }

    .description {
      margin: 0;
      font-size: 15px;
      line-height: 1.7;
      color: rgba(240, 240, 248, 0.78);
    }
  }

  .hero-highlights {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 14px;
    margin-top: 28px;
  }

  .highlight-card {
    background: rgba(20, 21, 35, 0.75);
    border: 1px solid rgba(212, 175, 55, 0.18);
    border-radius: 18px;
    padding: 14px 18px;
    box-shadow: inset 0 0 0 1px rgba(255, 236, 179, 0.04);

    .label {
      font-size: 12px;
      letter-spacing: 0.6px;
      text-transform: uppercase;
      color: rgba(240, 240, 248, 0.6);
    }

    .value {
      display: block;
      margin-top: 6px;
      font-size: 18px;
      font-weight: 700;
      color: #f8f0d4;
    }
  }

  .hero-metrics {
    display: flex;
    flex-direction: column;
    gap: 14px;
  }

  .metric-card {
    background: rgba(15, 16, 26, 0.85);
    border-radius: 24px;
    padding: 18px 24px;
    border: 1px solid rgba(212, 175, 55, 0.25);
    box-shadow: 0 14px 30px rgba(0, 0, 0, 0.4);
    display: flex;
    flex-direction: column;
    gap: 6px;

    .label {
      font-size: 13px;
      letter-spacing: 0.5px;
      color: rgba(240, 240, 248, 0.65);
    }

    .value {
      font-size: 24px;
      font-weight: 700;
      color: #f6e9bf;

      &.accent {
        color: #ffdea6;
      }
    }
  }

  @media (max-width: 960px) {
    .hero-grid {
      grid-template-columns: 1fr;
    }

    .hero-metrics {
      flex-direction: row;
      flex-wrap: wrap;
      justify-content: space-between;

      .metric-card {
        flex: 1 1 200px;
      }
    }
  }

  @media (max-width: 600px) {
    .page-hero {
      padding: 24px;
    }

    .hero-highlights {
      grid-template-columns: 1fr;
    }
  }

  .overview-card {
    h2 {
      margin-bottom: 16px;
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: 18px;

      .stat-card {
        display: flex;
        align-items: center;
        gap: 16px;
        padding: 22px;
        border-radius: 18px;
        background: radial-gradient(circle at top left, rgba(212, 175, 55, 0.18), rgba(30, 32, 48, 0.85));
        border: 1px solid rgba(212, 175, 55, 0.18);
        box-shadow: 0 16px 36px rgba(0, 0, 0, 0.4), inset 0 0 0 1px rgba(255, 236, 179, 0.08);

        .stat-icon {
          font-size: 36px;
        }

        .stat-content {
          flex: 1;

          .stat-value {
            font-size: 24px;
            font-weight: 700;
            color: #f7f3dc;
            margin-bottom: 6px;
          }

          .stat-label {
            font-size: 13px;
            color: rgba(240, 240, 248, 0.65);
            letter-spacing: 0.4px;
          }
        }
      }
    }
  }

  .admin-tabs {
    margin-top: 12px;

    :deep(.el-tabs__header) {
      @include glass-card;
      border: 1px solid rgba(212, 175, 55, 0.22);
      background: rgba(16, 18, 28, 0.9);
      margin-bottom: 24px;
      padding: 12px 16px;
      border-radius: 16px;
    }
    
    :deep(.el-tabs__nav) {
      border: none;
    }

    :deep(.el-tabs__item) {
      color: rgba(240, 240, 248, 0.7) !important;
      font-weight: 700;
      letter-spacing: 0.6px;
      font-size: 16px;
      padding: 12px 24px;
      border: none !important;
      border-radius: 10px;
      transition: all 0.3s ease;
      background: transparent !important;
      
      &:hover {
        color: #ffeaa0 !important;
        background: rgba(212, 175, 55, 0.12) !important;
      }

      &.is-active {
        color: #1f1505 !important;
        background: linear-gradient(135deg, #d4af37 0%, #7a5d24 100%) !important;
        box-shadow: 0 4px 16px rgba(212, 175, 55, 0.35) !important;
      }
    }

    :deep(.el-tabs__active-bar) {
      display: none !important;
    }
    
    :deep(.el-tabs__nav-wrap::after) {
      display: none !important;
    }
    
    :deep(.el-tabs__content) {
      @include glass-card;
      border: 1px solid rgba(212, 175, 55, 0.22);
      background: rgba(16, 18, 28, 0.92);
      padding: 32px;
      border-radius: 16px;
      
      @media (max-width: 768px) {
        padding: 20px;
      }
    }
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 18px;

    h3 {
      margin: 0;
    }
  }

  .pool-info {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 18px;
    margin-bottom: 22px;

    .pool-item {
      padding: 22px;
      border-radius: 18px;
      background: rgba(24, 26, 36, 0.82);
      border: 1px solid rgba(212, 175, 55, 0.18);
      box-shadow: inset 0 0 0 1px rgba(255, 236, 179, 0.05);

      &.jackpot {
        background: linear-gradient(135deg, rgba(212, 175, 55, 0.22), rgba(122, 93, 36, 0.28));
      }

      .pool-label {
        font-size: 13px;
        color: rgba(240, 240, 248, 0.65);
        margin-bottom: 10px;
        letter-spacing: 0.4px;
      }

      .pool-value {
        font-size: 26px;
        font-weight: 700;
        color: #f7f3dc;
      }
    }
  }

  .positive {
    color: #75f1a8;
    font-weight: 600;
  }

  .negative {
    color: #ff9c9c;
    font-weight: 600;
  }

  .pagination {
    margin-top: 20px;
    display: flex;
    justify-content: center;
  }

  :deep(.el-table) {
    --el-table-text-color: rgba(240, 240, 248, 0.85);
    --el-table-row-hover-background-color: rgba(212, 175, 55, 0.12);
    --el-table-border-color: rgba(255, 236, 179, 0.08);
    --el-table-header-text-color: #ffeaa0;
    --el-table-header-background-color: rgba(24, 26, 34, 0.9);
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
    letter-spacing: 0.4px;
  }

  /* 数字输入统一暗金风格 */
  :deep(.el-input-number) {
    --ctrl-bg: rgba(16, 18, 28, 0.92);
    --ctrl-border: rgba(212, 175, 55, 0.25);
    --ctrl-active-border: rgba(212, 175, 55, 0.45);
    --ctrl-text: rgba(255, 234, 160, 0.95);
    --ctrl-hover-bg: rgba(212, 175, 55, 0.18);
    min-width: 130px;
  }

  :deep(.el-input-number .el-input__wrapper) {
    background: rgba(18, 20, 33, 0.9);
    border: 1px solid var(--ctrl-border);
    color: rgba(241, 241, 248, 0.95);
    border-radius: 10px;
    box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.45);
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }

  :deep(.el-input-number:hover .el-input__wrapper),
  :deep(.el-input-number.is-focus .el-input__wrapper) {
    border-color: var(--ctrl-active-border);
    box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.2), inset 0 2px 8px rgba(0, 0, 0, 0.45);
  }

  :deep(.el-input-number__decrease),
  :deep(.el-input-number__increase) {
    background: var(--ctrl-bg);
    border-color: var(--ctrl-border);
    color: var(--ctrl-text);
    font-weight: 700;
    transition: background 0.2s ease, color 0.2s ease, border-color 0.2s ease;
  }

  :deep(.el-input-number__decrease:hover),
  :deep(.el-input-number__increase:hover) {
    background: var(--ctrl-hover-bg);
    border-color: var(--ctrl-active-border);
    color: #ffeaa0;
  }

  :deep(.el-input-number.is-disabled .el-input-number__decrease),
  :deep(.el-input-number.is-disabled .el-input-number__increase) {
    color: rgba(255, 255, 255, 0.25);
    border-color: rgba(212, 175, 55, 0.15);
    background: rgba(16, 18, 28, 0.4);
  }

  :deep(.el-input-number .el-input__inner) {
    color: rgba(241, 241, 248, 0.95);
    text-overflow: clip;
    overflow: visible;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }

  /* 跨池分配文本域暗色风格，避免白底破坏主题 */
  :deep(.cross-pool-input .el-textarea__inner) {
    background: rgba(18, 20, 33, 0.9);
    border: 1px solid rgba(212, 175, 55, 0.25);
    color: rgba(241, 241, 248, 0.95);
    font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
    font-size: 13px;
    line-height: 1.4;
    border-radius: 10px;
    box-shadow: inset 0 2px 6px rgba(0, 0, 0, 0.4);
    transition: border-color 0.2s ease, box-shadow 0.2s ease;
  }

  :deep(.cross-pool-input .el-textarea__inner::placeholder) {
    color: rgba(241, 241, 248, 0.45);
  }

  :deep(.cross-pool-input .el-textarea__inner:focus) {
    border-color: rgba(212, 175, 55, 0.5);
    box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.2), inset 0 2px 8px rgba(0, 0, 0, 0.45);
  }

  :deep(.el-table__inner-wrapper::before) {
    background-color: transparent;
  }

  :deep(.el-divider__text) {
    color: rgba(240, 240, 248, 0.6);
  }

  :deep(.el-dialog) {
    border-radius: 20px;
    background: rgba(24, 26, 34, 0.92);
    border: 1px solid rgba(212, 175, 55, 0.2);
    box-shadow: 0 26px 48px rgba(0, 0, 0, 0.45);

    .el-dialog__header {
      border-bottom: 1px solid rgba(212, 175, 55, 0.12);
      margin-right: 0;
    }

    .el-dialog__title {
      color: #ffeaa0;
      letter-spacing: 0.5px;
      font-weight: 700;
    }

    .el-dialog__body {
      color: rgba(240, 240, 248, 0.78);
    }
  }

  /* 符号配置表视觉优化 */
  .symbol-badge {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 700;
    color: #ffeaa0;
    white-space: nowrap;

    .symbol-text {
      font-size: 20px;
      min-width: 32px;
      max-width: 120px;
      text-align: left;
      font-family: 'JetBrains Mono', 'Fira Code', Consolas, monospace;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .symbol-rarity {
      padding: 2px 8px;
      border-radius: 999px;
      font-size: 11px;
      background: rgba(212, 175, 55, 0.18);
      border: 1px solid rgba(212, 175, 55, 0.3);
      color: rgba(253, 239, 196, 0.85);
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
  }

  .symbol-name {
    font-size: 15px;
    font-weight: 600;
    color: rgba(240, 240, 248, 0.9);
    white-space: nowrap;
  }

  .table-responsive {
    width: 100%;
    overflow-x: auto;
    scrollbar-width: thin;
  }

  .table-responsive .el-table {
    min-width: 100%;
  }

  @media (max-width: 1024px) {
    .table-responsive .el-table {
      min-width: 960px;
    }
  }

  @media (max-width: 768px) {
    .table-responsive .el-table {
      min-width: 780px;
    }
  }

  /* 已移除 GeminiCli 投喂配置样式 */

  .card-hint {
    margin: -8px 0 20px 0;
    padding: 12px 16px;
    background: rgba(212, 175, 55, 0.08);
    border-left: 3px solid rgba(212, 175, 55, 0.4);
    border-radius: 6px;
    color: rgba(240, 240, 248, 0.65);
    font-size: 14px;
    line-height: 1.6;
  }
}

.symbol-table {
  overflow-x: auto;
}
.symbol-table :deep(.el-table) {
  min-width: 1200px; // 避免列拥挤导致重叠
}
</style>
