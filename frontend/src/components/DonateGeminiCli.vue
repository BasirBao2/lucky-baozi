<template>
  <div class="donate-container">
    <div class="donate-info">
      <p class="info-text">贡献你的 GCP Project（Gemini for Google Cloud），系统将自动创建渠道并发放奖励。</p>
    </div>

    <el-steps :active="activeStep" align-center finish-status="success" class="donate-steps">
      <el-step title="阅读指引" />
      <el-step title="填写 Project ID" />
      <el-step title="授权" />
      <el-step title="确认并提交" />
      <el-step title="完成" />
    </el-steps>

    <!-- Step 0: 指南 -->
    <div v-show="activeStep === 0" class="step-card">
      <el-alert type="info" show-icon>
        <template #title>开始前请先阅读创建指引</template>
        <template #default>
          <div>
            请先阅读 <a href="https://linux.do/t/topic/1117814?u=basirbao" target="_blank">这篇指南</a>，了解如何创建 GeminiCli 渠道。
          </div>
        </template>
      </el-alert>
      <div class="actions">
        <el-button type="primary" @click="openGuide">打开创建指引</el-button>
        <el-button @click="activeStep = 1">我已阅读，继续</el-button>
      </div>
    </div>

    <!-- Step 1: Project ID -->
    <div v-show="activeStep === 1" class="step-card">
      <el-form label-width="120px">
        <el-form-item label="Project ID">
          <el-input v-model="projectId" placeholder="例如：my-project-123" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="authLoading" @click="startOAuth">
            <template #default>{{ authLoading ? '授权中...' : 'Google OAuth 授权' }}</template>
          </el-button>
          <el-button @click="openGcpDashboard">获取 Project ID</el-button>
          <span v-if="stateKey" class="state-text">State: {{ stateKey }}</span>
        </el-form-item>
      </el-form>
      <el-alert class="mt-1" type="info" show-icon title="提示">
        授权回调页会尝试向本页发送消息，若回调域名不同，可复制授权链接在正确域名完成授权。
      </el-alert>
    </div>

    <!-- Step 2: 授权中 -->
    <div v-show="activeStep === 2" class="step-card">
      <el-alert type="info" title="请在弹出的 Google 页面完成授权" show-icon />
      <div class="actions">
        <el-button @click="openGcpDashboard">获取 Project ID</el-button>
        <el-button @click="activeStep = 1">返回</el-button>
      </div>
      <el-divider content-position="left">如果回调页面打不开（出现 localhost:8080）</el-divider>
      <el-form label-width="160px">
        <el-form-item label="粘贴弹窗回调地址">
          <el-input v-model="pastedCallbackUrl" type="textarea" :rows="2" placeholder="将弹窗地址栏中的完整 URL 粘贴到此处" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="replaceAndNavigate">一键替换域名并完成授权</el-button>
          <span class="state-text">将 http://localhost:8080 自动替换为 {{ DONEHUB_HOST }}</span>
        </el-form-item>
      </el-form>
    </div>

    <!-- Step 3: 确认并提交 -->
    <div v-show="activeStep === 3" class="step-card">
      <el-form label-width="140px">
        <el-form-item label="认证凭证 (JSON)">
          <el-input v-model="credentials" type="textarea" :rows="6" />
        </el-form-item>
        <el-form-item label="默认模型（逗号分隔）">
          <el-input v-model="models" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="submitting" @click="commit">
            <template #default>{{ submitting ? '提交中...' : '提交创建并测试' }}</template>
          </el-button>
          <el-button @click="activeStep = 1">返回</el-button>
        </el-form-item>
      </el-form>
      <el-alert class="mt-1" type="info" show-icon title="说明">
        将以禁用状态创建渠道并进行连通性测试，通过后自动启用；失败将回滚删除。
      </el-alert>
    </div>

    <!-- Step 4: 完成 -->
    <div v-show="activeStep === 4" class="step-card">
      <el-result icon="success" title="渠道创建成功" sub-title="已为你发放 $100 额度并赠送 5 次免费抽奖，感谢参与！">
        <template #extra>
          <div v-if="result">
            <div class="result-line">渠道名称：{{ result.name }}</div>
            <div class="result-line">渠道 ID：{{ result.channel_id }}</div>
          </div>
          <div class="actions">
            <el-button type="primary" @click="resetFlow">继续投喂一个</el-button>
            <el-button @click="viewRecords">查看投喂记录</el-button>
          </div>
        </template>
      </el-result>
    </div>
  </div>
