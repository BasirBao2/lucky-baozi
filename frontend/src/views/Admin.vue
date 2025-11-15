<template>
  <div class="admin-container">
    <el-container>
      <el-header class="admin-header">
        <h2>宗门管理</h2>
        <div class="header-right">
          <span>管理员: {{ adminUsername }}</span>
          <el-button type="primary" size="small" @click="handleLogout">返回</el-button>
        </div>
      </el-header>

      <el-main class="admin-main">
        <el-tabs v-model="activeTab" type="border-card">
          <!-- 用户管理 -->
          <el-tab-pane label="用户管理" name="users">
            <div class="tab-content">
              <div class="search-bar">
                <el-input
                  v-model="searchKeyword"
                  placeholder="搜索用户名或 LinuxDo ID"
                  clearable
                  @clear="handleSearch"
                  @keyup.enter="handleSearch"
                  class="w-full-sm"
                  style="width: 300px; margin-bottom: 20px"
                >
                  <template #append>
                    <el-button icon="Search" @click="handleSearch">搜索</el-button>
                  </template>
                </el-input>
              </div>

              <div class="table-responsive">
                <el-table :data="users" border stripe @sort-change="handleSortChange">
                  <el-table-column
                    prop="id"
                    label="ID"
                    width="80"
                    sortable
                    :sort-method="(a, b) => a.id - b.id"
                  />
                  <el-table-column prop="username" label="用户名" width="150" sortable />
                  <el-table-column prop="linuxdo_id" label="LinuxDo ID" width="150" />
                  <el-table-column
                    prop="free_lottery_balance"
                    label="免费抽奖次数"
                    width="140"
                    sortable="custom"
                  />
                  <el-table-column prop="created_at" label="创建时间" width="180" sortable>
                    <template #default="{ row }">
                      {{ formatTime(row.created_at) }}
                    </template>
                  </el-table-column>
                  <el-table-column prop="role" label="角色" width="120">
                    <template #default="{ row }">
                      <el-tag size="small" :type="row.role >= 100 ? 'danger' : (row.role >= 10 ? 'warning' : 'info')">
                        {{ row.role >= 100 ? '超管' : (row.role >= 10 ? '管理员' : '用户') }}
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="420">
                    <template #default="{ row }">
                      <el-button type="primary" size="small" @click="showAddLotteryDialog(row)">
                        增加次数
                      </el-button>
                      <el-button type="warning" size="small" @click="showReduceLotteryDialog(row)">
                        减少次数
                      </el-button>
                      <el-button
                        v-if="row.role < 100"
                        :type="row.role >= 10 ? 'info' : 'success'"
                        size="small"
                        @click="toggleAdmin(row)"
                      >
                        {{ row.role >= 10 ? '取消管理员' : '设为管理员' }}
                      </el-button>
                      <el-button
                        :type="row.is_active === 0 ? 'success' : 'danger'"
                        size="small"
                        @click="handleToggleUserStatus(row)"
                      >
                        {{ row.is_active === 0 ? '启用' : '禁用' }}
                      </el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </div>

              <el-pagination
                v-model:current-page="currentPage"
                v-model:page-size="pageSize"
                :total="totalUsers"
                @current-change="loadUsers"
                layout="total, prev, pager, next"
                class="pagination"
              />
            </div>
          </el-tab-pane>

          <!-- 额度划转配置（动态卡片） -->
          <el-tab-pane label="额度划转配置" name="quota-transfer">
            <div class="tab-content">
              <el-row :gutter="24" class="quota-systems-row">
                <el-col v-for="sys in quotaSystems" :key="sys.key" :span="12">
                  <el-card class="config-card" shadow="hover">
                    <template #header>
                      <div class="card-header">
                        <span class="icon">{{ sys.type === 'donehub' ? '🎯' : (sys.type === 'newapi' ? '🚀' : '🧩') }}</span>
                        <span class="title">{{ sys.name }}</span>
                        <el-tag size="small" :type="sys.enabled ? 'success' : 'danger'" style="margin-left: 8px;">
                          {{ sys.enabled ? '启用' : '禁用' }}
                        </el-tag>
                      </div>
                    </template>
                    <el-form label-width="200px" label-position="top">
                      <el-form-item label="每日最大划转金额（美元）">
                        <el-input-number v-model="sys.limits.max_daily_amount" :min="0" :max="10000" :step="10" style="width: 100%" />
                      </el-form-item>
                      <el-form-item label="每日划转次数限制">
                        <el-input-number v-model="sys.limits.daily_transfer_limit" :min="0" :max="50" style="width: 100%" />
                      </el-form-item>
                      <el-form-item label="投喂用户额外额度（美元）">
                        <el-input-number v-model="sys.limits.donated_user_bonus" :min="0" :max="1000" :step="10" style="width: 100%" />
                      </el-form-item>
                      <el-form-item label="余额上限（美元，0=不限制）">
                        <el-input-number v-model="sys.limits.max_balance_limit" :min="0" :max="100000" :step="100" style="width: 100%" />
                      </el-form-item>
                    </el-form>
                  </el-card>
                </el-col>
              </el-row>
              <div class="action-buttons">
                <el-button type="primary" size="large" @click="saveQuotaSystems" :loading="loadingQuotaSystems">保存所有配置</el-button>
                <el-button size="large" @click="loadQuotaSystems" class="reset-button">重置</el-button>
              </div>
            </div>
          </el-tab-pane>

          <!-- 划转系统（动态配置） -->
          <el-tab-pane label="划转系统" name="quota-systems">
            <div class="tab-content">
              <div style="margin-bottom: 12px; display: flex; gap: 10px;">
                <el-button type="primary" @click="addQuotaSystem">新增系统</el-button>
                <el-button @click="saveQuotaSystems">保存</el-button>
                <el-button @click="loadQuotaSystems">刷新</el-button>
              </div>
              <div class="table-responsive">
              <el-table :data="quotaSystems" border stripe style="width: 100%" v-loading="loadingQuotaSystems">
                <el-table-column label="名称" min-width="200">
                  <template #default="{ row }"><el-input v-model="row.name" placeholder="显示名称" /></template>
                </el-table-column>
                <el-table-column label="类型" width="140">
                  <template #default="{ row }">
                    <el-select v-model="row.type" style="width: 120px">
                      <el-option label="DoneHub" value="donehub" />
                      <el-option label="NewAPI" value="newapi" />
                      <el-option label="自定义" value="custom" />
                    </el-select>
                  </template>
                </el-table-column>
                <el-table-column label="启用" width="120" align="center">
                  <template #default="{ row }"><el-switch v-model="row.enabled" /></template>
                </el-table-column>
                <el-table-column label="Base URL" min-width="220">
                  <template #default="{ row }"><el-input v-model="row.connection.base_url" placeholder="https://..." /></template>
                </el-table-column>
                <el-table-column label="Admin Token" min-width="220">
                  <template #default="{ row }"><el-input v-model="row.connection.admin_access_token" placeholder="仅管理员可见" show-password /></template>
                </el-table-column>
                <el-table-column label="Admin UserId" min-width="160">
                  <template #default="{ row }"><el-input v-model="row.connection.admin_user_id" /></template>
                </el-table-column>
                <el-table-column label="DB URL" min-width="260">
                  <template #default="{ row }"><el-input v-model="row.connection.db_url" placeholder="可选" /></template>
                </el-table-column>
                <el-table-column label="操作" width="120" align="center">
                  <template #default="{ $index }">
                    <el-button type="danger" size="small" @click="removeQuotaSystem($index)">删除</el-button>
                  </template>
                </el-table-column>
              </el-table>
              </div>
              <div class="action-buttons" style="margin-top: 12px;">
                <el-button type="primary" @click="saveQuotaSystems">保存</el-button>
              </div>
            </div>
          </el-tab-pane>

          <!-- GeminiCli 投喂配置 -->
          <el-tab-pane label="GeminiCli 投喂配置" name="geminicli">
            <div class="tab-content">
              <el-card class="config-card" shadow="hover">
                <template #header>
                  <div class="card-header">
                    <span class="icon">🤖</span>
                    <span class="title">GeminiCli 投喂奖励配置</span>
                  </div>
                </template>
                <el-form :model="geminiCliConfig" label-width="200px" label-position="top">
                  <el-form-item label="奖励金额（美元）">
                    <el-input-number
                      v-model="geminiCliConfig.award_dollars"
                      :min="0"
                      :max="1000"
                      :step="10"
                      style="width: 100%"
                    />
                    <el-text type="info" size="small" class="form-tip">
                      用户投喂成功后获得的 DoneHub 额度奖励（0-1000美元）
                    </el-text>
                  </el-form-item>

                  <el-form-item label="免费抽奖次数">
                    <el-input-number
                      v-model="geminiCliConfig.award_free_lottery"
                      :min="0"
                      :max="100"
                      :step="1"
                      style="width: 100%"
                    />
                    <el-text type="info" size="small" class="form-tip">
                      用户投喂成功后获得的免费抽奖次数（0-100次）
                    </el-text>
                  </el-form-item>

                  <el-form-item label="默认模型列表">
                    <el-input
                      v-model="geminiCliConfig.default_models"
                      type="textarea"
                      :autosize="{ minRows: 3, maxRows: 6 }"
                      placeholder="用逗号分隔多个模型，例如: gemini-2.0-flash,gemini-1.5-pro,gemini-1.5-flash"
                    />
                    <el-text type="info" size="small" class="form-tip">
                      投喂时默认使用的 Gemini 模型列表（逗号分隔）
                    </el-text>
                  </el-form-item>
                </el-form>
              </el-card>

              <div class="button-group" style="margin-top: 24px">
                <el-button
                  type="primary"
                  @click="saveGeminiCliConfig"
                  :loading="savingGeminiCliConfig"
                  size="large"
                >
                  💾 保存配置
                </el-button>
                <el-button @click="loadGeminiCliConfig" size="large" class="reset-button">
                  🔄 重置
                </el-button>
              </div>

              <el-alert title="配置说明" type="success" :closable="false" style="margin-top: 24px">
                <p>✅ 配置已持久化到数据库，修改后立即生效且永久保存</p>
                <p>✅ 奖励金额会自动添加到用户的 DoneHub 账户余额</p>
                <p>✅ 免费抽奖次数为永久累计次数，不受每日限制</p>
                <p>📌 默认模型列表用于投喂时自动勾选</p>
              </el-alert>
            </div>
          </el-tab-pane>

          <!-- 抽奖配置 -->
          <el-tab-pane label="抽奖配置" name="lottery">
            <div class="tab-content">
              <el-form :model="lotteryConfig" label-width="180px">
                <el-form-item label="抽奖成本">
                  <el-input-number v-model="lotteryConfig.lottery_cost" :min="0" :max="1000" />
                </el-form-item>

                <el-form-item label="每日最大免费次数">
                  <el-input-number
                    v-model="lotteryConfig.lottery_max_daily_spins"
                    :min="1"
                    :max="100"
                  />
                </el-form-item>

                <el-form-item label="额外购买成本">
                  <el-input-number
                    v-model="lotteryConfig.lottery_extra_purchase_cost"
                    :min="1"
                    :max="1000"
                  />
                </el-form-item>

                <el-form-item label="额外购买限制">
                  <el-input-number
                    v-model="lotteryConfig.lottery_extra_purchase_limit"
                    :min="1"
                    :max="100"
                  />
                </el-form-item>

                <el-form-item>
                  <el-button type="primary" @click="saveLotteryConfig">保存配置</el-button>
                  <el-button @click="loadLotteryConfig" class="reset-button">重置</el-button>
                  <el-text type="info" size="small"> 配置保存后立即生效，并持久化到数据库 </el-text>
                </el-form-item>
              </el-form>
            </div>
          </el-tab-pane>

          <!-- 奖项配置 -->
          <el-tab-pane label="奖项配置" name="lottery-prizes">
            <div class="tab-content">
              <div class="prize-toolbar">
                <div class="prize-toolbar-actions">
                  <el-button type="primary" @click="openPrizeDialog()">新增奖项</el-button>
                  <el-button text @click="loadLotteryPrizes" :loading="prizeLoading"
                    >刷新</el-button
                  >
                </div>
                <div class="prize-toolbar-hint">权重建议总和为 1.0，状态切换后立即生效。</div>
              </div>

              <div class="table-responsive">
                <el-table :data="prizeList" border stripe v-loading="prizeLoading">
                  <el-table-column label="图标" width="80" align="center">
                    <template #default="{ row }">
                      <span class="prize-icon-cell">{{ row.icon }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column prop="label" label="名称" min-width="160" />
                  <el-table-column prop="value" label="金额($)" width="120">
                    <template #default="{ row }">
                      <span :class="row.value >= 0 ? 'positive' : 'negative'">
                        {{ row.value >= 0 ? '+' : '' }}{{ row.value }}
                      </span>
                    </template>
                  </el-table-column>
                  <el-table-column label="权重" width="120">
                    <template #default="{ row }">
                      {{ formatPrizeWeight(row.weight) }}
                    </template>
                  </el-table-column>
                  <el-table-column label="风格" width="120">
                    <template #default="{ row }">
                      <el-tag
                        :type="
                          row.tone === 'penalty'
                            ? 'danger'
                            : row.tone === 'jackpot'
                            ? 'warning'
                            : 'success'
                        "
                      >
                        {{ row.tone || 'reward' }}
                      </el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="order_index" label="排序" width="90" />
                  <el-table-column label="启用" width="100">
                    <template #default="{ row }">
                      <el-switch
                        :model-value="row.is_active"
                        @change="val => handleTogglePrizeStatus(row, val)"
                      />
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="180" fixed="right">
                    <template #default="{ row }">
                      <el-button size="small" @click="openPrizeDialog(row)">编辑</el-button>
                      <el-button size="small" type="danger" @click="handleDeletePrize(row)"
                        >删除</el-button
                      >
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </div>
          </el-tab-pane>

          <!-- 幸运池策略（RTP 软调节） -->
          <el-tab-pane label="幸运池策略" name="luck-rtp">
            <div class="tab-content">
              <el-card class="config-card" shadow="hover">
                <template #header>
                  <div class="card-header">
                    <span class="icon">🍀</span>
                    <span class="title">幸运池软调节（降低流失/保留惊喜）</span>
                  </div>
                </template>
                <el-form :model="luckConfig" label-width="200px" label-position="top">
                  <el-form-item label="启用">
                    <el-switch v-model="luckConfig.enabled" />
                  </el-form-item>
                  <el-form-item label="触发阈值：连续亏损 N 局">
                    <el-input-number v-model="luckConfig.loss_threshold" :min="1" :max="50" />
                  </el-form-item>
                  <el-form-item label="幸运窗口：连续 K 局提升 RTP">
                    <el-input-number v-model="luckConfig.boost_spins" :min="1" :max="10" />
                  </el-form-item>
                  <el-form-item label="额外升级概率（%）">
                    <el-input-number v-model="luckConfig.extra_lucky_percent" :min="0" :max="100" :step="1" />
                    <el-text type="info" size="small" class="form-tip">用于“只差一位”的近似命中升级</el-text>
                  </el-form-item>
                  <el-form-item>
                    <el-button type="primary" @click="saveLuckConfig">保存</el-button>
                    <el-button @click="loadLuckConfig" class="reset-button">重置</el-button>
                  </el-form-item>
                </el-form>
              </el-card>
            </div>
          </el-tab-pane>

          <!-- 奖励策略配置（按分组） -->
          <el-tab-pane label="奖励策略" name="rewards">
            <div class="tab-content">
              <el-form :model="rewardForm" label-width="140px" class="mb-2">
                <el-form-item label="选择分组">
                  <el-select
                    v-model="rewardForm.group_id"
                    filterable
                    placeholder="请选择分组"
                    style="width: 320px"
                    @change="onSelectGroup"
                  >
                    <el-option
                      v-for="g in gptGroups"
                      :key="g.id"
                      :label="(g.display_name || g.name) + ' (#' + g.id + ')'"
                      :value="g.id"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item label="奖励金额(美元)">
                  <el-input-number v-model="rewardForm.reward_dollars" :min="0" />
                </el-form-item>
                <el-form-item label="免费抽奖次数">
                  <el-input-number v-model="rewardForm.free_lottery" :min="0" />
                </el-form-item>
                <el-form-item label="分组名称(可选)">
                  <el-input v-model="rewardForm.group_name" placeholder="便于识别（可留空）" />
                </el-form-item>
                <el-form-item label="渠道地址">
                  <el-input
                    v-model="rewardForm.channel_url"
                    placeholder="用户可前往此地址获取 Key（可选）"
                  />
                </el-form-item>
                <el-form-item label="状态">
                  <el-switch v-model="rewardForm.is_active" />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="saveGroupReward">保存/更新</el-button>
                  <el-button @click="loadGroupRewards" class="reset-button">刷新</el-button>
                </el-form-item>
              </el-form>

              <div class="table-responsive">
                <el-table
                  :data="groupRewards"
                  border
                  stripe
                  style="width: 100%"
                  v-loading="loadingRewards"
                >
                  <el-table-column prop="group_id" label="分组ID" width="100" />
                  <el-table-column prop="group_name" label="分组名称" min-width="180" />
                  <el-table-column prop="reward_dollars" label="奖励($)" width="120" />
                  <el-table-column prop="free_lottery" label="免费次数" width="120" />
                  <el-table-column prop="channel_url" label="渠道地址" min-width="200">
                    <template #default="{ row }">
                      <a
                        v-if="row.channel_url"
                        :href="row.channel_url"
                        target="_blank"
                        class="channel-link"
                      >
                        {{ row.channel_url }}
                      </a>
                      <span v-else class="text-muted">-</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="状态" width="140" align="center">
                    <template #default="{ row }">
                      <el-switch v-model="row.is_active" @change="toggleGroupActive(row)" />
                    </template>
                  </el-table-column>
                  <el-table-column prop="updated_at" label="更新时间" width="180">
                    <template #default="{ row }">
                      {{ formatTime(row.updated_at) }}
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="160">
                    <template #default="{ row }">
                      <el-button size="small" @click="editReward(row)">编辑</el-button>
                      <el-button size="small" type="danger" @click="removeReward(row)"
                        >删除</el-button
                      >
                    </template>
                  </el-table-column>
                </el-table>
              </div>
            </div>
          </el-tab-pane>

          <!-- 幸运密码投注记录 -->
          <el-tab-pane label="幸运密码投注" name="luckyCodeBets">
            <div class="tab-content">
              <el-card class="table-card" shadow="hover">
                <div class="bet-filter-bar">
                  <el-row :gutter="16">
                    <el-col :span="5">
                      <el-input
                        v-model="luckyCodeBetFilters.username"
                        placeholder="搜索用户名"
                        clearable
                        class="w-full-sm"
                        @clear="handleLuckyCodeBetSearch"
                        @keyup.enter="handleLuckyCodeBetSearch"
                      />
                    </el-col>
                    <el-col :span="5">
                      <el-select
                        v-model="luckyCodeBetFilters.period"
                        placeholder="选择期号"
                        clearable
                        filterable
                      >
                        <el-option
                          v-for="period in luckyCodePeriodOptions"
                          :key="period"
                          :label="period"
                          :value="period"
                        />
                      </el-select>
                    </el-col>
                    <el-col :span="4">
                      <el-select
                        v-model="luckyCodeBetFilters.mode"
                        placeholder="全部模式"
                        clearable
                      >
                        <el-option
                          v-for="mode in luckyCodeModeOptions"
                          :key="mode.value"
                          :label="mode.label"
                          :value="mode.value"
                        />
                      </el-select>
                    </el-col>
                    <el-col :span="4">
                      <el-select
                        v-model="luckyCodeBetFilters.status"
                        placeholder="全部状态"
                        clearable
                      >
                        <el-option
                          v-for="status in luckyCodeStatusOptions"
                          :key="status.value"
                          :label="status.label"
                          :value="status.value"
                        />
                      </el-select>
                    </el-col>
                    <el-col :span="6" class="bet-filter-actions">
                      <el-button type="primary" @click="handleLuckyCodeBetSearch"> 查询 </el-button>
                      <el-button class="reset-button" @click="resetLuckyCodeBetFilters">
                        重置
                      </el-button>
                    </el-col>
                  </el-row>
                </div>

                <div class="table-responsive">
                  <el-table
                    :data="luckyCodeBets"
                    border
                    stripe
                    v-loading="luckyCodeBetLoading"
                    empty-text="暂无投注记录"
                  >
                    <el-table-column prop="id" label="ID" width="80" />
                    <el-table-column label="用户" min-width="160">
                      <template #default="{ row }">
                        <div class="user-cell">
                          <div class="user-name">{{ row.username || '未知' }}</div>
                          <small class="text-muted">LinuxDo: {{ row.linuxdo_id || '-' }}</small>
                        </div>
                      </template>
                    </el-table-column>
                    <el-table-column label="期号/模式" min-width="160">
                      <template #default="{ row }">
                        <div class="period-cell">
                          <div>{{ row.period }}</div>
                          <el-tag v-if="row.mode === 'easy'" size="small" type="success">
                            简单
                          </el-tag>
                          <el-tag v-else-if="row.mode === 'standard'" size="small" type="warning">
                            标准
                          </el-tag>
                          <el-tag v-else-if="row.mode === 'hell'" size="small" type="danger">
                            地狱
                          </el-tag>
                          <el-tag v-else size="small">{{ row.mode }}</el-tag>
                        </div>
                      </template>
                    </el-table-column>
                    <el-table-column label="投注密码" min-width="180">
                      <template #default="{ row }">
                        <div v-if="row.code_list?.length" class="bet-code">
                          <span v-for="(symbol, idx) in row.code_list" :key="idx">
                            {{ symbol }}
                          </span>
                        </div>
                        <span v-else class="text-muted">-</span>
                      </template>
                    </el-table-column>
                    <el-table-column prop="bet_count" label="注数" width="70" align="center" />
                    <el-table-column prop="total_cost" label="金额($)" width="90" align="center">
                      <template #default="{ row }"> {{ row.total_cost ?? 0 }} 灵石 </template>
                    </el-table-column>
                    <el-table-column label="状态" width="110" align="center">
                      <template #default="{ row }">
                        <el-tag v-if="row.status === 'pending'" type="info" size="small">
                          待开奖
                        </el-tag>
                        <el-tag v-else-if="row.status === 'won'" type="success" size="small">
                          已中奖
                        </el-tag>
                        <el-tag v-else-if="row.status === 'drawn'" type="warning" size="small">
                          已开奖
                        </el-tag>
                        <el-tag v-else type="danger" size="small"> 未中奖 </el-tag>
                      </template>
                    </el-table-column>
                    <el-table-column label="奖金($)" width="110" align="center">
                      <template #default="{ row }">
                        <span v-if="row.prize_amount > 0" class="prize-amount">
                          {{ row.prize_amount }} 灵石
                        </span>
                        <span v-else class="text-muted">-</span>
                      </template>
                    </el-table-column>
                    <el-table-column prop="matched_count" label="匹配" width="80" align="center" />
                    <el-table-column label="道具" min-width="120">
                      <template #default="{ row }">
                        <div class="bet-badges">
                          <el-tag v-if="row.used_hint" size="small" type="info">💡 提示</el-tag>
                          <el-tag v-if="row.used_doubler" size="small" type="danger"
                            >✖️ 加倍</el-tag
                          >
                          <el-tag v-if="row.used_revive" size="small" type="warning"
                            >⏰ 复活</el-tag
                          >
                          <el-tag v-if="row.is_free_ticket" size="small" type="success"
                            >🎟️ 免费</el-tag
                          >
                        </div>
                      </template>
                    </el-table-column>
                    <el-table-column label="投注时间" min-width="170">
                      <template #default="{ row }">
                        {{ formatTime(row.submit_time) }}
                      </template>
                    </el-table-column>
                    <el-table-column label="开奖时间" min-width="170">
                      <template #default="{ row }">
                        {{ formatTime(row.draw_time) }}
                      </template>
                    </el-table-column>
                  </el-table>
                </div>

                <el-pagination
                  v-model:current-page="luckyCodeBetPage"
                  :page-size="luckyCodeBetPageSize"
                  :total="luckyCodeBetTotal"
                  layout="total, prev, pager, next"
                  class="pagination"
                  @current-change="onLuckyCodeBetPageChange"
                />
              </el-card>
            </div>
          </el-tab-pane>

          <!-- 投喂记录管理 -->
          <el-tab-pane label="投喂记录" name="donateRecords">
            <div class="tab-content">
              <el-form inline class="mb-2">
                <el-form-item label="用户名">
                  <el-input
                    v-model="donateRecordFilters.username"
                    placeholder="支持模糊查询"
                    clearable
                    class="w-full-sm"
                    style="width: 220px"
                  />
                </el-form-item>
                <el-form-item label="状态">
                  <el-select
                    v-model="donateRecordFilters.status"
                    placeholder="全部"
                    clearable
                    class="w-full-sm"
                    style="width: 160px"
                  >
                    <el-option
                      v-for="opt in donateRecordStatusOptions"
                      :key="opt.value"
                      :label="opt.label"
                      :value="opt.value"
                    />
                  </el-select>
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" @click="refreshDonateRecords">查询</el-button>
                  <el-button
                    @click="
                      () => {
                        donateRecordFilters.username = ''
                        donateRecordFilters.status = ''
                        refreshDonateRecords()
                      }
                    "
                    >重置</el-button
                  >
                </el-form-item>
              </el-form>

              <div class="table-responsive">
                <el-table :data="donateRecords" border stripe v-loading="donateRecordLoading">
                  <el-table-column prop="created_at" label="时间" width="170">
                    <template #default="{ row }">{{ formatTime(row.created_at) }}</template>
                  </el-table-column>
                  <el-table-column prop="username" label="用户" width="150" />
                  <el-table-column prop="channel_name" label="分组" width="150">
                    <template #default="{ row }">
                      <div>{{ row.channel_name }}</div>
                      <small class="text-muted">ID: {{ row.channel_id }}</small>
                    </template>
                  </el-table-column>
                  <el-table-column prop="award_dollars" label="奖励($)" width="100" align="center">
                    <template #default="{ row }">
                      <el-tag v-if="row.award_dollars > 0" type="success" size="small"
                        >+${{ row.award_dollars }}</el-tag
                      >
                      <span v-else>-</span>
                    </template>
                  </el-table-column>
                  <el-table-column
                    prop="award_free_lottery"
                    label="抽奖次数"
                    width="110"
                    align="center"
                  >
                    <template #default="{ row }">
                      <el-tag v-if="row.award_free_lottery > 0" type="warning" size="small"
                        >+{{ row.award_free_lottery }}</el-tag
                      >
                      <span v-else>-</span>
                    </template>
                  </el-table-column>
                  <el-table-column prop="status" label="状态" width="100" align="center">
                    <template #default="{ row }">
                      <el-tag v-if="row.status === 'success'" type="success" size="small"
                        >成功</el-tag
                      >
                      <el-tag v-else-if="row.status === 'skipped'" type="warning" size="small"
                        >跳过</el-tag
                      >
                      <el-tag v-else type="danger" size="small">失败</el-tag>
                    </template>
                  </el-table-column>
                  <el-table-column prop="message" label="备注" min-width="220">
                    <template #default="{ row }">
                      <span>{{ row.message || '-' }}</span>
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="120">
                    <template #default="{ row }">
                      <el-button size="small" @click="openEditDonateRecord(row)">编辑</el-button>
                    </template>
                  </el-table-column>
                </el-table>
              </div>

              <el-pagination
                v-model:current-page="donateRecordPage"
                v-model:page-size="donateRecordPageSize"
                :total="donateRecordTotal"
                @current-change="onDonateRecordPageChange"
                layout="total, prev, pager, next"
                class="pagination"
              />
            </div>
          </el-tab-pane>

          <!-- 登录配置 -->
          <el-tab-pane label="登录配置" name="auth-config">
            <div class="tab-content">
              <el-card class="config-card" shadow="hover">
                <template #header>
                  <div class="card-header">
                    <span class="icon">🔐</span>
                    <span class="title">配置登录和注册方式</span>
                  </div>
                </template>
                <el-form :model="authConfig" label-width="200px" label-position="top">
                  <el-form-item label="允许通过密码进行登录">
                    <el-switch v-model="authConfig.password_login_enabled" />
                    <el-text type="info" size="small" class="form-tip">
                      启用后，用户可使用用户名/邮箱 + 密码登录
                    </el-text>
                  </el-form-item>

                  <el-form-item label="允许通过密码进行注册">
                    <el-switch v-model="authConfig.password_register_enabled" />
                    <el-text type="info" size="small" class="form-tip">
                      启用后，新用户可创建本地账号（需设置用户名和密码）
                    </el-text>
                  </el-form-item>

                  <el-divider>OAuth 登录方式</el-divider>

                  <el-form-item label="允许通过 GitHub 账户登录 & 注册">
                    <el-switch v-model="authConfig.github_oauth_enabled" />
                    <el-text type="info" size="small" class="form-tip">
                      启用后，用户可通过 GitHub OAuth 授权登录（首次自动注册）
                    </el-text>
                  </el-form-item>

                  <el-form-item label="允许通过 LinuxDo 账户登录 & 注册">
                    <el-switch v-model="authConfig.linuxdo_oauth_enabled" />
                    <el-text type="info" size="small" class="form-tip">
                      启用后，用户可通过 LinuxDo OAuth 授权登录（首次自动注册）
                    </el-text>
                  </el-form-item>

                  <div class="button-group" style="margin-top: 8px; justify-content: flex-end">
                    <el-button
                      type="primary"
                      size="default"
                      @click="saveLoginMethodConfig"
                      :loading="savingLoginMethodConfig"
                    >
                      💾 保存登录方式
                    </el-button>
                  </div>
                </el-form>
              </el-card>

              <!-- GitHub OAuth 配置 -->
              <el-card class="config-card" shadow="hover" style="margin-top: 24px">
                <template #header>
                  <div class="card-header">
                    <span class="icon">🐱</span>
                    <span class="title">GitHub OAuth 应用配置</span>
                  </div>
                </template>
                <el-form :model="authConfig" label-width="200px" label-position="top">
                  <el-form-item label="GitHub Client ID">
                    <el-input v-model="authConfig.github_client_id" placeholder="请输入 GitHub OAuth App 的 Client ID" />
                  </el-form-item>

                  <el-form-item label="GitHub Client Secret">
                    <el-input
                      v-model="authConfig.github_client_secret"
                      type="password"
                      show-password
                      placeholder="请输入 GitHub OAuth App 的 Client Secret"
                    />
                  </el-form-item>

                  <el-form-item label="GitHub Redirect URI">
                    <el-input
                      v-model="authConfig.github_redirect_uri"
                      placeholder="例如: https://api.yourdomain.com/api/auth/callback"
                    />
                    <el-text type="info" size="small" class="form-tip">
                      回调地址，需与 GitHub OAuth App 中配置的一致
                    </el-text>
                  </el-form-item>

                  <div class="button-group" style="margin-top: 8px; justify-content: flex-end">
                    <el-button
                      type="primary"
                      size="default"
                      @click="saveGithubOAuthConfig"
                      :loading="savingGithubOAuthConfig"
                    >
                      💾 保存 GitHub 配置
                    </el-button>
                  </div>
                </el-form>
              </el-card>

              <!-- LinuxDo OAuth 配置 -->
              <el-card class="config-card" shadow="hover" style="margin-top: 24px">
                <template #header>
                  <div class="card-header">
                    <span class="icon">🐧</span>
                    <span class="title">LinuxDo OAuth 应用配置</span>
                  </div>
                </template>
                <el-form :model="authConfig" label-width="200px" label-position="top">
                  <el-form-item label="LinuxDo Client ID">
                    <el-input v-model="authConfig.linuxdo_client_id" placeholder="请输入 LinuxDo OAuth App 的 Client ID" />
                  </el-form-item>

                  <el-form-item label="LinuxDo Client Secret">
                    <el-input
                      v-model="authConfig.linuxdo_client_secret"
                      type="password"
                      show-password
                      placeholder="请输入 LinuxDo OAuth App 的 Client Secret"
                    />
                  </el-form-item>

                  <el-form-item label="LinuxDo Redirect URI">
                    <el-input
                      v-model="authConfig.linuxdo_redirect_uri"
                      placeholder="例如: https://api.yourdomain.com/api/auth/callback"
                    />
                    <el-text type="info" size="small" class="form-tip">
                      回调地址，需与 LinuxDo OAuth App 中配置的一致
                    </el-text>
                  </el-form-item>

                  <div class="button-group" style="margin-top: 8px; justify-content: flex-end">
                    <el-button
                      type="primary"
                      size="default"
                      @click="saveLinuxdoOAuthConfig"
                      :loading="savingLinuxdoOAuthConfig"
                    >
                      💾 保存 LinuxDo 配置
                    </el-button>
                  </div>
                </el-form>
              </el-card>

              <div class="button-group" style="margin-top: 24px">
                <el-button
                  type="primary"
                  @click="saveAuthConfig"
                  :loading="savingAuthConfig"
                  size="large"
                >
                  💾 保存配置
                </el-button>
                <el-button @click="loadAuthConfig" size="large" class="reset-button">
                  🔄 重置
                </el-button>
              </div>

              <el-alert title="配置说明" type="success" :closable="false" style="margin-top: 24px">
                <p>✅ 所有配置已持久化到数据库，修改后立即生效且永久保存</p>
                <p>✅ 建议至少保留一种登录方式，避免用户无法登录</p>
                <p>✅ OAuth 凭据可在此页面直接配置，无需修改 .env 文件</p>
                <p>📌 如果数据库配置为空，系统会回退使用 .env 文件中的配置</p>
                <p>📌 关闭某种登录方式后，登录页面将不再显示该选项</p>
              </el-alert>
            </div>
          </el-tab-pane>

          <!-- 兑换码管理 -->
          <el-tab-pane label="兑换码管理" name="redemption">
            <div class="tab-content">
              <RedemptionManage ref="redemptionManageRef" />
            </div>
          </el-tab-pane>
        </el-tabs>
      </el-main>
    </el-container>

    <!-- 添加免费抽奖次数对话框 -->
    <el-dialog
      v-model="addLotteryDialogVisible"
      title="添加免费抽奖次数"
      width="400px"
      class="dark-gold-dialog"
    >
      <el-form :model="addLotteryForm" label-width="100px">
        <el-form-item label="用户">
          <el-input :value="selectedUser?.username" disabled />
        </el-form-item>
        <el-form-item label="LinuxDo ID">
          <el-input :value="selectedUser?.linuxdo_id" disabled />
        </el-form-item>
        <el-form-item label="添加次数">
          <el-input-number v-model="addLotteryForm.quantity" :min="1" :max="1000" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="addLotteryDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleAddLottery">确定</el-button>
      </template>
    </el-dialog>

    <!-- 减少抽奖次数对话框 -->
    <el-dialog
      v-model="reduceLotteryDialogVisible"
      title="减少免费抽奖次数"
      width="400px"
      class="dark-gold-dialog"
    >
      <el-form :model="reduceLotteryForm" label-width="100px">
        <el-form-item label="用户">
          <el-input :value="selectedUser?.username" disabled />
        </el-form-item>
        <el-form-item label="LinuxDo ID">
          <el-input :value="selectedUser?.linuxdo_id" disabled />
        </el-form-item>
        <el-form-item label="减少次数">
          <el-input-number v-model="reduceLotteryForm.quantity" :min="1" :max="1000" />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="reduceLotteryDialogVisible = false">取消</el-button>
        <el-button type="warning" @click="handleReduceLottery">确认减少</el-button>
      </template>
    </el-dialog>

    <!-- 奖项编辑对话框 -->
    <el-dialog
      v-model="prizeDialogVisible"
      :title="prizeDialogMode === 'create' ? '新增奖项' : '编辑奖项'"
      width="520px"
      class="dark-gold-dialog"
    >
      <el-form :model="prizeForm" label-width="110px">
        <el-form-item label="图标">
          <div class="icon-field">
            <el-input v-model="prizeForm.icon" maxlength="16" placeholder="支持 Emoji 或文字" />
            <div class="emoji-picker">
              <button
                v-for="emoji in emojiPalette"
                :key="emoji"
                type="button"
                class="emoji-button"
                @click="handleEmojiSelect(emoji)"
              >
                {{ emoji }}
              </button>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="名称">
          <el-input v-model="prizeForm.label" placeholder="请输入奖项名称" />
        </el-form-item>
        <el-form-item label="金额 ($)">
          <el-input-number v-model="prizeForm.value" :min="-1000" :max="5000" />
        </el-form-item>
        <el-form-item label="权重">
          <el-input-number v-model="prizeForm.weight" :min="0.0001" :max="1" :step="0.001" />
          <span class="form-hint">建议所有启用奖项的权重总和 = 1.0</span>
        </el-form-item>
        <el-form-item label="排序值">
          <el-input-number v-model="prizeForm.order_index" :min="0" />
        </el-form-item>
        <el-form-item label="展示风格">
          <el-select v-model="prizeForm.tone" placeholder="请选择风格">
            <el-option
              v-for="tone in toneOptions"
              :key="tone.value"
              :label="tone.label"
              :value="tone.value"
            />
          </el-select>
        </el-form-item>
        <el-form-item label="启用">
          <el-switch v-model="prizeForm.is_active" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input
            v-model="prizeForm.description"
            type="textarea"
            rows="3"
            placeholder="补充说明，将展示在玩家端奖池说明中"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="prizeDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="prizeSaving" @click="handleSavePrize">
          {{ prizeDialogMode === 'create' ? '创建' : '保存' }}
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="donateRecordDialogVisible"
      title="编辑投喂记录"
      width="520px"
      class="dark-gold-dialog"
    >
      <el-form label-width="120px">
        <el-form-item label="用户名">
          <el-input v-model="editingDonateRecord.username" disabled />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="editingDonateRecord.status" placeholder="请选择">
            <el-option label="成功" value="success" />
            <el-option label="跳过" value="skipped" />
            <el-option label="失败" value="failed" />
          </el-select>
        </el-form-item>
        <el-form-item label="奖励($)">
          <el-input-number v-model="editingDonateRecord.award_dollars" :min="0" />
        </el-form-item>
        <el-form-item label="免费抽奖">
          <el-input-number v-model="editingDonateRecord.award_free_lottery" :min="0" />
        </el-form-item>
        <el-form-item label="分组名称">
          <el-input v-model="editingDonateRecord.channel_name" />
        </el-form-item>
        <el-form-item label="项目 ID">
          <el-input v-model="editingDonateRecord.project_id" />
        </el-form-item>
        <el-form-item label="备注">
          <el-input v-model="editingDonateRecord.message" type="textarea" rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="donateRecordDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="saveDonateRecord">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search } from '@element-plus/icons-vue'
import {
  getUsers,
  getLotteryConfig,
  updateLotteryConfig,
  addFreeLottery,
  reduceFreeLottery,
  toggleUserStatus,
  listGroupRewards,
  upsertGroupReward,
  deleteGroupReward,
  listAllGptloadGroups,
  listDonateRecords,
  updateDonateRecord,
  getQuotaTransferConfig,
  updateQuotaTransferConfig,
  getLuckyRtpConfig,
  updateLuckyRtpConfig,
  getQuotaTransferSystems,
  updateQuotaTransferSystems,
  getGeminiCliDonateConfig,
  updateGeminiCliDonateConfig,
  updateUserRole,
  getAuthConfig,
  updateAuthConfig
} from '@/api/admin'
import luckyCodeApi from '@/api/luckyCode'
import { useUserStore } from '@/stores/user'
import RedemptionManage from '@/components/Admin/RedemptionManage.vue'

const router = useRouter()
const userStore = useUserStore()
const activeTab = ref('users')
const adminUsername = computed(() => userStore.user?.username || 'Admin')

// 用户列表
const users = ref([])

// 动态额度划转系统
const quotaSystems = ref([])
const loadingQuotaSystems = ref(false)

// 生成 key 的工具：基于名称/类型生成短 slug；保持唯一
const slugify = (s) => (s || '')
  .toString()
  .trim()
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 32) || 'sys'

