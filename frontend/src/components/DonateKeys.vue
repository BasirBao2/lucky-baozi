<template>
  <div class="donate-keys-container">
    <div class="donate-info">
      <p class="info-text">选择目标分组，粘贴要投喂的 Key（逗号或回车分隔）。系统会先测试，仅保留测通的 Key，再发放奖励。</p>
    </div>

    <el-card class="donate-card">
      <el-form label-width="120px" v-if="!submitted">
        <el-form-item label="目标分组">
          <div style="width: 100%;">
            <div style="display: flex; gap: 8px;">
              <el-select v-model="groupId" filterable placeholder="请选择分组" class="w-full-sm" :loading="loadingGroups" popper-class="donate-keys-dropdown" style="width: 360px;">
                <el-option v-for="g in groups" :key="g.id" :label="g.display_name || g.name || ('#' + g.id)" :value="g.id" />
              </el-select>
              <el-button class="ml-1" :loading="loadingGroups" @click="loadGroups">刷新</el-button>
            </div>
            <div v-if="selectedGroupChannelUrl" class="channel-hint">
              <el-icon><InfoFilled /></el-icon>
              <span>您可以前往 </span>
              <a :href="selectedGroupChannelUrl" target="_blank" class="channel-link">{{ selectedGroupChannelUrl }}</a>
              <span> 获取 Key</span>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="Key 列表">
<el-input ref="keysInputRef" v-model="keysText" type="textarea" :rows="6" placeholder="支持：key1,key2 或 每行一个" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="submitting" @click="submit">
            <template #default>{{ submitting ? '测试并提交中...' : '测试并提交' }}</template>
          </el-button>
        </el-form-item>
      </el-form>

      <div v-else class="after-submit">
        <el-result icon="success" title="已提交后台校验" sub-title="系统正在分片测试与保存，通过的将自动发放奖励">
          <template #extra>
            <div v-if="taskId" class="task-line">任务ID：{{ taskId }}</div>
            <div class="actions">
              <el-button type="primary" @click="goRecords">查看投喂记录</el-button>
              <el-button @click="continueFeed">继续投喂</el-button>
            </div>
          </template>
        </el-result>
      </div>
    </el-card>

    <div v-if="result" class="result-area">
      <el-result
        icon="success"
        :title="`投喂完成：通过 ${counts.valid}，跳过 ${counts.skipped}，无效 ${counts.invalid}`"
        :sub-title="result.award_dollars > 0 ? `已发放 $${result.award_dollars} 额度并赠送 ${result.award_free_lottery} 次免费抽奖` : '无奖励发放（本次没有通过项或全部已存在）'"
      >
        <template #extra>
          <div class="result-line">分组：{{ result.group_name }}（ID: {{ result.group_id }}）</div>
          <div class="result-line">
            通过：{{ counts.valid }}，跳过：{{ counts.skipped }}（含已存在 {{ result.pre_exist_count || 0 }}、忽略 {{ result.ignored_count || 0 }}），无效：{{ counts.invalid }}
          </div>
          <el-button type="primary" @click="reset">继续投喂</el-button>
          <el-button @click="viewRecords">查看投喂记录</el-button>
        </template>
      </el-result>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, computed, nextTick, onUnmounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { InfoFilled } from '@element-plus/icons-vue'
import { getGptGroups, commitKeysAsync, getCommitTaskStatus } from '@/api/gptload'
import { useTaskWebSocket } from '@/composables/useTaskWebSocket'

const groups = ref([])
const loadingGroups = ref(false)
const groupId = ref(null)
const keysText = ref('')
const submitting = ref(false)
const result = ref(null)
const taskId = ref('')
const polling = ref(null)
const submitted = ref(false)
const keysInputRef = ref(null)
const router = useRouter()

// WebSocket 支持
const { connect: connectWS, disconnect: disconnectWS, connected: wsConnected } = useTaskWebSocket()

// 统计汇总（小批量同步返回时展示）
const counts = computed(() => {
  if (!result.value) return { valid: 0, skipped: 0, invalid: 0 }
  const valid = Number(result.value.valid_count || 0)
  const invalid = Number(result.value.invalid_count || 0)
  const ignored = Number(result.value.ignored_count || 0)
  // 注意：ignored_count 已经包含了 pre_exist，不要重复计算
  return { valid, invalid, skipped: ignored }
})

// 当前选中分组的渠道地址
const selectedGroupChannelUrl = computed(() => {
  if (!groupId.value) return null
  const group = groups.value.find(g => g.id === groupId.value)
  return group?.channel_url || null
})