</template>

<script setup>
import { ref, onBeforeUnmount, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import { donateStartOAuth, donateOAuthStatus, donateCommit, getGeminiCliConfig } from '@/api/donate'

const DEFAULT_MODELS = ref('gemini-2.0-flash,gemini-1.5-pro,gemini-1.5-flash')
const DONEHUB_HOST = import.meta.env.VITE_DONEHUB_HOST || 'https://api.5202030.xyz'

const activeStep = ref(0)
const projectId = ref('')
const authLoading = ref(false)
const authUrl = ref('')
const stateKey = ref('')
const credentials = ref('')
const models = ref('')
const submitting = ref(false)
const result = ref(null)
const pastedCallbackUrl = ref('')

let popup = null
let polling = null
let handled = false
let messageHandler = null

// 加载默认配置
onMounted(async () => {
  try {
    const res = await getGeminiCliConfig()
    if (res?.success && res?.data?.default_models) {
      DEFAULT_MODELS.value = res.data.default_models
      models.value = res.data.default_models
    } else {
      models.value = DEFAULT_MODELS.value
    }
  } catch (e) {
    console.error('加载默认模型配置失败:', e)
    models.value = DEFAULT_MODELS.value
  }
})

onBeforeUnmount(() => {
  if (polling) clearInterval(polling)
  if (messageHandler) window.removeEventListener('message', messageHandler)
  try { if (popup) popup.close() } catch (e) {}
})

const openGuide = () => {
  window.open('https://linux.do/t/topic/1117814?u=basirbao', '_blank')
}

const startOAuth = async () => {
  if (!projectId.value.trim()) {
    ElMessage.warning('请先填写 Project ID')
    return
  }
  try {
    authLoading.value = true
    handled = false
    const res = await donateStartOAuth(projectId.value.trim())
    if (res.success !== true) {
      ElMessage.error(res.message || '授权初始化失败')
      authLoading.value = false
      return
    }
    authUrl.value = res.auth_url
    stateKey.value = res.state

    // 打开弹窗
    const width = 600, height = 700
    const left = window.screen.width / 2 - width / 2
    const top = window.screen.height / 2 - height / 2
    popup = window.open(authUrl.value, 'GeminiCli OAuth', `width=${width},height=${height},left=${left},top=${top},toolbar=no,menubar=no,location=no,status=no`)

    // 监听回调消息
    messageHandler = (event) => {
      if (!event?.data || event.data.type !== 'geminicli_oauth_result') return
      if (handled) return
      handled = true
      if (polling) { clearInterval(polling); polling = null }
      window.removeEventListener('message', messageHandler)
      try { if (popup) popup.close() } catch (e) {}

      if (event.data.success && event.data.credentials) {
        credentials.value = typeof event.data.credentials === 'string' ? event.data.credentials : JSON.stringify(event.data.credentials)
        authLoading.value = false
        activeStep.value = 3
        ElMessage.success('OAuth 授权成功，已自动回填认证信息')
      } else {
        authLoading.value = false
        ElMessage.error('OAuth 授权失败，请重试')
      }
    }
    window.addEventListener('message', messageHandler)

    // 轮询状态
    polling = setInterval(async () => {
      try {
        const r = await donateOAuthStatus(stateKey.value)
        if (r?.status === 'completed') {
          if (handled) return
          handled = true
          if (polling) { clearInterval(polling); polling = null }
          if (messageHandler) { window.removeEventListener('message', messageHandler); messageHandler = null }
          try { if (popup) popup.close() } catch (e) {}

          if (r.result && r.credentials) {
            credentials.value = r.credentials
            authLoading.value = false
            activeStep.value = 3
            ElMessage.success('OAuth 授权成功，已自动回填认证信息')
          } else {
            authLoading.value = false
            ElMessage.error(r.message || 'OAuth 授权失败')
          }
        }
      } catch (e) {}
    }, 2000)

    // 超时
    setTimeout(() => {
      if (handled) return
      if (polling) { clearInterval(polling); polling = null }
      if (messageHandler) { window.removeEventListener('message', messageHandler); messageHandler = null }
      authLoading.value = false
      ElMessage.error('OAuth 授权超时，请重试')
    }, 10 * 60 * 1000)

    activeStep.value = 2
  } catch (e) {
    authLoading.value = false
    ElMessage.error('授权失败')
  }
}

const openGcpDashboard = () => {
  window.open('https://console.cloud.google.com/home/dashboard', '_blank')
}

const replaceAndNavigate = () => {
  const raw = (pastedCallbackUrl.value || '').trim()
  if (!raw) { ElMessage.warning('请先粘贴回调地址'); return }
  try {
    const urlObj = new URL(raw)
    const hasCode = !!urlObj.searchParams.get('code')
    const hasState = !!urlObj.searchParams.get('state')
    if (!hasCode || !hasState) {
      ElMessage.error('URL 中缺少 code 或 state')
      return
    }
    let replaced = raw
    if (raw.startsWith('http://localhost:8080')) {
      replaced = raw.replace('http://localhost:8080', DONEHUB_HOST)
    }
    if (popup && !popup.closed) {
      try { popup.location.href = replaced } catch (e) { window.open(replaced, '_blank') }
    } else {
      popup = window.open(replaced, 'GeminiCli OAuth', 'toolbar=no,menubar=no,location=no,status=no')
    }
    ElMessage.success('已打开授权回调页面，等待自动回填...')
  } catch (e) {
    ElMessage.error('无效的 URL')
  }
}

const commit = async () => {
  if (!credentials.value.trim()) { ElMessage.warning('请先完成 OAuth 授权'); return }
  try {
    submitting.value = true
    const res = await donateCommit({
      project_id: projectId.value.trim(),
      credentials: credentials.value,
      models: models.value.trim() || DEFAULT_MODELS.value
    })
    if (res?.success) {
      result.value = res
      activeStep.value = 4
      ElMessage.success('渠道创建成功，奖励已发放')
    } else {
      ElMessage.error(res?.message || '提交失败')
    }
  } catch (e) {
    const detail = e?.response?.data?.detail
    if (detail?.message) {
      ElMessage.error(detail.message)
    } else {
      ElMessage.error('提交失败，请稍后再试')
    }
  } finally {
    submitting.value = false
  }
}

const resetFlow = () => {
  activeStep.value = 1
  credentials.value = ''
  models.value = DEFAULT_MODELS
  result.value = null
}

const viewRecords = () => {
  window.location.hash = '#donate-records'
}
</script>

<style scoped>
.donate-container { max-width: 900px; margin: 0 auto; }
.donate-info { text-align: center; margin-bottom: 1.5rem; }
.info-text {
  color: rgba(240, 240, 248, 0.75);
  font-size: 0.95rem;
  line-height: 1.6;
  margin: 0;
}
.donate-steps { margin: 1rem 0 1.25rem; }
.step-card {
  background: rgba(16, 18, 30, 0.92);
  border-radius: 12px;
  padding: 1.5rem;
  box-shadow: 0 2px 10px rgba(0,0,0,0.3);
  margin-bottom: 1rem;
  border: 1px solid rgba(212, 175, 55, 0.18);
}
.actions {
  margin-top: 1rem;
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
}
.mt-1 { margin-top: 1rem; }
.state-text { margin-left: 10px; color: rgba(240, 240, 248, 0.6); font-size: 0.85rem; }
.result-line {
  margin: 0.5rem 0;
  font-size: 1rem;
  color: rgba(240, 240, 248, 0.85);
}

:deep(.el-alert) {
  background-color: rgba(24, 26, 40, 0.85) !important;
  border: 1px solid rgba(212, 175, 55, 0.25) !important;
  border-radius: 8px !important;
}

:deep(.el-alert__title) {
  color: #ffeaa0 !important;
  font-weight: 600;
}

:deep(.el-alert__description) {
  color: rgba(240, 240, 248, 0.75) !important;
}

:deep(.el-alert__icon) {
  color: #ffeaa0 !important;
}

:deep(.el-alert a) {
  color: #d4af37;
  text-decoration: underline;
}

:deep(.el-alert a:hover) {
  color: #ffd700;
}
</style>