const ensureSystemKeys = (list) => {
  const used = new Set()
  for (const item of list) {
    if (!item.connection) item.connection = { base_url: '', admin_access_token: '', admin_user_id: '', db_url: '' }
    let k = (item.key || '').trim()
    if (!k) {
      const base = slugify(item.name || item.type || 'sys')
      k = base
      let i = 1
      while (used.has(k)) { k = `${base}-${i++}` }
      item.key = k
    }
    // 保证唯一
    if (used.has(item.key)) {
      let i = 1
      let cand = `${item.key}-${i}`
      while (used.has(cand)) cand = `${item.key}-${++i}`
      item.key = cand
    }
    used.add(item.key)
  }
  return list
}

const loadQuotaSystems = async () => {
  loadingQuotaSystems.value = true
  try {
    const res = await getQuotaTransferSystems()
    quotaSystems.value = ensureSystemKeys(res.systems || [])
  } catch (e) {
    ElMessage.error('加载划转系统失败')
  } finally {
    loadingQuotaSystems.value = false
  }
}

const saveQuotaSystems = async () => {
  try {
    const payload = ensureSystemKeys(quotaSystems.value.map(s => ({ ...s })))
    const res = await updateQuotaTransferSystems(payload)
    quotaSystems.value = ensureSystemKeys(res.systems || quotaSystems.value)
    ElMessage.success('已保存系统配置')
  } catch (e) {
    ElMessage.error(e?.response?.data?.detail || '保存系统配置失败')
  }
}

