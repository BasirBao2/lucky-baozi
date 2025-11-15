<template>
  <div class="home-container">
    <div class="hero-section">
      <!-- 标题区 -->
      <div class="title-section">
        <h1 class="title">
          <span class="title-text">包子公益</span>
        </h1>
        <p class="subtitle">幸运大转盘 - 每日修炼抽奖赢取额度</p>
      </div>

      <!-- 特性卡片 -->
      <div class="features">
        <div class="feature-card">
          <div class="card-glow"></div>
          <div class="feature-icon">⛽</div>
          <h3>加油站签到</h3>
          <p>每日修炼随机获得 50-100 $ 奖励</p>
        </div>

        <div class="feature-card">
          <div class="card-glow"></div>
          <div class="feature-icon">🎡</div>
          <h3>娱乐站抽奖</h3>
          <p>免费抽奖，惊喜大奖等你来</p>
        </div>

        <div class="feature-card">
          <div class="card-glow"></div>
          <div class="feature-icon">🏆</div>
          <h3>实时排行榜</h3>
          <p>查看当日净收益/净亏损 Top 20</p>
        </div>
      </div>

      <!-- 登录选项 -->
      <div class="action-section">
        <!-- 密码登录表单 -->
        <div v-if="passwordLoginEnabled && showPasswordLogin" class="password-login-form">
          <h3 class="form-title">密码登录</h3>
          <div class="form-group">
            <input
              v-model="loginForm.username"
              type="text"
              placeholder="用户名"
              class="form-input"
              @keyup.enter="handlePasswordLogin"
            />
          </div>
          <div class="form-group">
            <input
              v-model="loginForm.password"
              type="password"
              placeholder="密码"
              class="form-input"
              @keyup.enter="handlePasswordLogin"
            />
          </div>
          <button
            class="login-button primary"
            :disabled="passwordLoading"
            @click="handlePasswordLogin"
          >
            <span class="button-bg"></span>
            <span class="button-content">
              <span class="button-text">{{ passwordLoading ? '登录中...' : '登录' }}</span>
            </span>
          </button>
          <button
            v-if="hasOAuthOption"
            class="switch-button"
            @click="showPasswordLogin = false"
          >
            使用 OAuth 登录
          </button>
        </div>

        <!-- OAuth 登录按钮 -->
        <template v-else-if="hasOAuthOption">
          <div class="oauth-buttons">
            <button
              v-if="showGithubLogin"
              class="login-button github"
              :disabled="oauthLoading.github"
              @click="handleOAuthLogin('github')"
            >
              <span class="button-bg"></span>
              <span class="button-content">
                <span class="button-icon" v-if="!oauthLoading.github">
                  <!-- GitHub 图标 -->
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <path
                      d="M12 2C6.48 2 2 6.48 2 12c0 4.42 2.87 8.17 6.84 9.5.5.09.66-.22.66-.48
                      0-.24-.01-.87-.01-1.71-2.49.54-3.02-1.06-3.02-1.06-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61
                      1 .07 1.53 1.03 1.53 1.03.9 1.52 2.36 1.08 2.94.83.09-.65.35-1.08.63-1.33-1.99-.23-4.09-1-4.09-4.44
                      0-.98.35-1.79.92-2.42-.09-.23-.4-1.17.09-2.44 0 0 .75-.24 2.46.93A8.46 8.46 0 0 1 12 6.8c.76 0 1.53.1 2.24.3
                      1.7-1.17 2.45-.93 2.45-.93.49 1.27.18 2.21.09 2.44.57.63.92 1.44.92 2.42
                      0 3.45-2.11 4.21-4.12 4.44.36.31.68.92.68 1.86 0 1.34-.01 2.42-.01 2.75
                      0 .26.17.57.67.47A10.01 10.01 0 0 0 22 12c0-5.52-4.48-10-10-10z"
                    />
                  </svg>
                </span>
                <span class="button-text">{{ oauthLoading.github ? '正在跳转...' : '使用 GitHub 登录' }}</span>
              </span>
              <span class="button-shine"></span>
            </button>

            <button
              v-if="showLinuxDoLogin"
              class="login-button linuxdo"
              :disabled="oauthLoading.linuxdo"
              @click="handleOAuthLogin('linuxdo')"
            >
              <span class="button-bg"></span>
              <span class="button-content">
                <span class="button-icon" v-if="!oauthLoading.linuxdo">
                  <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10
                    10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
                  </svg>
                </span>
                <span class="button-text">{{ oauthLoading.linuxdo ? '正在跳转...' : '使用 LinuxDo 登录' }}</span>
              </span>
              <span class="button-shine"></span>
            </button>
          </div>
          <p class="login-hint">首次登录将自动创建账号</p>
          <button
            v-if="passwordLoginEnabled"
            class="switch-button"
            @click="showPasswordLogin = true"
          >
            使用密码登录
          </button>
        </template>

        <!-- 无可用登录方式提示 -->
        <div v-else class="no-login-method">
          <p>当前未启用任何登录方式，请联系管理员。</p>
        </div>
      </div>
    </div>

    <!-- 装饰元素 -->
    <div class="decoration-stars">
      <div class="star" v-for="i in 20" :key="i" :style="getStarStyle(i)"></div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { Link } from '@element-plus/icons-vue'
