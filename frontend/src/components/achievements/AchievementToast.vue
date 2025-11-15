<template>
  <Transition name="toast-fade">
    <div 
      v-if="visible"
      class="achievement-toast"
      :class="[`rarity-${achievement.rarity}`, `category-${achievement.category}`]"
      @click="onClickToast"
    >
      <!-- 背景装饰 -->
      <div class="toast-bg"></div>
      
      <!-- 金币雨（财神系列专属） -->
      <div v-if="achievement.category === 'fortune'" class="coin-rain-mini">
        <span v-for="i in 8" :key="i" class="mini-coin">💰</span>
      </div>
      
      <!-- 内容 -->
      <div class="toast-content">
        <!-- 左侧图标 -->
        <div class="toast-icon">{{ achievement.icon }}</div>
        
        <!-- 中间信息 -->
        <div class="toast-info">
          <div class="toast-title">
            <span class="trophy">🏆</span>
            <span class="text">成就解锁！</span>
          </div>
          <div class="toast-name">{{ achievement.name }}</div>
          <div class="toast-reward">
            <span v-if="achievement.reward_cash" class="reward-item">
              💰 {{ achievement.reward_cash }}$
            </span>
            <span class="reward-item">⭐ {{ achievement.points }}分</span>
          </div>
        </div>
        
        <!-- 右侧关闭按钮 -->
        <div class="toast-close" @click.stop="onClose">×</div>
      </div>
      
      <!-- 进度条（5秒自动消失） -->
      <div class="toast-progress"></div>
    </div>
  </Transition>
</template>

<script setup>
import { ref } from 'vue'

const props = defineProps({
  achievement: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['close', 'click'])

const visible = ref(true)

const onClose = () => {
  visible.value = false
  setTimeout(() => {
    emit('close')
  }, 300)
}

const onClickToast = () => {
  emit('click', props.achievement)
}
</script>

<style scoped lang="scss">
.achievement-toast {
  position: relative;
  min-width: 400px;
  max-width: 500px;
  padding: 20px;
  margin-bottom: 15px;
  background: rgba(255, 255, 255, 0.98);
  backdrop-filter: blur(20px);
  border-radius: 16px;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  cursor: pointer;
  transition: all 0.3s;
  overflow: hidden;
  
  &:hover {
    transform: translateY(-5px) scale(1.02);
    box-shadow: 0 12px 48px rgba(0, 0, 0, 0.3);
  }
  
  // 稀有度边框
  &.rarity-common {
    border: 2px solid #95a5a6;
  }
  
  &.rarity-rare {
    border: 2px solid #3498db;
  }
  
  &.rarity-epic {
    border: 2px solid #9b59b6;
  }
  
  &.rarity-legendary {
    border: 2px solid #f39c12;
    box-shadow: 0 8px 32px rgba(243, 156, 18, 0.4);
  }
  
  &.rarity-mythic {
    border: 2px solid #e74c3c;
    box-shadow: 0 8px 32px rgba(231, 76, 60, 0.5);
  }
  
  // 财神系列金色特效
  &.category-fortune {
    border: 2px solid #FFD700;
    background: linear-gradient(
      135deg,
      rgba(255, 215, 0, 0.15),
      rgba(255, 255, 255, 0.98)
    );
    box-shadow: 0 8px 32px rgba(255, 215, 0, 0.5);
  }
  
  // 衰神系列紫黑特效
  &.category-unlucky {
    border: 2px solid #9370DB;
    background: linear-gradient(
      135deg,
      rgba(147, 112, 219, 0.15),
      rgba(255, 255, 255, 0.98)
    );
  }
}

.toast-bg {
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(
    90deg,
    transparent,
    rgba(255, 255, 255, 0.3),
    transparent
  );
  animation: shimmer 2s infinite;
}

.coin-rain-mini {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 100%;
  pointer-events: none;
  overflow: hidden;
  
  .mini-coin {
    position: absolute;
    font-size: 16px;
    animation: mini-coin-fall 1.5s ease-out infinite;
    
    @for $i from 1 through 8 {
      &:nth-child(#{$i}) {
        left: #{$i * 12%};
        animation-delay: #{$i * 0.15s};
      }
    }
  }
}

.toast-content {
  position: relative;
  display: flex;
  align-items: center;
  gap: 15px;
}

.toast-icon {
  font-size: 48px;
  animation: icon-bounce 0.6s ease-out;
}

.toast-info {
  flex: 1;
}

.toast-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 5px;
  
  .trophy {
    font-size: 20px;
  }
  
  .text {
    font-size: 14px;
    color: #666;
    font-weight: 600;
  }
}

.toast-name {
  font-size: 20px;
  font-weight: bold;
  margin-bottom: 8px;
  background: linear-gradient(135deg, #667eea, #764ba2);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
}

.toast-reward {
  display: flex;
  gap: 10px;
  
  .reward-item {
    padding: 4px 8px;
    background: rgba(102, 126, 234, 0.1);
    border-radius: 6px;
    font-size: 13px;
    font-weight: 500;
  }
}

.toast-close {
  font-size: 28px;
  color: #999;
  cursor: pointer;
  transition: color 0.2s;
  
  &:hover {
    color: #333;
  }
}

.toast-progress {
  position: absolute;
  bottom: 0;
  left: 0;
  height: 3px;
  width: 100%;
  background: linear-gradient(90deg, #667eea, #764ba2);
  animation: progress-shrink 5s linear;
  border-radius: 0 0 16px 16px;
}

// 动画
.toast-fade-enter-active {
  animation: toast-slide-in 0.5s ease-out;
}

.toast-fade-leave-active {
  animation: toast-slide-out 0.3s ease-in;
}

@keyframes toast-slide-in {
  from {
    transform: translateY(-100%) scale(0.8);
    opacity: 0;
  }
  to {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
}

@keyframes toast-slide-out {
  from {
    transform: translateY(0) scale(1);
    opacity: 1;
  }
  to {
    transform: translateY(-50%) scale(0.8);
    opacity: 0;
  }
}

@keyframes shimmer {
  0% {
    left: -100%;
  }
  100% {
    left: 100%;
  }
}

@keyframes icon-bounce {
  0%, 100% {
    transform: translateY(0);
  }
  50% {
    transform: translateY(-10px);
  }
}

@keyframes mini-coin-fall {
  0% {
    transform: translateY(-20px) rotate(0deg);
    opacity: 0;
  }
  30% {
    opacity: 1;
  }
  100% {
    transform: translateY(120px) rotate(360deg);
    opacity: 0;
  }
}

@keyframes progress-shrink {
  from {
    width: 100%;
  }
  to {
    width: 0%;
  }
}

// 移动端适配
@media (max-width: 768px) {
  .achievement-toast {
    min-width: 320px;
    max-width: 90vw;
    padding: 15px;
    
    .toast-icon {
      font-size: 36px;
    }
    
    .toast-name {
      font-size: 16px;
    }
  }
}
</style>