const addQuotaSystem = () => {
  const tmp = {
    key: '',
    name: '',
    type: 'custom',
    enabled: true,
    limits: { max_daily_amount: 200, daily_transfer_limit: 1, donated_user_bonus: 100, max_balance_limit: 0 },
    connection: { base_url: '', admin_access_token: '', admin_user_id: '', db_url: '' }
  }
  quotaSystems.value.push(tmp)
  // 立即为新项赋予唯一 key（避免后端过滤）
  ensureSystemKeys(quotaSystems.value)
}

const removeQuotaSystem = (index) => {
  ElMessageBox.confirm('确认删除该系统？此操作将立即保存并生效。', '提示', { type: 'warning' })
    .then(async () => {
      // 本地移除
      quotaSystems.value.splice(index, 1)
      try {
        // 立即持久化到后端，避免刷新后回滚
        const payload = ensureSystemKeys(quotaSystems.value.map(s => ({ ...s })))
        const res = await updateQuotaTransferSystems(payload)
        quotaSystems.value = ensureSystemKeys(res.systems || quotaSystems.value)
        ElMessage.success('删除成功')
      } catch (e) {
        ElMessage.error(e?.response?.data?.detail || '删除失败，请重试')
        // 失败时回滚重新加载
        loadQuotaSystems()
      }
    })
    .catch(() => {})
}
const currentPage = ref(1)
const pageSize = ref(20)
const totalUsers = ref(0)
const searchKeyword = ref('')
// 远程排序参数
const sortBy = ref('')
const sortOrder = ref('') // 'asc' | 'desc'