const loadGroups = async () => {
  loadingGroups.value = true
  try {
    const r = await getGptGroups()
    groups.value = r?.data || []
  } catch (e) {
    ElMessage.error('获取分组失败')
  } finally {
    loadingGroups.value = false
  }
}

onMounted(loadGroups)

const submit = async () => {
  if (!groupId.value) { ElMessage.warning('请选择分组'); return }
  if (!keysText.value.trim()) { ElMessage.warning('请粘贴至少一个 Key'); return }
  try {
    submitting.value = true
    const res = await commitKeysAsync({ group_id: groupId.value, keys_text: keysText.value })
    // 小批量（<10）直接返回结果；大批量返回 task_id
    if (res?.task_id) {
      taskId.value = res.task_id
      submitted.value = true
      ElMessage.success('已提交，正在后台校验。结果稍后可在“投喂记录”查看')
      startPolling()
    } else if (res?.success && res?.data) {
      result.value = res.data
      const v = Number(result.value.valid_count||0)
      const i = Number(result.value.invalid_count||0)
      const preExist = Number(result.value.pre_exist_count||0)
      const award = Number(res.data.award_dollars||0)
      const lottery = Number(res.data.award_free_lottery||0)
      
      // 使用弹窗显示结果
      showResultDialog(v, i, preExist, award, lottery, res.data.group_name || 'gemini')
    } else {
      ElMessage.error(res?.message || '提交失败')
    }
  } catch (e) {
    const detail = e?.response?.data
    ElMessage.error(detail?.message || '提交失败，请稍后再试')
  } finally {
    submitting.value = false
  }
}

const reset = () => {
  result.value = null
  keysText.value = ''
  taskId.value = ''
  submitted.value = false
  nextTick(() => {
    try { keysInputRef.value?.focus?.() } catch (e) {}
  })
}

const viewRecords = () => {
  window.location.hash = '#donate-records'
  try { window.dispatchEvent(new HashChangeEvent('hashchange')) } catch (e) {}
}

const startPolling = () => {
  stopPolling()
  polling.value = setInterval(async () => {
    try {
      if (!taskId.value) return
      const r = await getCommitTaskStatus(taskId.value)
      const st = r?.data?.status
      if (st === 'completed' || st === 'failed') {
        stopPolling()
        if (st === 'completed') {
          ElMessage.success('后台校验已完成，可前往“投喂记录”查看结果')
        } else {
          ElMessage.warning('后台校验失败，请查看记录或稍后重试')
        }
      }
    } catch (e) { /* 忽略轮询异常 */ }
  }, 2000)
}

const stopPolling = () => {
  if (polling.value) { clearInterval(polling.value); polling.value = null }
}

onMounted(() => {
  // 页面关闭清理轮询
  window.addEventListener('beforeunload', stopPolling)
})

const goRecords = () => {
  try {
    router.push({ path: '/dashboard', hash: '#donate-records' })
    setTimeout(() => { try { window.dispatchEvent(new HashChangeEvent('hashchange')) } catch (e) {} }, 0)
  } catch (e) {
    viewRecords()
  }
}
const continueFeed = () => { reset() }

// 显示结果弹窗
const showResultDialog = (valid, invalid, preExist, award, lottery, groupName) => {
  const messageLines = [
    `<div style="font-size: 16px; line-height: 2;">`,
    `<p><strong>分组：</strong>${groupName}</p>`,
    `<p><strong>通过：</strong><span style="color: #67c23a;">${valid}</span> 个 | `,
    `<strong>无效：</strong><span style="color: #f56c6c;">${invalid}</span> 个 | `,
    `<strong>已存在：</strong><span style="color: #409eff;">${preExist}</span> 个</p>`,
  ]
  
  if (award > 0 || lottery > 0) {
    messageLines.push(
      `<p style="color: #67c23a; font-weight: bold;">`,
      `✓ 已发放 $${award} 额度`,
      lottery > 0 ? ` + ${lottery} 次免费抽奖` : '',
      `</p>`
    )
  } else {
    messageLines.push(`<p style="color: #909399;">无奖励发放</p>`)
  }
  
  messageLines.push(`</div>`)
  
  ElMessageBox({
    title: '投喂完成',
    dangerouslyUseHTMLString: true,
    message: messageLines.join(''),
    confirmButtonText: '查看投喂记录',
    cancelButtonText: '继续投喂',
    showCancelButton: true,
    type: 'success',
    center: true
  }).then(() => {
    goRecords()
  }).catch(() => {
    reset()
  })
}
</script>