import { getLoginUrl, loginWithPassword } from '@/api/auth'
import { getAuthConfig } from '@/api/admin'
import { useUserStore } from '@/stores/user'

const router = useRouter()
const userStore = useUserStore()

const oauthLoading = ref({
  github: false,
  linuxdo: false
})
const passwordLoading = ref(false)
const showPasswordLogin = ref(false)
const authConfig = ref({
  password_login_enabled: true,
  password_register_enabled: true,
  github_oauth_enabled: false,
  linuxdo_oauth_enabled: true
})
const authConfigLoading = ref(true)

const loginForm = ref({
  username: '',
  password: ''
})

const passwordLoginEnabled = computed(() => !!authConfig.value.password_login_enabled)
const showLinuxDoLogin = computed(() => !!authConfig.value.linuxdo_oauth_enabled)
const showGithubLogin = computed(() => !!authConfig.value.github_oauth_enabled)
const hasOAuthOption = computed(() => showLinuxDoLogin.value || showGithubLogin.value)

// 加载登录方式配置
onMounted(async () => {
  try {
    const response = await getAuthConfig()
    if (response?.data) {
      authConfig.value = { ...authConfig.value, ...response.data }
    }
  } catch (error) {
    // 失败时使用默认配置
  } finally {
    authConfigLoading.value = false
    // 如果没有任何 OAuth 方式但允许密码登录，则默认展示密码登录
    if (!hasOAuthOption.value && passwordLoginEnabled.value) {
      showPasswordLogin.value = true
    }
    // 如果密码登录被关闭但有 OAuth，强制展示 OAuth 区域
    if (!passwordLoginEnabled.value && hasOAuthOption.value) {
      showPasswordLogin.value = false
    }
  }
})

// OAuth 登录（支持多 provider）
const handleOAuthLogin = async (provider) => {
  if (!provider) return
  if (oauthLoading.value[provider]) return
  oauthLoading.value[provider] = true
  try {
    const response = await getLoginUrl(provider)

    if (response.auth_url) {
      window.location.href = response.auth_url
    } else {
      ElMessage.error('获取登录地址失败')
      oauthLoading.value[provider] = false
    }
  } catch (error) {
    ElMessage.error('登录请求失败：' + (error.message || '未知错误'))
    oauthLoading.value[provider] = false
  }
}

// 密码登录
const handlePasswordLogin = async () => {
  if (!loginForm.value.username || !loginForm.value.password) {
    ElMessage.warning('请输入用户名和密码')
    return
  }

  passwordLoading.value = true
  try {
    const response = await loginWithPassword(loginForm.value)

    if (response.success && response.data) {
      // 设置认证信息
      userStore.setAuth(response.data)

      ElMessage.success('登录成功！')

      // 跳转到首页
      router.push('/home')
    } else {
      ElMessage.error(response.message || '登录失败')
    }
  } catch (error) {
    console.error('登录失败:', error)
    ElMessage.error(error.response?.data?.message || error.message || '登录失败')
  } finally {
    passwordLoading.value = false
  }
}

// 生成随机星星样式
const getStarStyle = (index) => {
  const size = Math.random() * 3 + 1
  return {
    width: size + 'px',
    height: size + 'px',
    left: Math.random() * 100 + '%',
    top: Math.random() * 100 + '%',
    animationDelay: Math.random() * 3 + 's',
    animationDuration: (Math.random() * 2 + 2) + 's'
  }
}
</script>

<style scoped lang="scss">
.home-container {
  min-height: 100vh;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 40px 20px 20px;
  background: linear-gradient(135deg, #0f1729 0%, #1a2332 50%, #0d1520 100%);
  position: relative;
  overflow: hidden;

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background:
      radial-gradient(circle at 20% 30%, rgba(212, 175, 55, 0.05) 0%, transparent 50%),
      radial-gradient(circle at 80% 70%, rgba(122, 93, 36, 0.05) 0%, transparent 50%);
    pointer-events: none;
  }
}

.hero-section {
  text-align: center;
  max-width: 1200px;
  width: 100%;
  position: relative;
  z-index: 1;
  animation: fadeInUp 0.8s ease-out;
}