// 格式化时间
const formatTime = timeStr => {
  if (!timeStr) return '-'
  try {
    const d = new Date(timeStr)
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, '0')
    const day = String(d.getDate()).padStart(2, '0')
    const hour = String(d.getHours()).padStart(2, '0')
    const minute = String(d.getMinutes()).padStart(2, '0')
    const second = String(d.getSeconds()).padStart(2, '0')

    return `${year}-${month}-${day} ${hour}:${minute}:${second}`
  } catch (e) {
    return timeStr.substring(0, 19).replace('T', ' ')
  }
}

// 抽奖配置
const lotteryConfig = reactive({
  lottery_options: [],
  lottery_weights: [],
  lottery_cost: 0,
  lottery_max_daily_spins: 5,
  lottery_extra_purchase_cost: 20,
  lottery_extra_purchase_limit: 30
})

// 选项/权重已废弃：兼容保留字段用于加载显示，但不提供编辑与保存

// 幸运池软调节配置
const luckConfig = reactive({ enabled: true, loss_threshold: 10, boost_spins: 3, extra_lucky_percent: 20 })
const loadLuckConfig = async () => {
  try {
    const cfg = await getLuckyRtpConfig()
    luckConfig.enabled = !!cfg.enabled
    luckConfig.loss_threshold = cfg.loss_threshold ?? 10
    luckConfig.boost_spins = cfg.boost_spins ?? 3
    // 后端是 0~1，前端用百分比
    luckConfig.extra_lucky_percent = Math.round((cfg.extra_lucky_chance ?? 0.2) * 100)
  } catch (e) {
    // 使用默认
  }
}
const saveLuckConfig = async () => {
  try {
    await updateLuckyRtpConfig({
      enabled: luckConfig.enabled,
      loss_threshold: luckConfig.loss_threshold,
      boost_spins: luckConfig.boost_spins,
      extra_lucky_chance: Math.max(0, Math.min(1, (luckConfig.extra_lucky_percent || 0) / 100))
    })
    ElMessage.success('已保存幸运池配置')
  } catch (e) {
    ElMessage.error(e?.response?.data?.detail || '保存失败')
  }
}

// 奖项配置
const prizeList = ref([])
const prizeLoading = ref(false)
const prizeDialogVisible = ref(false)
const prizeDialogMode = ref('create')
const prizeSaving = ref(false)
const prizeForm = reactive({
  id: null,
  icon: '🎁',
  label: '',
  value: 0,
  weight: 0.05,
  order_index: 0,
  description: '',
  tone: 'reward',
  is_active: true
})
const emojiPalette = ['🎰', '🎁', '🎉', '💣', '☠️', '🍀', '🍒', '💎', '🏆', '🧧', '💰', '🔥']
const toneOptions = [
  { label: '奖励 Reward', value: 'reward' },
  { label: '惩罚 Penalty', value: 'penalty' },
  { label: '大奖 Jackpot', value: 'jackpot' }
]

const formatPrizeWeight = weight => {
  if (typeof weight !== 'number' || Number.isNaN(weight)) return '-'
  const percent = weight * 100
  const digits = percent >= 1 ? 2 : 3
  return `${percent.toFixed(digits).replace(/\.?0+$/, '')}%`
}

