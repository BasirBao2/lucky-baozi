<template>
  <div class="redemption-manage">
    <!-- 统计卡片 -->
    <el-row :gutter="20" class="stats-cards">
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%)">
              <el-icon><Ticket /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ statistics.total_codes }}</div>
              <div class="stat-label">总兑换码</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%)">
              <el-icon><CircleCheck /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ statistics.enabled_codes }}</div>
              <div class="stat-label">启用中</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)">
              <el-icon><CircleClose /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">{{ statistics.used_up_codes }}</div>
              <div class="stat-label">已用完</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card shadow="hover">
          <div class="stat-card">
            <div class="stat-icon" style="background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)">
              <el-icon><Money /></el-icon>
            </div>
            <div class="stat-content">
              <div class="stat-value">${{ statistics.total_amount }}</div>
              <div class="stat-label">总兑换金额</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 工具栏 -->
    <el-card shadow="never" class="toolbar-card">
      <div class="toolbar">
        <div class="toolbar-left">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索兑换码或名称"
            clearable
            @clear="handleSearch"
            @keyup.enter="handleSearch"
            class="w-full-sm"
            style="width: 300px;"
          >
            <template #append>
              <el-button icon="Search" @click="handleSearch" />
            </template>
          </el-input>
          <el-select v-model="statusFilter" placeholder="状态筛选" clearable @change="handleSearch" class="w-full-sm" style="width: 150px; margin-left: 10px;">
            <el-option label="全部" value="" />
            <el-option label="启用" :value="1" />
            <el-option label="禁用" :value="2" />
            <el-option label="已用完" :value="3" />
          </el-select>
        </div>
        <div class="toolbar-right">
          <el-popconfirm title="确定批量删除选中的兑换码？" @confirm="handleBatchDelete">
            <template #reference>
              <el-button type="danger" :disabled="selectedRows.length === 0">批量删除</el-button>
            </template>
          </el-popconfirm>
          <el-button type="primary" @click="showCreateDialog">
            <el-icon><Plus /></el-icon>
            创建兑换码
          </el-button>
          <el-button @click="loadData">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 兑换码列表 -->
    <el-card shadow="never">
      <div class="table-responsive">
      <el-table ref="tableRef" :data="codes" border stripe v-loading="loading" @selection-change="handleSelectionChange" row-key="id">
        <el-table-column type="selection" width="55" />
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="code" label="兑换码" width="200">
          <template #default="{ row }">
            <div class="code-cell">
              <span>{{ row.code }}</span>
              <el-button link size="small" @click="copyCode(row.code)">
                <el-icon><CopyDocument /></el-icon>
              </el-button>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="名称" width="150" />
        <el-table-column prop="amount" label="金额" width="100">
          <template #default="{ row }">
            <el-tag type="success">${{ row.amount }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="used_count" label="使用次数" width="120">
          <template #default="{ row }">
            <span>{{ row.used_count }} / {{ row.max_uses }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180">
          <template #default="{ row }">
            {{ formatTime(row.created_at) }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 1"
              type="warning"
              size="small"
              @click="handleToggleStatus(row, 2)"
            >
              禁用
            </el-button>
            <el-button
              v-else-if="row.status === 2"
              type="success"
              size="small"
              @click="handleToggleStatus(row, 1)"
            >
              启用
            </el-button>
            <el-button
              type="primary"
              size="small"
              @click="showEditDialog(row)"
            >
              编辑
            </el-button>
            <el-popconfirm
              title="确定删除此兑换码？"
              @confirm="handleDelete(row.id)"
            >
              <template #reference>
                <el-button type="danger" size="small">删除</el-button>
              </template>
            </el-popconfirm>
          </template>
        </el-table-column>
      </el-table>
      </div>

      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        @current-change="loadCodes"
        @size-change="loadCodes"
        layout="total, sizes, prev, pager, next, jumper"
        :page-sizes="[10, 20, 50, 100]"
        class="pagination"
      />
    </el-card>

    <!-- 创建/编辑兑换码对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="600px"
      class="dark-gold-dialog"
      append-to-body
      @close="resetForm"
    >
      <el-form :model="form" :rules="rules" ref="formRef" label-width="140px">
        <el-form-item label="兑换码名称" prop="name">
          <el-input v-model="form.name" placeholder="请输入兑换码名称" />
        </el-form-item>

        <el-form-item label="兑换金额" prop="amount">
          <el-input-number
            v-model="form.amount"
            :min="0.01"
            :max="10000"
            :precision="2"
            :step="1"
            style="width: 100%;"
          />
          <span style="margin-left: 10px; color: #d4af37; font-weight: 600;">美元</span>
        </el-form-item>

        <el-form-item label="最大使用次数" prop="max_uses">
          <el-input-number
            v-model="form.max_uses"
            :min="1"
            :max="10000"
            style="width: 100%;"
          />
        </el-form-item>

        <el-form-item label="创建方式" prop="createMode" v-if="!isEdit">
          <el-radio-group v-model="form.createMode">
            <el-radio value="auto">自动生成（批量）</el-radio>
            <el-radio value="manual">手动创建（单个）</el-radio>
          </el-radio-group>
        </el-form-item>

        <el-form-item label="生成数量" prop="count" v-if="!isEdit && form.createMode === 'auto'">
          <el-input-number
            v-model="form.count"
            :min="1"
            :max="100"
            style="width: 100%;"
          />
        </el-form-item>

        <el-form-item label="自定义兑换码" prop="custom_code" v-if="!isEdit && form.createMode === 'manual'">
          <el-input
            v-model="form.custom_code"
            placeholder="请输入自定义兑换码（字母、数字、下划线、连字符）"
          />
          <div style="color: #909399; font-size: 12px; margin-top: 5px;">
            只能包含字母、数字、下划线和连字符，长度4-50个字符
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit" :loading="submitting">
          {{ isEdit ? '保存' : '创建' }}
        </el-button>
      </template>
    </el-dialog>

    <!-- 生成结果对话框 -->
    <el-dialog v-model="resultDialogVisible" title="兑换码生成成功" width="600px" append-to-body class="dark-gold-dialog">
      <div class="result-content">
        <el-alert
          title="兑换码已生成"
          type="success"
          :closable="false"
          style="margin-bottom: 20px;"
        >
          <template #default>
            <p>成功生成 {{ generatedCodes.length }} 个兑换码，请妥善保存</p>
          </template>
        </el-alert>

        <div class="codes-list">
          <div v-for="(code, index) in generatedCodes" :key="index" class="code-item">
            <span class="code-text">{{ code }}</span>
            <el-button link size="small" @click="copyCode(code)">
              <el-icon><CopyDocument /></el-icon>
              复制
            </el-button>
          </div>
        </div>

        <div style="margin-top: 20px; text-align: center;">
          <el-button type="primary" @click="copyAllCodes">
            <el-icon><CopyDocument /></el-icon>
            复制全部
          </el-button>
        </div>
      </div>

      <template #footer>
        <el-button @click="resultDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import {
  Ticket,
  CircleCheck,
  CircleClose,
  Money,
  Search,
  Plus,
  Refresh,
  CopyDocument
} from '@element-plus/icons-vue'
import {
  getRedemptionCodes,
  createRedemptionCodes,
  updateRedemptionCode,
  deleteRedemptionCode,
  getRedemptionStatistics
} from '@/api/redemption'

// 数据状态
const loading = ref(false)
const submitting = ref(false)
const codes = ref([])
const selectedRows = ref([])
const tableRef = ref(null)
const currentPage = ref(1)
const pageSize = ref(20)
const total = ref(0)
const searchKeyword = ref('')
const statusFilter = ref('') // 空字符串表示"全部"

// 统计数据
const statistics = ref({
  total_codes: 0,
  enabled_codes: 0,
  used_up_codes: 0,
  total_amount: '0.00',
  total_redeems: 0
})

// 对话框状态
const dialogVisible = ref(false)
const resultDialogVisible = ref(false)
const dialogTitle = ref('创建兑换码')
const isEdit = ref(false)
const editId = ref(null)
const generatedCodes = ref([])

// 表单数据
const formRef = ref(null)
const form = reactive({
  name: '',
  amount: 1,
  max_uses: 1,
  count: 1,
  custom_code: '',
  createMode: 'auto'
})

// 表单验证规则
const rules = {
  name: [
    { required: true, message: '请输入兑换码名称', trigger: 'blur' },
    { min: 1, max: 100, message: '名称长度在 1 到 100 个字符', trigger: 'blur' }
  ],
  amount: [
    { required: true, message: '请输入兑换金额', trigger: 'blur' }
  ],
  max_uses: [
    { required: true, message: '请输入最大使用次数', trigger: 'blur' }
  ],
  count: [
    { required: true, message: '请输入生成数量', trigger: 'blur' }
  ],
  custom_code: [
    { min: 4, max: 50, message: '兑换码长度在 4 到 50 个字符', trigger: 'blur' },
    { pattern: /^[A-Za-z0-9_-]+$/, message: '只能包含字母、数字、下划线和连字符', trigger: 'blur' }
  ]
}

// 加载数据
const loadData = async () => {
  await Promise.all([loadStatistics(), loadCodes()])
}

// 加载统计数据
const loadStatistics = async () => {
  try {
    const res = await getRedemptionStatistics()
    // 请求封装已返回 response.data，这里直接赋值
    statistics.value = res
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

// 加载兑换码列表
const loadCodes = async () => {
  loading.value = true
  try {
    // 构建查询参数，过滤掉空值
    const params = {
      page: currentPage.value,
      page_size: pageSize.value
    }
    
    // 只有非空值才添加到参数中
    if (statusFilter.value !== '' && statusFilter.value !== null) {
      params.status = statusFilter.value
    }
    if (searchKeyword.value) {
      params.keyword = searchKeyword.value
    }
    
    const res = await getRedemptionCodes(params)
    // res 已是后端返回体：{ data: [], total: number, ... }
    codes.value = res.data
    total.value = res.total
  } catch (error) {
    ElMessage.error('加载兑换码列表失败')
  } finally {
    loading.value = false
  }
}

// 搜索
const handleSearch = () => {
  currentPage.value = 1
  loadCodes()
}

// 显示创建对话框
const showCreateDialog = () => {
  isEdit.value = false
  dialogTitle.value = '创建兑换码'
  resetForm()
  dialogVisible.value = true
}

// 显示编辑对话框
const showEditDialog = (row) => {
  isEdit.value = true
  dialogTitle.value = '编辑兑换码'
  editId.value = row.id
  form.name = row.name
  form.amount = parseFloat(row.amount)
  form.max_uses = row.max_uses
  dialogVisible.value = true
}

// 提交表单
const handleSubmit = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (!valid) return

    submitting.value = true
    try {
      if (isEdit.value) {
        // 更新
        await updateRedemptionCode(editId.value, {
          name: form.name
        })
        ElMessage.success('更新成功')
        dialogVisible.value = false
      } else {
        // 创建
        const data = {
          name: form.name,
          amount: form.amount,
          max_uses: form.max_uses
        }

        if (form.createMode === 'auto') {
          data.count = form.count
        } else {
          data.count = 1
          data.custom_code = form.custom_code
        }

        const res = await createRedemptionCodes(data)
        // 创建接口返回 { codes: string[], count: number }
        generatedCodes.value = res.codes
        dialogVisible.value = false
        resultDialogVisible.value = true
        ElMessage.success('创建成功')
      }

      await loadData()
    } catch (error) {
      ElMessage.error(error.response?.data?.detail || '操作失败')
    } finally {
      submitting.value = false
    }
  })
}

// 切换状态
const handleToggleStatus = async (row, newStatus) => {
  try {
    await updateRedemptionCode(row.id, { status: newStatus })
    ElMessage.success('状态更新成功')
    await loadData()
  } catch (error) {
    ElMessage.error('状态更新失败')
  }
}

// 删除
const handleDelete = async (id) => {
  try {
    await deleteRedemptionCode(id)
    ElMessage.success('删除成功')
    await loadData()
  } catch (error) {
    ElMessage.error('删除失败')
  }
}

// 表格勾选变化
const handleSelectionChange = (rows) => {
  selectedRows.value = rows
}

// 批量删除
const handleBatchDelete = async () => {
  if (!selectedRows.value.length) return
  try {
    const ids = selectedRows.value.map(r => r.id)
    await Promise.all(ids.map(id => deleteRedemptionCode(id)))
    ElMessage.success(`批量删除成功（${ids.length} 条）`)
    selectedRows.value = []
    if (tableRef.value) tableRef.value.clearSelection()
    await loadData()
  } catch (error) {
    ElMessage.error('批量删除失败')
  }
}

// 复制兑换码
const copyCode = (code) => {
  navigator.clipboard.writeText(code).then(() => {
    ElMessage.success('复制成功')
  }).catch(() => {
    ElMessage.error('复制失败')
  })
}

// 复制所有兑换码
const copyAllCodes = () => {
  const text = generatedCodes.value.join('\n')
  navigator.clipboard.writeText(text).then(() => {
    ElMessage.success('复制成功')
  }).catch(() => {
    ElMessage.error('复制失败')
  })
}

// 重置表单
const resetForm = () => {
  form.name = ''
  form.amount = 1
  form.max_uses = 1
  form.count = 1
  form.custom_code = ''
  form.createMode = 'auto'
  editId.value = null
  if (formRef.value) {
    formRef.value.clearValidate()
  }
}

// 格式化时间
const formatTime = (time) => {
  if (!time) return '-'
  return new Date(time).toLocaleString('zh-CN')
}

// 获取状态类型
const getStatusType = (status) => {
  const map = { 1: 'success', 2: 'warning', 3: 'info' }
  return map[status] || ''
}

// 获取状态文本
const getStatusText = (status) => {
  const map = { 1: '启用', 2: '禁用', 3: '已用完' }
  return map[status] || '未知'
}

// 初始化
onMounted(() => {
  loadData()
})
</script>

<style scoped lang="scss">
.redemption-manage {
  width: 100%;
  min-height: 100%;

  .stats-cards {
    margin-bottom: 20px;

    .stat-card {
      display: flex;
      align-items: center;
      gap: 15px;

      .stat-icon {
        width: 60px;
        height: 60px;
        border-radius: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        color: white;
        font-size: 28px;
      }

      .stat-content {
        flex: 1;

        .stat-value {
          font-size: 24px;
          font-weight: bold;
          color: #e7ecf6;
        }

        .stat-label {
          font-size: 14px;
          color: rgba(240, 240, 248, 0.75);
          margin-top: 4px;
        }
      }
    }
  }

  .toolbar-card {
    margin-bottom: 20px;

    .toolbar {
      display: flex;
      justify-content: space-between;
      align-items: center;

      .toolbar-left {
        display: flex;
        align-items: center;
      }

      .toolbar-right {
        display: flex;
        gap: 10px;
      }
    }
  }

  .code-cell {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .pagination {
    margin-top: 20px;
    display: flex;
    justify-content: center;
  }

  .result-content {
    .codes-list {
      max-height: 400px;
      overflow-y: auto;
      border: 1px solid #EBEEF5;
      border-radius: 4px;
      padding: 10px;

      .code-item {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px;
        border-bottom: 1px solid #EBEEF5;

        &:last-child {
          border-bottom: none;
        }

        .code-text {
          font-family: monospace;
          font-size: 14px;
          color: #303133;
        }
      }
    }
  }
}
</style>
