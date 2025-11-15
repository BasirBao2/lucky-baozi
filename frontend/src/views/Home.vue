<template>
  <div class="home-container">
    <div class="hero-section">
      <h1 class="title">🎰 包子公益</h1>
      <p class="subtitle">幸运大转盘 - 每日修炼抽奖赢取额度</p>

      <div class="features">
        <el-card class="feature-card">
          <div class="feature-icon">⛽</div>
          <h3>加油站签到</h3>
          <p>每日修炼随机获得 50-100 $ 奖励</p>
        </el-card>

        <el-card class="feature-card">
          <div class="feature-icon">🎡</div>
          <h3>娱乐站抽奖</h3>
          <p>消耗 20 $ 抽取 10-100 $ 额度</p>
        </el-card>

        <el-card class="feature-card">
          <div class="feature-icon">🏆</div>
          <h3>实时排行榜</h3>
          <p>查看当日净收益/净亏损 Top 20</p>
        </el-card>
      </div>

      <div class="action-buttons">
        <el-button
          v-if="!userStore.isAuthenticated"
          type="primary"
          size="large"
          :loading="loading"
          @click="handleLogin"
        >
          <el-icon v-if="!loading"><Link /></el-icon>
          <span>{{ loading ? '正在跳转...' : '使用 LinuxDo 登录' }}</span>
        </el-button>

        <el-button
          v-else
          type="success"
          size="large"
          @click="goToDashboard"
        >
          <el-icon><Aim /></el-icon>
          <span>进入控制台</span>
        </el-button>
      </div>

      <div v-if="!userStore.isAuthenticated" class="login-footer">
        <p>首次登录将自动创建账号</p>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useUserStore } from '@/stores/user'
import { Link, Aim } from '@element-plus/icons-vue'
import { getLoginUrl } from '@/api/auth'

const router = useRouter()
const userStore = useUserStore()
const loading = ref(false)

const handleLogin = async () => {
  loading.value = true
  try {
    const response = await getLoginUrl()

    if (response.auth_url) {
      window.location.href = response.auth_url
    } else {
      ElMessage.error('获取登录地址失败')
      loading.value = false
    }
  } catch (error) {
    ElMessage.error('登录请求失败：' + (error.message || '未知错误'))
    loading.value = false
  }
}

const goToDashboard = () => {
  router.push('/dashboard')
}
</script>

<style scoped>
.home-container {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  position: relative;
  image-rendering: -webkit-optimize-contrast;
  image-rendering: crisp-edges;
}

/* 背景层（固定在视口） */
.home-container::before {
  content: '';
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: url('@/assets/wallpaper-02-dark.jpg') center center / cover no-repeat;
  background-size: cover;
  pointer-events: none;
  z-index: -1;
}

.hero-section {
  text-align: center;
  max-width: 1200px;
  width: 100%;
}

.title {
  font-size: 4rem;
  color: white;
  margin-bottom: 1rem;
  text-shadow: 2px 2px 4px rgba(0, 0, 0, 0.3);
}

.subtitle {
  font-size: 1.5rem;
  color: rgba(255, 255, 255, 0.9);
  margin-bottom: 3rem;
}

.features {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 2rem;
  margin-bottom: 3rem;
}

.feature-card {
  background: rgba(30, 40, 60, 0.85);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 12px;
  transition: transform 0.3s ease;
  backdrop-filter: blur(10px);
}

.feature-card:hover {
  transform: translateY(-5px);
  background: rgba(40, 50, 70, 0.9);
  border-color: rgba(255, 255, 255, 0.2);
}

.feature-icon {
  font-size: 3rem;
  margin-bottom: 1rem;
}

.feature-card h3 {
  font-size: 1.5rem;
  margin-bottom: 0.5rem;
  color: #ffffff;
}

.feature-card p {
  color: rgba(255, 255, 255, 0.7);
  line-height: 1.6;
}

.action-buttons {
  display: flex;
  justify-content: center;
  gap: 1rem;
}

.el-button {
  padding: 15px 40px;
  font-size: 1.1rem;
}

.login-footer {
  text-align: center;
  margin-top: 1.5rem;
  color: rgba(255, 255, 255, 0.8);
  font-size: 0.9rem;
}

.fallback-login-link {
  display: inline-block;
  margin-left: 12px;
  color: #8ab4ff;
}
</style>