const resetPrizeForm = () => {
  prizeForm.id = null
  prizeForm.icon = '🎁'
  prizeForm.label = ''
  prizeForm.value = 0
  prizeForm.weight = 0.05
  prizeForm.order_index = prizeList.value.length * 10
  prizeForm.description = ''
  prizeForm.tone = 'reward'
  prizeForm.is_active = true
}

const openPrizeDialog = (prize = null) => {
  if (prize) {
    prizeDialogMode.value = 'edit'
    prizeForm.id = prize.id
    prizeForm.icon = prize.icon
    prizeForm.label = prize.label
    prizeForm.value = prize.value
    prizeForm.weight = prize.weight
    prizeForm.order_index = prize.order_index
    prizeForm.description = prize.description || ''
    prizeForm.tone = prize.tone || 'reward'
    prizeForm.is_active = prize.is_active
  } else {
    prizeDialogMode.value = 'create'
    resetPrizeForm()
  }
  prizeDialogVisible.value = true
}

const loadLotteryPrizes = async () => {
  try {
    prizeLoading.value = true
    const data = await luckyCodeApi.getAdminPrizes()
    prizeList.value = Array.isArray(data)
      ? data.map(item => ({
          ...item,
          weight: Number(item.weight ?? 0),
          order_index: item.order_index ?? 0
        }))
      : []
  } catch (error) {
    console.error('加载奖项配置失败:', error)
    ElMessage.error('加载奖项配置失败')
  } finally {
    prizeLoading.value = false
  }
}

const handleSavePrize = async () => {
  if (!prizeForm.label.trim()) {
    ElMessage.warning('请填写奖项名称')
    return
  }
  if (!prizeForm.icon.trim()) {
    ElMessage.warning('请填写图标或选择 Emoji')
    return
  }
  if (!prizeForm.weight || prizeForm.weight <= 0) {
    ElMessage.warning('权重必须大于 0')
    return
  }
  prizeSaving.value = true
  const payload = {
    icon: prizeForm.icon,
    label: prizeForm.label.trim(),
    value: Number(prizeForm.value),
    weight: Number(prizeForm.weight),
    order_index: Number(prizeForm.order_index ?? 0),
    description: prizeForm.description?.trim() || '',
    tone: prizeForm.tone,
    is_active: prizeForm.is_active
  }
  try {
    if (prizeDialogMode.value === 'edit' && prizeForm.id) {
      await luckyCodeApi.updateAdminPrize(prizeForm.id, payload)
      ElMessage.success('奖项已更新')
    } else {
      await luckyCodeApi.createAdminPrize(payload)
      ElMessage.success('奖项已创建')
    }
    prizeDialogVisible.value = false
    await loadLotteryPrizes()
  } catch (error) {
    console.error('保存奖项失败:', error)
    ElMessage.error(error.message || '保存奖项失败')
  } finally {
    prizeSaving.value = false
  }
}

const handleDeletePrize = async prize => {
  try {
    await ElMessageBox.confirm(`确认删除「${prize.label}」？`, '提示', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning'
    })
    await luckyCodeApi.deleteAdminPrize(prize.id)
    ElMessage.success('奖项已删除')
    await loadLotteryPrizes()
  } catch (error) {
    if (error === 'cancel' || error === 'close') return
    console.error('删除奖项失败:', error)
    ElMessage.error('删除失败')
  }
}

const handleTogglePrizeStatus = async (prize, nextState) => {
  const previous = prize.is_active
  prize.is_active = nextState
  try {
    await luckyCodeApi.updateAdminPrize(prize.id, { is_active: nextState })
    ElMessage.success(nextState ? '已启用奖项' : '已停用奖项')
  } catch (error) {
    prize.is_active = previous
    console.error('更新奖项状态失败:', error)
    ElMessage.error('更新状态失败')
  }
}

const handleEmojiSelect = emoji => {
  prizeForm.icon = emoji
}

// 添加抽奖次数对话框
const addLotteryDialogVisible = ref(false)
const selectedUser = ref(null)
const addLotteryForm = reactive({
  quantity: 1
})

// 减少抽奖次数对话框
const reduceLotteryDialogVisible = ref(false)
const reduceLotteryForm = reactive({
  quantity: 1
})

// 额度划转配置
const quotaTransferConfig = reactive({
  donehub_max_daily_amount: 200,
  donehub_daily_transfer_limit: 1,
  donehub_donated_user_bonus: 100,
  donehub_max_balance_limit: 0,
  newapi_max_daily_amount: 200,
  newapi_daily_transfer_limit: 1,
  newapi_donated_user_bonus: 100,
  newapi_max_balance_limit: 200
})
const quotaTransferSaving = ref(false)

// GeminiCli 投喂配置
const geminiCliConfig = reactive({
  award_dollars: 100,
  award_free_lottery: 5,
  default_models: 'gemini-2.0-flash,gemini-1.5-pro,gemini-1.5-flash'
})
const savingGeminiCliConfig = ref(false)

// 认证登录配置
const authConfig = reactive({
  // 登录方式开关
  password_login_enabled: true,
  password_register_enabled: true,
  github_oauth_enabled: false,
  linuxdo_oauth_enabled: true,
  // GitHub OAuth 凭据
  github_client_id: '',
  github_client_secret: '',
  github_redirect_uri: '',
  // LinuxDo OAuth 凭据
  linuxdo_client_id: '',
  linuxdo_client_secret: '',
  linuxdo_redirect_uri: ''
})
const savingAuthConfig = ref(false)
const savingLoginMethodConfig = ref(false)
const savingGithubOAuthConfig = ref(false)
const savingLinuxdoOAuthConfig = ref(false)

// 加载用户列表
const loadUsers = async () => {
  try {
    const params = {
      page: currentPage.value,
      page_size: pageSize.value
    }

    // 如果有搜索关键词,添加到参数中
    if (searchKeyword.value) {
      params.search = searchKeyword.value
    }

    // 附加远程排序
    if (sortBy.value && sortOrder.value) {
      params.sort_by = sortBy.value
      params.sort_order = sortOrder.value
    }

    const response = await getUsers(params)

    users.value = response.users
    totalUsers.value = response.total
  } catch (error) {
    console.error('加载用户列表失败:', error)
    ElMessage.error('加载用户列表失败')
  }
}

// 搜索用户
const handleSearch = () => {
  currentPage.value = 1 // 搜索时重置到第一页
  loadUsers()
}

// 表格排序（远程）
const handleSortChange = ({ prop, order }) => {
  if (prop === 'free_lottery_balance') {
    // 将 Element Plus 的 order 转换为后端可识别的 asc/desc
    if (order === 'ascending') {
      sortBy.value = 'free_lottery_balance'
      sortOrder.value = 'asc'
    } else if (order === 'descending') {
      sortBy.value = 'free_lottery_balance'
      sortOrder.value = 'desc'
    } else {
      // 清除排序
      sortBy.value = ''
      sortOrder.value = ''
    }
    // 切换排序时重置到第一页并重新加载
    currentPage.value = 1
    loadUsers()
  }
}

// 设为/取消管理员
const toggleAdmin = async (row) => {
  try {
    const newRole = row.role >= 10 ? 1 : 10
    await updateUserRole(row.id, newRole)
    row.role = newRole
    ElMessage.success(newRole >= 10 ? '已设为管理员' : '已降为普通用户')
  } catch (e) {
    const msg = e?.response?.data?.detail || e?.response?.data?.message || '更新角色失败'
    ElMessage.error(msg)
  }
}

// 加载抽奖配置
const loadLotteryConfig = async () => {
  try {
    const response = await getLotteryConfig()
    Object.assign(lotteryConfig, response)
  } catch (error) {
    console.error('加载抽奖配置失败:', error)
    ElMessage.error('加载抽奖配置失败')
  }
}

// 保存抽奖配置
const saveLotteryConfig = async () => {
  try {
    const response = await updateLotteryConfig({
      // 不再传 lottery_options/lottery_weights，避免触发后端校验
      lottery_cost: lotteryConfig.lottery_cost,
      lottery_max_daily_spins: lotteryConfig.lottery_max_daily_spins,
      lottery_extra_purchase_cost: lotteryConfig.lottery_extra_purchase_cost,
      lottery_extra_purchase_limit: lotteryConfig.lottery_extra_purchase_limit
    })

    ElMessage.success(response.message || '保存成功')
    await loadLotteryConfig()
  } catch (error) {
    console.error('保存配置失败:', error)
    ElMessage.error(error.response?.data?.detail || '保存配置失败')
  }
}

// 奖励策略管理
const groupRewards = ref([])
const loadingRewards = ref(false)
const rewardForm = ref({
  group_id: null,
  reward_dollars: 50,
  free_lottery: 3,
  group_name: '',
  channel_url: '',
  is_active: true
})
const gptGroups = ref([])

// 投喂记录管理
const donateRecords = ref([])
const donateRecordLoading = ref(false)
const donateRecordPage = ref(1)
const donateRecordPageSize = ref(20)
const donateRecordTotal = ref(0)
const donateRecordFilters = reactive({
  username: '',
  status: ''
})
const donateRecordDialogVisible = ref(false)
const editingDonateRecord = reactive({
  id: null,
  username: '',
  status: 'success',
  message: '',
  award_dollars: 0,
  award_free_lottery: 0,
  channel_name: '',
  project_id: ''
})
const donateRecordStatusOptions = [
  { label: '全部', value: '' },
  { label: '成功', value: 'success' },
  { label: '跳过', value: 'skipped' },
  { label: '失败', value: 'failed' }
]

// 幸运密码投注记录
const luckyCodeBets = ref([])
const luckyCodeBetLoading = ref(false)
const luckyCodeBetPage = ref(1)
const luckyCodeBetPageSize = ref(50)
const luckyCodeBetTotal = ref(0)
const luckyCodeBetFilters = reactive({
  username: '',
  period: '',
  mode: '',
  status: ''
})
const luckyCodePeriodOptions = ref([])
const luckyCodeModeOptions = [
  { label: '全部模式', value: '' },
  { label: '简单', value: 'easy' },
  { label: '标准', value: 'standard' },
  { label: '地狱', value: 'hell' }
]
const luckyCodeStatusOptions = [
  { label: '全部状态', value: '' },
  { label: '待开奖', value: 'pending' },
  { label: '已开奖', value: 'drawn' },
  { label: '已中奖', value: 'won' },
  { label: '未中奖', value: 'lost' }
]