/* 标题区 */
.title-section {
  margin-bottom: 3rem;

  .title {
    font-size: 4rem;
    font-weight: 700;
    margin-bottom: 1.5rem;
    position: relative;
    display: inline-block;
    padding: 0.5rem 2rem;
    perspective: 1000px;

    .title-text {
      position: relative;
      display: inline-block;
      letter-spacing: 0.15em;
      color: #d4af37;
      font-weight: 800;
      text-shadow:
        2px 2px 4px rgba(0, 0, 0, 0.6),
        -1px -1px 2px rgba(212, 175, 55, 0.3);
      padding-bottom: 1rem;

      /* 底部流光线 */
      &::after {
        content: '';
        position: absolute;
        bottom: 0;
        left: 0;
        width: 100%;
        height: 3px;
        background: linear-gradient(
          90deg,
          transparent 0%,
          transparent 30%,
          rgba(255, 255, 255, 0.8) 50%,
          rgba(212, 175, 55, 0.6) 60%,
          transparent 70%,
          transparent 100%
        );
        background-size: 200% 100%;
        animation: shine-line 2s linear infinite;
        box-shadow: 0 0 10px rgba(255, 255, 255, 0.5);
      }
    }
  }

  .subtitle {
    font-size: 1.3rem;
    color: rgba(255, 255, 255, 0.85);
    margin: 0;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  }
}

/* 特性卡片 */
.features {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 2rem;
  margin-bottom: 3rem;

  @media (max-width: 968px) {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }
}

.feature-card {
  position: relative;
  padding: 2.5rem 1.5rem;
  background: linear-gradient(135deg,
    rgba(30, 40, 60, 0.6),
    rgba(20, 30, 50, 0.7)
  );
  border: 1px solid rgba(212, 175, 55, 0.2);
  border-radius: 16px;
  backdrop-filter: blur(10px);
  transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;
  cursor: default;

  .card-glow {
    position: absolute;
    top: -50%;
    left: -50%;
    width: 200%;
    height: 200%;
    background: radial-gradient(
      circle,
      rgba(212, 175, 55, 0.15) 0%,
      transparent 70%
    );
    opacity: 0;
    transition: opacity 0.4s ease;
  }

  &:hover {
    transform: translateY(-8px);
    border-color: rgba(212, 175, 55, 0.5);
    box-shadow:
      0 8px 24px rgba(0, 0, 0, 0.3),
      0 0 40px rgba(212, 175, 55, 0.2);

    .card-glow {
      opacity: 1;
    }

    .feature-icon {
      transform: scale(1.1) rotate(5deg);
    }
  }

  .feature-icon {
    font-size: 3.5rem;
    margin-bottom: 1.2rem;
    transition: transform 0.4s ease;
    filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3));
  }

  h3 {
    font-size: 1.4rem;
    font-weight: 600;
    color: #ffd700;
    margin-bottom: 0.8rem;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
  }

  p {
    font-size: 0.95rem;
    color: rgba(255, 255, 255, 0.75);
    line-height: 1.6;
    margin: 0;
  }
}

