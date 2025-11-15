<template>
  <div class="donate-hub-container">
    <!-- 选择投喂方式 -->
    <div class="method-selector">
      <div class="method-grid">
        <div class="method-card" @click="selectMethod('geminicli')">
          <div class="card-glow"></div>
          <div class="method-content">
            <div class="method-icon">💝</div>
            <h3>GeminiCli 投喂</h3>
            <p class="method-desc">投喂 GeminiCli 配置文件，自动提取 Key 并测试</p>
            <el-tag type="success" size="small">推荐</el-tag>
          </div>
        </div>
        <div class="method-card" @click="selectMethod('keys')">
          <div class="card-glow"></div>
          <div class="method-content">
            <div class="method-icon">🔑</div>
            <h3>GPT-Load投喂Key</h3>
            <p class="method-desc">选择目标分组，直接投喂 API Key</p>
            <el-tag type="primary" size="small">精准投喂</el-tag>
          </div>
        </div>
      </div>
    </div>

    <!-- GeminiCli 投喂模态框 -->
    <el-dialog
      v-model="showGeminiModal"
      title="💝 GeminiCli 投喂"
      width="90%"
      :close-on-click-modal="false"
      class="method-dialog"
    >
      <DonateGeminiCli />
    </el-dialog>

    <!-- 投喂 Key 模态框 -->
    <el-dialog
      v-model="showKeysModal"
      title="🔑 GPT-Load投喂Key"
      width="90%"
      :close-on-click-modal="false"
      class="method-dialog"
    >
      <DonateKeys />
    </el-dialog>

    <!-- 投喂须知对话框 -->
    <el-dialog
      v-model="showNoticeDialog"
      title="📢 投喂须知"
      width="90%"
      :close-on-click-modal="false"
      class="notice-dialog"
      center
    >
      <div class="notice-content">
        <div class="notice-icon">⚠️</div>
        <div class="notice-text">
          <p>亲爱的用户，在开始投喂前，请仔细阅读以下内容：</p>
          <ul>
            <li>请勿滥用投喂渠道，恶意投喂只会导致频繁的 <strong>403</strong> 和 <strong>429</strong> 错误。</li>
            <li>如果您只是需要额度，只要站点还在运行且您确保是<strong>合理使用</strong>，我们都会发放奖励。</li>
            <li>投喂后请不要短时间内将对应的渠道禁用，否则会影响其他用户的正常使用。</li>
            <li>多次核实发现恶意行为后，本站将进行<strong>封号处理</strong>。</li>
          </ul>
          <p class="notice-footer">我们相信大部分用户都是善意的，此提醒仅为规范使用，感谢您的理解与配合！🙏</p>
        </div>
      </div>
      <template #footer>
        <el-button type="primary" @click="confirmNotice" size="large">
          ✅ 我已知悉，继续投喂
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import DonateGeminiCli from './DonateGeminiCli.vue'
import DonateKeys from './DonateKeys.vue'

const showGeminiModal = ref(false)
const showKeysModal = ref(false)
const showNoticeDialog = ref(false)
const pendingMethod = ref(null)

const selectMethod = (method) => {
  // 显示投喂须知
  pendingMethod.value = method
  showNoticeDialog.value = true
}

const confirmNotice = () => {
  showNoticeDialog.value = false
  if (pendingMethod.value === 'geminicli') {
    showGeminiModal.value = true
  } else if (pendingMethod.value === 'keys') {
    showKeysModal.value = true
  }
  pendingMethod.value = null
}
</script>

<style scoped>
.donate-hub-container {
  width: 100%;
  max-width: none;
  margin: 0;
  padding: 24px 0;
  color: rgba(240, 240, 248, 0.85);
}

.method-selector {
  margin-top: 20px;
}

  .method-card {
    position: relative;
    cursor: pointer;
    transition: all 0.3s ease;
    margin-bottom: 20px;
    height: 100%;
    background: rgba(15, 18, 30, 0.92);
    border-radius: 20px;
    padding: 2.2rem 1.6rem;
    border: 1px solid rgba(212, 175, 55, 0.18);
    box-shadow: 0 24px 48px rgba(0, 0, 0, 0.45), inset 0 0 0 1px rgba(255, 236, 179, 0.05);
    overflow: hidden;
  }
  
  .method-card::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(135deg, rgba(255, 215, 0, 0.15), rgba(122, 93, 36, 0.12));
    opacity: 0;
    transition: opacity 0.3s ease;
    pointer-events: none;
  }
  
  .method-card:hover::before {
    opacity: 1;
  }
  
  .method-card:hover {
    transform: translateY(-8px);
    box-shadow: 0 20px 40px rgba(0, 0, 0, 0.4);
    border-color: rgba(255, 215, 0, 0.45);
  }

.card-glow {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 150%;
  height: 150%;
  background: radial-gradient(circle, rgba(255, 215, 0, 0.2) 0%, transparent 70%);
  opacity: 0;
  transition: opacity 0.5s ease;
  pointer-events: none;
}

.method-card:hover .card-glow {
  opacity: 1;
}

.method-content {
  text-align: center;
  position: relative;
  z-index: 1;
}

.method-icon {
  font-size: 4rem;
  margin-bottom: 1rem;
  display: inline-block;
  transition: transform 0.3s ease;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.15));
}