const extractBetCodeList = value => {
  if (!value) return []
  if (Array.isArray(value)) return value
  if (typeof value === 'string') {
    const text = value.trim()
    if (!text) return []
    try {
      const parsed = JSON.parse(text)
      if (Array.isArray(parsed)) {
        return parsed
      }
    } catch (error) {
      // 字符串不是 JSON 时忽略
    }
    return text
      .replace(/[\[\]"]/g, '')
      .split(/[\s,]+/)
      .filter(Boolean)
  }
  return []
}

const updateLuckyCodePeriodOptions = records => {
  if (!records?.length) return
  const periodSet = new Set(luckyCodePeriodOptions.value)
  records.forEach(bet => {
    if (bet?.period) {
      periodSet.add(bet.period)
    }
  })
  luckyCodePeriodOptions.value = Array.from(periodSet)
    .sort((a, b) => b.localeCompare(a))
    .slice(0, 30)
}

const loadLuckyCodeBets = async () => {
  luckyCodeBetLoading.value = true
  try {
    const params = {
      page: luckyCodeBetPage.value,
      page_size: luckyCodeBetPageSize.value
    }

    if (luckyCodeBetFilters.username) params.username = luckyCodeBetFilters.username
    if (luckyCodeBetFilters.period) params.period = luckyCodeBetFilters.period
    if (luckyCodeBetFilters.mode) params.mode = luckyCodeBetFilters.mode
    if (luckyCodeBetFilters.status) params.status = luckyCodeBetFilters.status

    const response = await luckyCodeApi.getAllBets(params)
    const records = (response?.bets || []).map(bet => ({
      ...bet,
      code_list: extractBetCodeList(bet.bet_code ?? bet.code ?? bet.code_json ?? bet.codeList)
    }))
    luckyCodeBets.value = records
    luckyCodeBetTotal.value = response?.total || 0
    updateLuckyCodePeriodOptions(records)
  } catch (error) {
    console.error('加载幸运密码投注记录失败:', error)
    ElMessage.error(error?.response?.data?.detail || '加载幸运密码投注记录失败')
  } finally {
    luckyCodeBetLoading.value = false
  }
}

const handleLuckyCodeBetSearch = () => {
  luckyCodeBetPage.value = 1
  loadLuckyCodeBets()
}

const resetLuckyCodeBetFilters = () => {
  luckyCodeBetFilters.username = ''
  luckyCodeBetFilters.period = ''
  luckyCodeBetFilters.mode = ''
  luckyCodeBetFilters.status = ''
  handleLuckyCodeBetSearch()
}

const onLuckyCodeBetPageChange = page => {
  luckyCodeBetPage.value = page
  loadLuckyCodeBets()
}

const loadGroupRewards = async () => {
  try {
    loadingRewards.value = true
    const res = await listGroupRewards()
    if (res?.success) {
      groupRewards.value = res.data || []
    }
  } catch (e) {
    ElMessage.error('加载奖励策略失败')
  } finally {
    loadingRewards.value = false
  }
}

const loadGptGroups = async () => {
  try {
    const r = await listAllGptloadGroups()
    gptGroups.value = r?.data || []
  } catch (e) {}
}

const saveGroupReward = async () => {
  if (!rewardForm.value.group_id) {
    ElMessage.warning('请填写分组ID')
    return
  }
  try {
    await upsertGroupReward({
      group_id: rewardForm.value.group_id,
      reward_dollars: rewardForm.value.reward_dollars,
      free_lottery: rewardForm.value.free_lottery,
      group_name: rewardForm.value.group_name || undefined,
      channel_url: rewardForm.value.channel_url || undefined,
      is_active: rewardForm.value.is_active
    })
    ElMessage.success('已保存奖励策略')
    await loadGroupRewards()
  } catch (e) {
    ElMessage.error(e?.response?.data?.detail || '保存失败')
  }
}

const editReward = row => {
  rewardForm.value = {
    group_id: row.group_id,
    reward_dollars: row.reward_dollars,
    free_lottery: row.free_lottery,
    group_name: row.group_name || '',
    channel_url: row.channel_url || '',
    is_active: row.is_active !== false
  }
}

const removeReward = async row => {
  try {
    await deleteGroupReward(row.group_id)
    ElMessage.success('已删除')
    await loadGroupRewards()
  } catch (e) {
    ElMessage.error('删除失败')
  }
}

// 快速启用/禁用
const toggleGroupActive = async row => {
  try {
    await upsertGroupReward({
      group_id: row.group_id,
      reward_dollars: row.reward_dollars,
      free_lottery: row.free_lottery,
      group_name: row.group_name || undefined,
      channel_url: row.channel_url || undefined,
      is_active: !!row.is_active
    })
    ElMessage.success(row.is_active ? '已启用' : '已禁用')
  } catch (e) {
    ElMessage.error('更新状态失败')
    // 回滚开关显示
    row.is_active = !row.is_active
  }
}

// 投喂记录
const loadDonateRecords = async () => {
  donateRecordLoading.value = true
  try {
    const res = await listDonateRecords({
      page: donateRecordPage.value,
      page_size: donateRecordPageSize.value,
      username: donateRecordFilters.username || undefined,
      status_filter: donateRecordFilters.status || undefined
    })
    if (res?.success) {
      donateRecords.value = res.data || []
      donateRecordTotal.value = res.total || 0
    }
  } catch (e) {
    console.error('加载投喂记录失败:', e)
    ElMessage.error('加载投喂记录失败')
  } finally {
    donateRecordLoading.value = false
  }
}

const refreshDonateRecords = () => {
  donateRecordPage.value = 1
  loadDonateRecords()
}

const onDonateRecordPageChange = page => {
  donateRecordPage.value = page
  loadDonateRecords()
}

const openEditDonateRecord = row => {
  editingDonateRecord.id = row.id
  editingDonateRecord.username = row.username
  editingDonateRecord.status = row.status
  editingDonateRecord.message = row.message || ''
  editingDonateRecord.award_dollars = row.award_dollars || 0
  editingDonateRecord.award_free_lottery = row.award_free_lottery || 0
  editingDonateRecord.channel_name = row.channel_name || ''
  editingDonateRecord.project_id = row.project_id || ''
  donateRecordDialogVisible.value = true
}

const saveDonateRecord = async () => {
  if (!editingDonateRecord.id) return
  try {
    await updateDonateRecord(editingDonateRecord.id, {
      status: editingDonateRecord.status,
      message: editingDonateRecord.message,
      award_dollars: editingDonateRecord.award_dollars,
      award_free_lottery: editingDonateRecord.award_free_lottery,
      channel_name: editingDonateRecord.channel_name,
      project_id: editingDonateRecord.project_id
    })
    ElMessage.success('记录已更新')
    donateRecordDialogVisible.value = false
    await loadDonateRecords()
  } catch (e) {
    console.error('更新投喂记录失败:', e)
    ElMessage.error(e?.response?.data?.detail || '更新失败')
  }
}

// 加载额度划转配置
const loadQuotaTransferConfig = async () => {
  try {
    const response = await getQuotaTransferConfig()
    Object.assign(quotaTransferConfig, response)
  } catch (error) {
    console.error('加载额度划转配置失败:', error)
    ElMessage.error('加载额度划转配置失败')
  }
}

// 保存额度划转配置
const saveQuotaTransferConfig = async () => {
  quotaTransferSaving.value = true
  try {
    const response = await updateQuotaTransferConfig({
      donehub_max_daily_amount: quotaTransferConfig.donehub_max_daily_amount,
      donehub_daily_transfer_limit: quotaTransferConfig.donehub_daily_transfer_limit,
      donehub_donated_user_bonus: quotaTransferConfig.donehub_donated_user_bonus,
      donehub_max_balance_limit: quotaTransferConfig.donehub_max_balance_limit,
      newapi_max_daily_amount: quotaTransferConfig.newapi_max_daily_amount,
      newapi_daily_transfer_limit: quotaTransferConfig.newapi_daily_transfer_limit,
      newapi_donated_user_bonus: quotaTransferConfig.newapi_donated_user_bonus,
      newapi_max_balance_limit: quotaTransferConfig.newapi_max_balance_limit
    })

    ElMessage.success(response.message || '保存成功')
    await loadQuotaTransferConfig()
  } catch (error) {
    console.error('保存配置失败:', error)
    ElMessage.error(error.response?.data?.detail || '保存配置失败')
  } finally {
    quotaTransferSaving.value = false
  }
}

const onSelectGroup = val => {
  const g = (gptGroups.value || []).find(x => x.id === val)
  if (g) {
    rewardForm.value.group_name = g.display_name || g.name || ''
  }
}

// 显示添加抽奖次数对话框
const showAddLotteryDialog = user => {
  selectedUser.value = user
  addLotteryForm.quantity = 1
  addLotteryDialogVisible.value = true
}

// 添加免费抽奖次数
const handleAddLottery = async () => {
  if (!selectedUser.value?.linuxdo_id) {
    ElMessage.error('未选择用户，无法添加抽奖次数')
    return
  }

  try {
    const linuxdoId = String(selectedUser.value.linuxdo_id)
    const response = await addFreeLottery({
      linuxdo_id: linuxdoId,
      quantity: addLotteryForm.quantity
    })

    ElMessage.success(response.message || '添加成功')
    addLotteryDialogVisible.value = false
    await loadUsers()
  } catch (error) {
    console.error('添加抽奖次数失败:', error)
    ElMessage.error(error.response?.data?.detail || '添加失败')
  }
}

// 显示减少抽奖次数对话框
const showReduceLotteryDialog = user => {
  selectedUser.value = user
  reduceLotteryForm.quantity = 1
  reduceLotteryDialogVisible.value = true
}

// 减少免费抽奖次数
const handleReduceLottery = async () => {
  if (!selectedUser.value?.linuxdo_id) {
    ElMessage.error('未选择用户，无法减少抽奖次数')
    return
  }

  try {
    const linuxdoId = String(selectedUser.value.linuxdo_id)
    const response = await reduceFreeLottery({
      linuxdo_id: linuxdoId,
      quantity: reduceLotteryForm.quantity
    })

    ElMessage.success(response.message || '减少成功')
    reduceLotteryDialogVisible.value = false
    await loadUsers()
  } catch (error) {
    console.error('减少抽奖次数失败:', error)
    ElMessage.error(error.response?.data?.detail || '减少失败')
  }
}

// 切换用户启用/禁用状态
const handleToggleUserStatus = async user => {
  const action = user.is_active === 0 ? '启用' : '禁用'

  ElMessageBox.confirm(
    `确定要${action}用户 ${user.username} 吗？${
      user.is_active === 1 ? '禁用后用户将无法登录系统。' : ''
    }`,
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  )
    .then(async () => {
      try {
        const linuxdoId = String(selectedUser.value.linuxdo_id)
        const response = await toggleUserStatus({
          linuxdo_id: String(user.linuxdo_id),
          is_active: user.is_active === 0
        })

        ElMessage.success(response.message || `${action}成功`)
        await loadUsers()
      } catch (error) {
        console.error(`${action}用户失败:`, error)
        ElMessage.error(error.response?.data?.detail || `${action}失败`)
      }
    })
    .catch(() => {
      // 用户取消
    })
}

// 加载认证登录配置
const loadAuthConfig = async () => {
  try {
    const response = await getAuthConfig()
    Object.assign(authConfig, response.data)
  } catch (error) {
    console.error('加载登录配置失败:', error)
    ElMessage.error('加载登录配置失败')
  }
}

// 保存认证登录配置
const saveAuthConfig = async () => {
  savingAuthConfig.value = true
  try {
    const response = await updateAuthConfig(authConfig)
    ElMessage.success('登录配置已保存')
    await loadAuthConfig()
  } catch (error) {
    console.error('保存登录配置失败:', error)
    ElMessage.error(error.response?.data?.detail || '保存登录配置失败')
  } finally {
    savingAuthConfig.value = false
  }
}

// 按分组保存：登录方式配置
const saveLoginMethodConfig = async () => {
  savingLoginMethodConfig.value = true
  try {
    await updateAuthConfig({
      password_login_enabled: authConfig.password_login_enabled,
      password_register_enabled: authConfig.password_register_enabled,
      github_oauth_enabled: authConfig.github_oauth_enabled,
      linuxdo_oauth_enabled: authConfig.linuxdo_oauth_enabled
    })
    ElMessage.success('登录方式配置已保存')
    await loadAuthConfig()
  } catch (error) {
    console.error('保存登录方式配置失败:', error)
    ElMessage.error(error.response?.data?.detail || '保存登录方式配置失败')
  } finally {
    savingLoginMethodConfig.value = false
  }
}

// 按分组保存：GitHub OAuth 配置
const saveGithubOAuthConfig = async () => {
  savingGithubOAuthConfig.value = true
  try {
    await updateAuthConfig({
      github_client_id: authConfig.github_client_id,
      github_client_secret: authConfig.github_client_secret,
      github_redirect_uri: authConfig.github_redirect_uri
    })
    ElMessage.success('GitHub OAuth 配置已保存')
    await loadAuthConfig()
  } catch (error) {
    console.error('保存 GitHub OAuth 配置失败:', error)
    ElMessage.error(error.response?.data?.detail || '保存 GitHub OAuth 配置失败')
  } finally {
    savingGithubOAuthConfig.value = false
  }
}

// 按分组保存：LinuxDo OAuth 配置
const saveLinuxdoOAuthConfig = async () => {
  savingLinuxdoOAuthConfig.value = true
  try {
    await updateAuthConfig({
      linuxdo_client_id: authConfig.linuxdo_client_id,
      linuxdo_client_secret: authConfig.linuxdo_client_secret,
      linuxdo_redirect_uri: authConfig.linuxdo_redirect_uri
    })
    ElMessage.success('LinuxDo OAuth 配置已保存')
    await loadAuthConfig()
  } catch (error) {
    console.error('保存 LinuxDo OAuth 配置失败:', error)
    ElMessage.error(error.response?.data?.detail || '保存 LinuxDo OAuth 配置失败')
  } finally {
    savingLinuxdoOAuthConfig.value = false
  }
}

// 加载 GeminiCli 投喂配置
const loadGeminiCliConfig = async () => {
  try {
    const response = await getGeminiCliDonateConfig()
    Object.assign(geminiCliConfig, response)
  } catch (error) {
    console.error('加载 GeminiCli 配置失败:', error)
    ElMessage.error('加载 GeminiCli 配置失败')
  }
}

// 保存 GeminiCli 投喂配置
const saveGeminiCliConfig = async () => {
  // 验证默认模型列表不为空
  if (!geminiCliConfig.default_models || !geminiCliConfig.default_models.trim()) {
    ElMessage.warning('默认模型列表不能为空')
    return
  }

  savingGeminiCliConfig.value = true
  try {
    const response = await updateGeminiCliDonateConfig({
      award_dollars: geminiCliConfig.award_dollars,
      award_free_lottery: geminiCliConfig.award_free_lottery,
      default_models: geminiCliConfig.default_models.trim()
    })

    if (response.success) {
      ElMessage.success(response.message || '配置保存成功')
      // 更新为最新配置
      if (response.updated_config) {
        Object.assign(geminiCliConfig, response.updated_config)
      }
    }
  } catch (error) {
    console.error('保存 GeminiCli 配置失败:', error)
    ElMessage.error(error.message || '保存配置失败')
  } finally {
    savingGeminiCliConfig.value = false
  }
}

// 退出登录
const handleLogout = () => {
  ElMessageBox.confirm('确定要退出管理后台吗？', '提示', {
    confirmButtonText: '确定',
    cancelButtonText: '取消',
    type: 'warning'
  })
    .then(() => {
      router.push('/dashboard')
    })
    .catch(() => {})
}

onMounted(() => {
  loadUsers()
  loadLotteryConfig()
  loadLotteryPrizes()
  loadGroupRewards()
  loadGptGroups()
  loadDonateRecords()
  loadQuotaTransferConfig()
  loadQuotaSystems()
  loadLuckConfig()
  loadGeminiCliConfig()
  loadLuckyCodeBets()
  loadAuthConfig()
})
</script>

<style scoped lang="scss">
@use '@/views/LuckyCode/_styles-override' as *;

.admin-container {
  @include lucky-page-shell;
  padding-top: 40px;
}

.admin-header {
  @include glass-card;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 32px;
  height: 72px;
  border: 1px solid rgba(212, 175, 55, 0.28);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(255, 236, 179, 0.08);
  margin-bottom: 24px;

  @media (max-width: 768px) {
    height: 64px;
    padding: 0 20px;
  }
}

.admin-header h2 {
  margin: 0;
  @include section-title;
  font-size: 28px;
}

.header-right {
  display: flex;
  align-items: center;
  gap: 16px;

  span {
    color: rgba(240, 240, 248, 0.85);
    font-weight: 600;
  }
}

.admin-main {
  padding: 0;
  background: transparent;
}

:deep(.el-tabs) {
  background: transparent;

  &.el-tabs--border-card {
    border: none;
    box-shadow: none;
    background: transparent;
  }

  .el-tabs__header {
    @include glass-card;
    border: 1px solid rgba(212, 175, 55, 0.22);
    background: rgba(16, 18, 28, 0.9);
    margin-bottom: 24px;
    padding: 12px 16px;
  }

  .el-tabs__nav {
    border: none;
  }

  .el-tabs__item {
    color: rgba(240, 240, 248, 0.7) !important;
    font-weight: 600;
    font-size: 15px;
    border: none !important;
    padding: 12px 24px;
    border-radius: 10px;
    transition: $transition;
    background: transparent !important;

    &:hover {
      color: #ffeaa0 !important;
      background: rgba(212, 175, 55, 0.12) !important;
    }

    &.is-active {
      color: #1f1505 !important;
      background: linear-gradient(135deg, #d4af37 0%, #7a5d24 100%) !important;
      box-shadow: 0 4px 16px rgba(212, 175, 55, 0.35) !important;
      border: none !important;
    }
  }

  .el-tabs__active-bar {
    display: none !important;
  }

  .el-tabs__nav-wrap::after {
    display: none !important;
  }

  .el-tabs__content {
    @include glass-card;
    border: 1px solid rgba(212, 175, 55, 0.22);
    background: rgba(16, 18, 28, 0.92);
    padding: 32px;

    @media (max-width: 768px) {
      padding: 20px;
    }
  }
}

.tab-content {
  padding: 0;
}

.mb-2 {
  margin-bottom: 12px;
}

.search-bar {
  margin-bottom: 24px;

  :deep(.el-input) {
    .el-input-group__append {
      background: linear-gradient(135deg, #d4af37 0%, #7a5d24 100%);
      border: none;
      color: #1f1505;
      border-radius: 0 8px 8px 0;

      .el-button {
        background: transparent;
        border: none;
        color: #1f1505;
        font-weight: 700;

        &:hover {
          background: transparent;
        }
      }
    }
  }
}

.pagination {
  margin-top: 24px;
  justify-content: center;
}

.channel-link {
  color: #d4af37;
  text-decoration: none;
  word-break: break-all;
  font-weight: 600;
  transition: $transition;

  &:hover {
    text-decoration: underline;
    color: #ffeaa0;
  }
}

.text-muted {
  color: rgba(240, 240, 248, 0.5);
}

.prize-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  flex-wrap: wrap;
  gap: 8px;
}

.prize-toolbar-hint {
  font-size: 0.85rem;
  color: rgba(255, 255, 255, 0.6);
}

.prize-toolbar-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

.prize-icon-cell {
  font-size: 1.8rem;
  line-height: 1;
}

.icon-field {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.emoji-picker {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.emoji-button {
  border: 1px solid rgba(212, 175, 55, 0.4);
  background: rgba(25, 24, 38, 0.6);
  border-radius: 6px;
  cursor: pointer;
  padding: 4px 8px;
  font-size: 1rem;
  transition: all 0.2s;
  color: #fff;
}

.emoji-button:hover {
  border-color: rgba(212, 175, 55, 0.9);
  transform: translateY(-1px);
}

.form-hint {
  margin-left: 12px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.65);
}

.positive {
  color: #22c55e;
  font-weight: 600;
}

.negative {
  color: #f87171;
  font-weight: 600;
}

.table-card {
  margin-bottom: 28px;
}

.bet-filter-bar {
  margin-bottom: 16px;
}

.bet-filter-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.user-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.user-name {
  font-weight: 600;
}

.period-cell {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.bet-code {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 18px;
}

.bet-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.prize-amount {
  color: #67c23a;
  font-weight: 700;
}

.form-tip {
  margin-left: 10px;
  font-size: 13px;
  color: rgba(240, 240, 248, 0.6);
}

/* 额度划转配置卡片样式 */
:deep(.config-card) {
  height: 100%;
  /* 防止卡片的发光/阴影伪元素覆盖下一行 */
  overflow: hidden;
  /* 行内两列换行时留出垂直间距，避免视觉重叠 */
  margin-bottom: 24px;
  @include glass-card;
  border: 1px solid rgba(212, 175, 55, 0.28) !important;
  background: rgba(24, 26, 40, 0.78) !important;
  transition: all 0.3s ease;

  &:hover {
    border-color: rgba(212, 175, 55, 0.45) !important;
    box-shadow: 0 12px 36px rgba(0, 0, 0, 0.55), 0 4px 16px rgba(212, 175, 55, 0.25) !important;
    transform: translateY(-2px);
  }

  .el-card__header {
    background: rgba(16, 18, 30, 0.6) !important;
    border-bottom: 1px solid rgba(212, 175, 55, 0.18) !important;
    padding: 20px 24px !important;
  }

  .card-header {
    display: flex;
    align-items: center;
    gap: 12px;
    font-weight: 700;
    font-size: 18px;

    .icon {
      font-size: 28px;
    }

    .title {
      font-weight: 700;
      color: #ffeaa0 !important;
      letter-spacing: 0.5px;
    }
  }

  .el-card__body {
    background: transparent !important;
    padding: 24px !important;
  }

  .el-form {
    .el-form-item__label {
      color: rgba(240, 240, 248, 0.85) !important;
      font-weight: 600;
    }
  }
}

/* 额度划转卡片行：增加纵向间距，避免上下贴合 */
:deep(.quota-systems-row) {
  row-gap: 28px; /* 现代浏览器对 flex row-gap 已支持 */
}

/* 重置按钮全局样式 */
.reset-button {
  background: rgba(42, 44, 64, 0.8) !important;
  border: 1px solid rgba(212, 175, 55, 0.25) !important;
  color: rgba(240, 240, 248, 0.85) !important;

  &:hover {
    background: rgba(52, 54, 74, 0.9) !important;
    border-color: rgba(212, 175, 55, 0.4) !important;
    color: #ffeaa0 !important;
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  }

  &:active {
    transform: translateY(0);
  }
}

.action-buttons {
  display: flex;
  gap: 16px;
  justify-content: center;
  margin-top: 32px;
  padding: 24px;
  @include glass-card;
  background: rgba(212, 175, 55, 0.08);
  border: 1px solid rgba(212, 175, 55, 0.18);
}

/* 表格优化 - 统一样式 */
:deep(.el-table) {
  @include glass-card;
  border: 1px solid rgba(212, 175, 55, 0.18);
  background: transparent !important;
  color: #e7ecf6;
  font-size: 13px;
  --el-table-border-color: rgba(255, 236, 179, 0.12);
  --el-table-row-hover-background-color: rgba(212, 175, 55, 0.12);
  --el-table-header-background-color: rgba(24, 26, 34, 0.9);
  --el-table-text-color: #e7ecf6;
  --el-table-header-text-color: #e5d9a3;

  th.el-table__cell {
    background: rgba(24, 26, 34, 0.9) !important;
    color: #e5d9a3 !important;
    font-weight: 700;
    letter-spacing: 0.4px;
    border-bottom: 1px solid rgba(212, 175, 55, 0.22);
    padding: 12px 0;
  }

  td.el-table__cell {
    background: transparent !important;
    color: rgba(240, 240, 248, 0.85);
    border-bottom: 1px solid rgba(255, 236, 179, 0.12);
    padding: 12px 0;
  }

  tr.el-table__row {
    background: rgba(20, 24, 34, 0.76);
  }

  .el-table__body tr:hover > td {
    background: rgba(212, 175, 55, 0.12) !important;
  }

  .el-table__row--striped td {
    background: rgba(24, 26, 40, 0.35) !important;
  }

  .el-table__inner-wrapper::before {
    background-color: transparent !important;
  }

  .el-table__header-wrapper thead,
  .el-table__header-wrapper thead tr,
  .el-table__header-wrapper thead th {
    background: rgba(24, 26, 34, 0.9) !important;
  }

  .el-table__body-wrapper {
    background: rgba(20, 24, 34, 0.76);
  }

  .cell {
    font-size: 13px;
    letter-spacing: 0.2px;
  }
}

/* 表单优化 */
:deep(.el-form) {
  .el-form-item__label {
    color: rgba(240, 240, 248, 0.85);
    font-weight: 600;
  }

  .el-text {
    color: rgba(240, 240, 248, 0.7);
  }
}

/* 对话框优化 */
:deep(.el-dialog) {
  @include glass-card;
  background: rgba(16, 18, 28, 0.95) !important;
  border: 1px solid rgba(212, 175, 55, 0.28);

  .el-dialog__header {
    background: rgba(24, 26, 40, 0.6);
    border-bottom: 1px solid rgba(212, 175, 55, 0.18);
    padding: 20px 24px;

    .el-dialog__title {
      color: #ffeaa0;
      font-weight: 700;
      font-size: 18px;
    }
  }

  .el-dialog__body {
    color: rgba(240, 240, 248, 0.85);
  }

  .el-dialog__footer {
    border-top: 1px solid rgba(212, 175, 55, 0.12);
    padding: 16px 24px;
  }
}

/* Alert 提示优化 */
:deep(.el-alert) {
  @include glass-card;
  background: rgba(24, 26, 40, 0.8) !important;
  border: 1px solid rgba(212, 175, 55, 0.22);

  &.el-alert--success {
    background: rgba(34, 197, 94, 0.12) !important;
    border-color: rgba(34, 197, 94, 0.3);

    .el-alert__title {
      color: #6ee7b7;
    }

    .el-alert__description {
      color: rgba(240, 240, 248, 0.85);
    }
  }

  &.el-alert--warning {
    background: rgba(251, 191, 36, 0.12) !important;
    border-color: rgba(251, 191, 36, 0.3);

    .el-alert__title {
      color: #fcd34d;
    }

    .el-alert__description {
      color: rgba(240, 240, 248, 0.85);
    }
  }

  p {
    margin: 6px 0;
  }
}

/* Tag 标签优化 */
:deep(.el-tag) {
  border: none;
  background: rgba(42, 44, 64, 0.65);
  color: rgba(240, 240, 248, 0.85);
  font-weight: 600;
  letter-spacing: 0.3px;
  border-radius: 6px;
  padding: 4px 10px;

  &.el-tag--success {
    background: rgba(117, 241, 168, 0.18);
    color: #75f1a8;
  }

  &.el-tag--warning {
    background: rgba(255, 214, 120, 0.22);
    color: #ffd786;
  }

  &.el-tag--danger {
    background: rgba(255, 155, 155, 0.2);
    color: #ffa6a6;
  }

  &.el-tag--info {
    background: rgba(128, 200, 255, 0.18);
    color: #80c8ff;
  }
}

/* 按钮组优化 */
:deep(.el-button) {
  font-weight: 600;
  border-radius: 8px;
  transition: $transition;

  &.el-button--primary {
    background: linear-gradient(135deg, #d4af37 0%, #7a5d24 100%);
    border: none;
    color: #1f1505;

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(212, 175, 55, 0.4);
    }
  }

  &.el-button--warning {
    background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%);
    border: none;
    color: #1f1505;

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(245, 158, 11, 0.4);
    }
  }

  &.el-button--danger {
    background: linear-gradient(135deg, #ef4444 0%, #dc2626 100%);
    border: none;

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(239, 68, 68, 0.4);
    }
  }

  &.el-button--success {
    background: linear-gradient(135deg, #10b981 0%, #059669 100%);
    border: none;

    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 20px rgba(16, 185, 129, 0.4);
    }
  }

  // 默认按钮(重置、取消等)
  &.el-button--default,
  &:not([class*='el-button--']) {
    background: rgba(42, 44, 64, 0.8);
    border: 1px solid rgba(212, 175, 55, 0.25);
    color: rgba(240, 240, 248, 0.85);

    &:hover {
      background: rgba(52, 54, 74, 0.9);
      border-color: rgba(212, 175, 55, 0.4);
      color: #ffeaa0;
      transform: translateY(-1px);
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
    }

    &:active {
      transform: translateY(0);
    }
  }

  // Small 尺寸按钮
  &.el-button--small {
    padding: 6px 12px;
    font-size: 13px;
  }
}

/* InputNumber 输入数字框优化 */
:deep(.el-input-number) {
  .el-input-number__decrease,
  .el-input-number__increase {
    background: linear-gradient(135deg, #d4af37 0%, #7a5d24 100%);
    border: none;
    color: #1f1505;

    &:hover {
      background: linear-gradient(135deg, #e5c04d 0%, #8b6d2f 100%);
      color: #1f1505;
    }

    &.is-disabled {
      background: rgba(42, 44, 64, 0.4);
      color: rgba(240, 240, 248, 0.3);
    }
  }

  .el-input__wrapper {
    background: rgba(28, 28, 30, 0.85);
    border: 1px solid rgba(212, 175, 55, 0.18);

    &:hover {
      border-color: rgba(212, 175, 55, 0.35);
    }
  }
}

/* Input 输入框通用优化 */
:deep(.el-input) {
  --el-input-bg-color: rgba(24, 26, 40, 0.92);
  --el-fill-color-blank: rgba(24, 26, 40, 0.92);
  --el-input-text-color: #f5f5f7;
  --el-text-color-regular: #f5f5f7;
  --el-text-color-placeholder: rgba(240, 240, 248, 0.4);
  --el-border-color: rgba(212, 175, 55, 0.32);
  --el-border-color-hover: rgba(212, 175, 55, 0.6);

  .el-input__wrapper {
    background: rgba(24, 26, 40, 0.92) !important;
    border: 1px solid rgba(212, 175, 55, 0.32) !important;
    box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.28) inset !important;

    &:hover {
      box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.5) inset !important;
    }

    &.is-focus {
      border-color: rgba(212, 175, 55, 0.95) !important;
      box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.9) inset, 0 0 0 3px rgba(212, 175, 55, 0.25) !important;
    }
  }

  .el-input__inner {
    color: #f5f5f7 !important;
    background-color: transparent !important;

    &::placeholder {
      color: rgba(240, 240, 248, 0.4) !important;
    }
  }
}

/* Textarea 文本域优化 */
:deep(.el-textarea) {
  .el-textarea__inner {
    background-color: rgba(24, 26, 40, 0.6) !important;
    border: 1px solid rgba(212, 175, 55, 0.2) !important;
    color: rgba(240, 240, 248, 0.9) !important;

    &:hover {
      border-color: rgba(212, 175, 55, 0.4) !important;
    }

    &:focus {
      border-color: rgba(212, 175, 55, 0.6) !important;
    }

    &::placeholder {
      color: rgba(240, 240, 248, 0.4) !important;
    }
  }
}

/* Select 选择器优化 */
:deep(.el-select) {
  --el-input-bg-color: rgba(24, 26, 40, 0.92);
  --el-fill-color-blank: rgba(24, 26, 40, 0.92);
  --el-input-text-color: #f5f5f7;
  --el-text-color-regular: #f5f5f7;
  --el-text-color-placeholder: rgba(240, 240, 248, 0.4);
  --el-border-color: rgba(212, 175, 55, 0.32);
  --el-border-color-hover: rgba(212, 175, 55, 0.6);
  --el-select-border-color-hover: rgba(212, 175, 55, 0.6);

  .el-input__wrapper {
    background: rgba(24, 26, 40, 0.92) !important;
    border: 1px solid rgba(212, 175, 55, 0.32) !important;
    box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.28) inset !important;

    &:hover {
      box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.5) inset !important;
    }

    .el-input__inner {
      color: #f5f5f7 !important;
      background: transparent !important;
    }

    .el-input__suffix {
      .el-icon {
        color: #d4af37 !important;
      }
    }
  }

  .el-input.is-focus .el-input__wrapper,
  .el-input__wrapper.is-focus {
    border-color: rgba(212, 175, 55, 0.95) !important;
    box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.9) inset, 0 0 0 3px rgba(212, 175, 55, 0.25) !important;
  }
}