<style scoped lang="scss">
.donate-keys-container { max-width: 900px; margin: 0 auto; }
.donate-info { text-align: center; margin-bottom: 1.5rem; }
.info-text {
  color: rgba(240, 240, 248, 0.75);
  font-size: 0.95rem;
  line-height: 1.6;
  margin: 0;
}
.donate-card {
  margin-bottom: 1rem;
  border-radius: 12px;
  background: rgba(16, 18, 30, 0.92) !important;
  border: 1px solid rgba(212, 175, 55, 0.18) !important;
}

:deep(.donate-card .el-card__body) {
  background: transparent;
  color: rgba(240, 240, 248, 0.85);
}

.ml-1 { margin-left: 8px; }
.result-area { margin-top: 1rem; }
.result-line {
  margin: 0.5rem 0;
  font-size: 1rem;
  color: rgba(240, 240, 248, 0.85);
}
.after-submit { padding: 1rem 0; }
.task-line {
  margin-bottom: 0.75rem;
  color: rgba(240, 240, 248, 0.6);
  font-size: 0.9rem;
}
.actions {
  display: flex;
  gap: 0.75rem;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 1rem;
}

.channel-hint {
  margin-top: 8px;
  padding: 8px 12px;
  background: linear-gradient(135deg, rgba(212, 175, 55, 0.1), rgba(212, 175, 55, 0.15));
  border-left: 3px solid #d4af37;
  border-radius: 6px;
  font-size: 0.9rem;
  color: rgba(240, 240, 248, 0.75);
  display: flex;
  align-items: center;
  gap: 6px;
}

.channel-hint .el-icon {
  color: #ffeaa0;
  font-size: 1.1rem;
}

.channel-link {
  color: #d4af37;
  font-weight: 600;
  text-decoration: none;
  word-break: break-all;
}

.channel-link:hover {
  color: #ffd700;
  text-decoration: underline;
}

/* Element Plus 组件暗色适配 */
:deep(.el-form-item__label) {
  color: rgba(240, 240, 248, 0.85) !important;
}

:deep(.el-select) {
  width: 100%;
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

:deep(.el-input) {
  --el-input-bg-color: rgba(24, 26, 40, 0.92);
  --el-fill-color-blank: rgba(24, 26, 40, 0.92);
  --el-input-text-color: #f5f5f7;
  --el-text-color-regular: #f5f5f7;
  --el-text-color-placeholder: rgba(240, 240, 248, 0.4);
  --el-border-color: rgba(212, 175, 55, 0.32);
  --el-border-color-hover: rgba(212, 175, 55, 0.6);
}

:deep(.el-input__wrapper) {
  background: rgba(24, 26, 40, 0.92) !important;
  border: 1px solid rgba(212, 175, 55, 0.32) !important;
  box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.28) inset !important;
}

:deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.5) inset !important;
}

:deep(.el-input__wrapper.is-focus) {
  border-color: rgba(212, 175, 55, 0.95) !important;
  box-shadow: 0 0 0 1px rgba(212, 175, 55, 0.9) inset, 0 0 0 3px rgba(212, 175, 55, 0.25) !important;
}

:deep(.el-input__inner) {
  color: #f5f5f7 !important;
  background-color: transparent !important;
}

:deep(.el-input__inner::placeholder) {
  color: rgba(240, 240, 248, 0.4) !important;
}

:deep(.el-textarea__inner) {
  background-color: rgba(24, 26, 40, 0.6) !important;
  border: 1px solid rgba(212, 175, 55, 0.2) !important;
  color: rgba(240, 240, 248, 0.9) !important;
}

:deep(.el-textarea__inner:hover) {
  border-color: rgba(212, 175, 55, 0.4) !important;
}

:deep(.el-textarea__inner:focus) {
  border-color: rgba(212, 175, 55, 0.6) !important;
}

:deep(.el-textarea__inner::placeholder) {
  color: rgba(240, 240, 248, 0.4) !important;
}

/* 下拉面板样式 */
:global(.donate-keys-dropdown) {
  background: rgba(16, 18, 30, 0.96) !important;
  border: 1px solid rgba(212, 175, 55, 0.28) !important;
  box-shadow: 0 18px 36px rgba(0, 0, 0, 0.5) !important;

  .el-select-dropdown__item {
    color: rgba(240, 240, 248, 0.85) !important;
    background-color: transparent !important;

    &.hover,
    &:hover {
      background: rgba(212, 175, 55, 0.14) !important;
      color: #ffeaa0 !important;
    }

    &.selected {
      background: rgba(212, 175, 55, 0.22) !important;
      color: #ffd700 !important;
      font-weight: 600;
    }

    &.is-disabled {
      color: rgba(240, 240, 248, 0.3) !important;
      background: transparent !important;
    }
  }

  .el-select-dropdown__empty {
    color: rgba(240, 240, 248, 0.5) !important;
  }
}
</style>