/* 登录按钮区 */
.action-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1.5rem;
  width: 100%;
  max-width: 400px;
  margin: 0 auto;

  /* 密码登录表单 */
  .password-login-form {
    width: 100%;
    padding: 2rem;
    background: linear-gradient(135deg,
      rgba(30, 40, 60, 0.7),
      rgba(20, 30, 50, 0.8)
    );
    border: 1px solid rgba(212, 175, 55, 0.3);
    border-radius: 16px;
    backdrop-filter: blur(10px);
    box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);

    .form-title {
      font-size: 1.5rem;
      color: #d4af37;
      text-align: center;
      margin-bottom: 1.5rem;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);
    }

    .form-group {
      margin-bottom: 1rem;

      .form-input {
        width: 100%;
        padding: 12px 16px;
        font-size: 1rem;
        color: #fff;
        background: rgba(20, 30, 50, 0.6);
        border: 1px solid rgba(212, 175, 55, 0.3);
        border-radius: 8px;
        outline: none;
        transition: all 0.3s ease;

        &::placeholder {
          color: rgba(255, 255, 255, 0.4);
        }

        &:focus {
          border-color: rgba(212, 175, 55, 0.6);
          background: rgba(20, 30, 50, 0.8);
          box-shadow: 0 0 12px rgba(212, 175, 55, 0.2);
        }
      }
    }

    .login-button {
      width: 100%;
      margin-bottom: 1rem;

      &.primary {
        padding: 14px 24px;
        font-size: 1.1rem;
      }
    }
  }

  .switch-button {
    padding: 8px 16px;
    font-size: 0.9rem;
    color: rgba(255, 255, 255, 0.7);
    background: transparent;
    border: 1px solid rgba(212, 175, 55, 0.2);
    border-radius: 8px;
    cursor: pointer;
    transition: all 0.3s ease;

    &:hover {
      color: #d4af37;
      border-color: rgba(212, 175, 55, 0.5);
      background: rgba(212, 175, 55, 0.1);
    }
  }

  .login-button {
    position: relative;
    padding: 18px 60px;
    font-size: 1.2rem;
    font-weight: 600;
    border: none;
    border-radius: 50px;
    background: transparent;
    cursor: pointer;
    overflow: hidden;
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);

    &:disabled {
      cursor: not-allowed;
      opacity: 0.7;
    }

    /* 背景层 */
    .button-bg {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background: linear-gradient(135deg,
        rgba(212, 175, 55, 0.2) 0%,
        rgba(212, 175, 55, 0.15) 50%,
        rgba(212, 175, 55, 0.1) 100%
      );
      border: 2px solid rgba(212, 175, 55, 0.5);
      border-radius: 50px;
      transition: all 0.4s ease;
    }

    /* 内容层 */
    .button-content {
      position: relative;
      display: flex;
      align-items: center;
      gap: 0.8rem;
      z-index: 2;
      color: #d4af37;
      text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);

      .button-icon {
        display: flex;
        align-items: center;
        transition: transform 0.3s ease;
      }

      .button-text {
        white-space: nowrap;
      }
    }

    /* 流光层 */
    .button-shine {
      position: absolute;
      top: 0;
      left: -100%;
      width: 100%;
      height: 100%;
      background: linear-gradient(
        90deg,
        transparent 0%,
        rgba(255, 255, 255, 0.3) 50%,
        transparent 100%
      );
      transition: left 0.6s ease;
      z-index: 1;
    }

    /* 悬停效果 */
    &:not(:disabled):hover {
      transform: translateY(-3px) scale(1.02);

      .button-bg {
        background: linear-gradient(135deg,
          rgba(212, 175, 55, 0.3) 0%,
          rgba(212, 175, 55, 0.25) 50%,
          rgba(212, 175, 55, 0.2) 100%
        );
        border-color: rgba(212, 175, 55, 0.8);
        box-shadow:
          0 0 30px rgba(212, 175, 55, 0.4),
          0 8px 24px rgba(0, 0, 0, 0.3);
      }

      .button-icon {
        transform: rotate(360deg);
      }

      .button-shine {
        left: 100%;
      }
    }

    /* 点击效果 */
    &:not(:disabled):active {
      transform: translateY(-1px) scale(1);
    }
  }

  .login-hint {
    font-size: 0.95rem;
    color: rgba(255, 255, 255, 0.65);
    margin: 0;
    text-shadow: 0 2px 4px rgba(0, 0, 0, 0.4);
    letter-spacing: 0.05em;
  }

  .oauth-buttons {
    display: flex;
    flex-direction: column;
    gap: 14px;
    align-items: center;
  }

  .no-login-method {
    margin-top: 12px;
    font-size: 0.95rem;
    color: rgba(255, 255, 255, 0.65);
  }
}

/* 装饰星星 */
.decoration-stars {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  overflow: hidden;

  .star {
    position: absolute;
    background: rgba(255, 255, 255, 0.8);
    border-radius: 50%;
    box-shadow: 0 0 4px rgba(255, 255, 255, 0.6);
    animation: twinkle 3s ease-in-out infinite;
  }
}

/* 动画 */
@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes rotate3d {
  0%, 100% {
    transform: rotateY(0deg);
  }
  25% {
    transform: rotateY(-45deg);
  }
  75% {
    transform: rotateY(45deg);
  }
}

@keyframes shine-line {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

@keyframes glow-pulse {
  0%, 100% {
    opacity: 0.5;
    filter: blur(8px);
  }
  50% {
    opacity: 0.8;
    filter: blur(12px);
  }
}

@keyframes twinkle {
  0%, 100% {
    opacity: 0.3;
  }
  50% {
    opacity: 1;
  }
}

/* 响应式 */
@media (max-width: 768px) {
  .title-section {
    .logo-icon {
      font-size: 4rem;
    }

    .title {
      font-size: 2.5rem;
    }

    .subtitle {
      font-size: 1.1rem;
    }
  }

  .feature-card {
    padding: 2rem 1.2rem;

    .feature-icon {
      font-size: 3rem;
    }

    h3 {
      font-size: 1.2rem;
    }
  }

  .action-section .login-button {
    padding: 14px 36px;
    font-size: 1.1rem;
  }
}
</style>