.method-card:hover .method-icon {
  transform: scale(1.15) rotate(5deg);
}

  .method-content h3 {
    margin: 0 0 0.8rem 0;
    font-size: 1.3rem;
    font-weight: 700;
    color: #f7f3dc;
    transition: all 0.3s ease;
  }
  
  .method-card:hover .method-content h3 {
  background: linear-gradient(135deg, #ffd700 0%, #ff8c00 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.method-desc {
  margin: 1rem 0;
  color: rgba(240, 240, 248, 0.78);
  font-size: 0.95rem;
  line-height: 1.6;
  min-height: 48px;
  font-weight: 500;
}

.method-content :deep(.el-tag) {
  margin-top: 0.5rem;
  font-weight: 600;
  border: none;
  padding: 0.35rem 0.8rem;
}

/* 模态框样式 */
:deep(.method-dialog) {
  border-radius: 16px;
  max-width: 900px;
}

:deep(.method-dialog .el-dialog__header) {
  background: linear-gradient(135deg, rgba(45, 26, 77, 0.05), rgba(26, 15, 46, 0.05));
  border-bottom: 2px solid rgba(255, 215, 0, 0.2);
  padding: 1.2rem 1.5rem;
}

:deep(.method-dialog .el-dialog__title) {
  font-size: 1.4rem;
  font-weight: 700;
  background: linear-gradient(135deg, #ffd700 0%, #ff8c00 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

:deep(.method-dialog .el-dialog__body) {
  padding: 1.5rem;
  max-height: 70vh;
  overflow-y: auto;
}

@media (max-width: 768px) {
  :deep(.method-dialog) {
    width: 95% !important;
  }

  :deep(.method-dialog .el-dialog__body) {
    padding: 1rem;
    max-height: 65vh;
  }
}

/* 响应式设计 */
@media (max-width: 768px) {
  .method-card {
    padding: 1.5rem 1rem;
  }

  .method-icon {
    font-size: 3rem;
  }

  .method-content h3 {
    font-size: 1.1rem;
  }

  .method-desc {
    font-size: 0.85rem;
    min-height: 40px;
  }
}

/* dialog 暗色适配 */
:deep(.method-dialog),
:deep(.notice-dialog) {
  border-radius: 22px;
  max-width: 780px;
  background: rgba(16, 18, 30, 0.95);
  border: 1px solid rgba(212, 175, 55, 0.25);
}

:deep(.method-dialog .el-dialog__header),
:deep(.notice-dialog .el-dialog__header) {
  background: rgba(16, 18, 30, 0.95);
  border-bottom: 1px solid rgba(212, 175, 55, 0.18);
  padding: 1.5rem 1.5rem 1rem;
  border-radius: 22px 22px 0 0;
}

:deep(.method-dialog .el-dialog__title),
:deep(.notice-dialog .el-dialog__title) {
  font-size: 1.5rem;
  font-weight: 700;
  color: #ffeaa0;
}

:deep(.method-dialog .el-dialog__body),
:deep(.notice-dialog .el-dialog__body) {
  padding: 2rem 1.5rem;
  background: rgba(16, 18, 30, 0.95);
}

:deep(.method-dialog .el-dialog__footer),
:deep(.notice-dialog .el-dialog__footer)  {
  padding: 1rem 1.5rem 1.5rem;
  text-align: center;
  border-top: 1px solid rgba(212, 175, 55, 0.18);
  background: rgba(16, 18, 30, 0.95);
  border-radius: 0 0 22px 22px;
}

.notice-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
}

.notice-icon {
  font-size: 4rem;
  animation: pulse 2s ease-in-out infinite;
}

@keyframes pulse {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

.notice-text {
  width: 100%;
  color: rgba(240, 240, 248, 0.75);
  line-height: 1.8;
}

.notice-text p {
  margin: 0 0 1rem 0;
  font-size: 1rem;
  color: rgba(240, 240, 248, 0.78);
}

.notice-text ul {
  margin: 1.5rem 0;
  padding-left: 1.5rem;
  list-style: none;
}

.notice-text li {
  position: relative;
  margin-bottom: 1rem;
  padding-left: 1.5rem;
  font-size: 0.95rem;
  color: rgba(240, 240, 248, 0.78);
}

.notice-text li::before {
  content: '▸';
  position: absolute;
  left: 0;
  color: #ffeaa0;
  font-weight: bold;
  font-size: 1.1rem;
}

.notice-text strong {
  color: #ffeaa0;
  font-weight: 700;
}

.notice-footer {
  margin-top: 1.5rem !important;
  padding: 1rem;
  background: rgba(24, 26, 40, 0.85);
  border-left: 4px solid rgba(212, 175, 55, 0.55);
  border-radius: 8px;
  color: #ffeaa0 !important;
  font-weight: 600;
  font-size: 0.95rem;
}

:deep(.notice-dialog .el-button),
:deep(.method-dialog .el-button) {
  padding: 0.9rem 2.2rem;
  font-size: 1rem;
  font-weight: 700;
  border-radius: 14px;
  background: linear-gradient(135deg, #d4af37 0%, #7a5d24 100%);
  border: none;
  color: #1f1505;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  transition: all 0.3s ease;
}

:deep(.notice-dialog .el-button:hover),
:deep(.method-dialog .el-button:hover) {
  transform: translateY(-2px);
  box-shadow: 0 8px 20px rgba(212, 175, 55, 0.25);
}

@media (max-width: 768px) {
  :deep(.notice-dialog) {
    width: 95% !important;
  }

  :deep(.notice-dialog .el-dialog__body) {
    padding: 1.5rem 1rem;
  }

  .notice-icon {
    font-size: 3rem;
  }

  .notice-text p {
    font-size: 0.9rem;
  }

  .notice-text li {
    font-size: 0.85rem;
  }

  .notice-footer {
    font-size: 0.85rem;
  }

  :deep(.notice-dialog .el-button) {
    padding: 0.7rem 1.5rem;
    font-size: 0.9rem;
  }
}

.method-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 24px;
  max-width: 1200px;
  margin: 0 auto;
}

@media (max-width: 768px) {
  .method-grid {
    grid-template-columns: 1fr;
  }
}
</style>