/* 分页器优化 */
:deep(.el-pagination) {
  .el-pager li {
    background: rgba(24, 26, 40, 0.65);
    color: rgba(240, 240, 248, 0.85);
    border: 1px solid rgba(212, 175, 55, 0.18);
    border-radius: 6px;

    &:hover {
      background: rgba(212, 175, 55, 0.18);
      color: #ffeaa0;
    }

    &.is-active {
      background: linear-gradient(135deg, #d4af37 0%, #7a5d24 100%);
      color: #1f1505;
      border-color: transparent;
    }
  }

  button {
    background: rgba(24, 26, 40, 0.65);
    color: rgba(240, 240, 248, 0.85);
    border: 1px solid rgba(212, 175, 55, 0.18);
    border-radius: 6px;

    &:hover {
      background: rgba(212, 175, 55, 0.18);
      color: #ffeaa0;
    }
  }

  .el-pagination__total {
    color: rgba(240, 240, 248, 0.85);
  }
}
</style>

<style lang="scss">
/* 全局弹窗样式 - 用于 append-to-body 的弹窗（如子组件的弹窗） */
.el-overlay .el-dialog,
body > .el-dialog {
  background: rgba(16, 18, 28, 0.95) !important;
  border: 1px solid rgba(212, 175, 55, 0.28);
  backdrop-filter: blur(20px);
  border-radius: 16px;
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.5);
  max-height: 85vh; /* 与全局限制一致，防止内容溢出 */
  display: flex;
  flex-direction: column;

  .el-dialog__header {
    background: rgba(24, 26, 40, 0.6);
    border-bottom: 1px solid rgba(212, 175, 55, 0.18);
    padding: 20px 24px;

    .el-dialog__title {
      color: #ffeaa0;
      font-weight: 700;
      font-size: 18px;
    }

    .el-dialog__close {
      color: rgba(240, 240, 248, 0.6);

      &:hover {
        color: #ffeaa0;
      }
    }
  }

  .el-dialog__body {
    color: rgba(240, 240, 248, 0.85);
  }

  .el-dialog__footer {
    border-top: 1px solid rgba(212, 175, 55, 0.12);
    padding: 16px 24px;
  }

  /* 弹窗内按钮统一暗金主题（避免默认蓝色） */
  .el-button {
    border-radius: 8px;
    font-weight: 600;
  }

  .el-button:not(.el-button--primary) {
    background: rgba(24, 26, 40, 0.65);
    color: rgba(240, 240, 248, 0.85);
    border: 1px solid rgba(212, 175, 55, 0.18);
  }

  .el-button:not(.el-button--primary):hover {
    background: rgba(212, 175, 55, 0.18);
    color: #ffeaa0;
  }

  .el-button--primary {
    background: linear-gradient(135deg, #d4af37 0%, #7a5d24 100%) !important;
    border: none !important;
    color: #1f1505 !important;
  }

  .el-button--primary:hover {
    filter: brightness(1.05);
    transform: translateY(-1px);
  }

  /* 单选框暗金主题 */
  .el-radio {
    .el-radio__label {
      color: rgba(240, 240, 248, 0.85);
    }

    .el-radio__input .el-radio__inner {
      border-color: rgba(212, 175, 55, 0.4);
    }

    .el-radio__input.is-checked .el-radio__inner {
      background-color: #d4af37;
      border-color: #d4af37;
    }

    &.is-checked .el-radio__label {
      color: #ffeaa0;
      font-weight: 600;
    }
  }
}
</style>
