<template>
  <div 
    class="achievement-card"
    :class="[
      `rarity-${achievement.rarity}`,
      { 'unlocked': isUnlocked, 'locked': !isUnlocked }
    ]"
    @click="onCardClick"
  >
    <!-- 图标 -->
    <div class="card-icon">
      {{ achievement.icon }}
      <div v-if="isUnlocked && !achievement.is_claimed" class="new-badge">NEW</div>
    </div>
    
    <!-- 内容 -->
    <div class="card-content">
      <!-- 标题 -->
      <div class="card-title">
        <span class="name">{{ achievement.name }}</span>
        <span class="rarity-badge" :class="`rarity-${achievement.rarity}`">
          {{ rarityText }}
        </span>
      </div>
      
      <!-- 描述 -->
      <div class="card-description">{{ achievement.description }}</div>
      
      <!-- 进度条（未解锁时显示） -->
      <div v-if="!isUnlocked && showProgress" class="card-progress">
        <div class="progress-bar">
          <div 
            class="progress-fill" 
            :style="{ width: `${progressPercentage}%` }"
          ></div>
        </div>
        <div class="progress-text">
          {{ achievement.progress_current || 0 }} / {{ achievement.progress_target || 0 }}
        </div>
      </div>
      
      <!-- 奖励信息 -->
      <div class="card-rewards">
        <span v-if="achievement.reward_cash" class="reward-item">
          💰 {{ achievement.reward_cash }}$
        </span>
        <span class="reward-item">
          ⭐ {{ achievement.points }}分
        </span>
        <span v-if="achievement.reward_title" class="reward-item reward-title">
          👑 {{ achievement.reward_title }}
        </span>
      </div>
      
      <!-- 状态/操作 -->
      <div class="card-actions">
        <span v-if="!isUnlocked" class="status-badge locked-badge">
          🔒 未解锁
        </span>
        <span v-else-if="achievement.is_claimed" class="status-badge claimed-badge">
          ✅ 已领取
        </span>
        <button 
          v-else 
          class="claim-button"
          type="button"
          :disabled="loading"
          @click.stop.prevent="onClaim"
        >
          <span v-if="loading" class="loading-indicator">
            <span class="loading-dot"></span>
            <span>领取中...</span>
          </span>
          <span v-else>领取奖励</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  achievement: {
    type: Object,
    required: true
  },
  showProgress: {
    type: Boolean,
    default: true
  },
  loading: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['claim'])

const isUnlocked = computed(() => {
  if (typeof props.achievement.is_unlocked === 'boolean') {
    return props.achievement.is_unlocked
  }
  if (props.achievement.unlocked_at) return true
  const current = Number(props.achievement.progress_current) || 0
  const target = Number(props.achievement.progress_target) || 0
  return target > 0 && current >= target
})

const progressPercentage = computed(() => {
  if (isUnlocked.value) return 100
  
  const current = props.achievement.progress_current || 0
  const target = props.achievement.progress_target || 1
  
  return Math.min((current / target) * 100, 100)
})

const rarityText = computed(() => {
  const rarityMap = {
    common: '普通',
    rare: '稀有',
    epic: '史诗',
    legendary: '传说',
    mythic: '神话'
  }
  return rarityMap[props.achievement.rarity] || props.achievement.rarity
})

const onCardClick = () => {
  if (isUnlocked.value && !props.achievement.is_claimed && !props.loading) {
    emit('claim', props.achievement)
  }
}

const onClaim = () => {
  emit('claim', props.achievement)
}
</script>

<style scoped lang="scss">
@use '@/views/LuckyCode/_styles-override' as *;

.achievement-card {
  display: flex;
  gap: 18px;
  padding: 18px;
  @include glass-card;
  border: 2px solid rgba(212, 175, 55, 0.18);
  transition: $transition;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: linear-gradient(135deg, rgba(255, 255, 255, 0.03), transparent);
    opacity: 0;
    transition: opacity 0.3s;
  }
  
  &:hover {
    transform: translateY(-4px);
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45), 0 0 0 1px rgba(212, 175, 55, 0.3);
    border-color: rgba(212, 175, 55, 0.35);
    
    &::before {
      opacity: 1;
    }
  }
  
  &.locked {
    opacity: 0.65;
    filter: grayscale(0.4);
    
    &:hover {
      transform: translateY(-2px);
    }
  }
  
  // 稀有度边框和光效
  &.rarity-common { 
    border-color: rgba(149, 165, 166, 0.3);
  }
  &.rarity-rare { 
    border-color: rgba(52, 152, 219, 0.4);
    &:hover {
      box-shadow: 0 12px 32px rgba(52, 152, 219, 0.25), 0 0 0 1px rgba(52, 152, 219, 0.4);
    }
  }
  &.rarity-epic { 
    border-color: rgba(155, 89, 182, 0.5);
    &:hover {
      box-shadow: 0 12px 32px rgba(155, 89, 182, 0.3), 0 0 0 1px rgba(155, 89, 182, 0.5);
    }
  }
  &.rarity-legendary { 
    border-color: rgba(243, 156, 18, 0.6);
    &:hover {
      box-shadow: 0 12px 32px rgba(243, 156, 18, 0.4), 0 0 0 1px rgba(243, 156, 18, 0.7);
    }
  }
  &.rarity-mythic { 
    border-color: rgba(231, 76, 60, 0.7);
    background: rgba(231, 76, 60, 0.05);
    &:hover {
      box-shadow: 0 12px 32px rgba(231, 76, 60, 0.5), 0 0 0 1px rgba(231, 76, 60, 0.8);
    }
  }
}

.card-icon {
  position: relative;
  font-size: 64px;
  min-width: 80px;
  text-align: center;
  filter: drop-shadow(0 4px 8px rgba(0, 0, 0, 0.3));
  transition: transform 0.3s ease;
  
  .achievement-card:hover & {
    transform: scale(1.08);
  }
  
  .new-badge {
    position: absolute;
    top: -5px;
    right: -5px;
    @include pill-badge(linear-gradient(135deg, #ff6b6b, #e74c3c), white);
    animation: pulse-badge 2s ease-in-out infinite;
  }
}

@keyframes pulse-badge {
  0%, 100% {
    transform: scale(1);
  }
  50% {
    transform: scale(1.1);
  }
}

.card-content {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 2px;
  
  .name {
    font-size: 18px;
    font-weight: 700;
    color: #f5edd8;
    letter-spacing: 0.5px;
  }
  
  .rarity-badge {
    @include pill-badge(rgba(255, 255, 255, 0.1));
    font-size: 11px;
    
    &.rarity-common { 
      background: linear-gradient(135deg, rgba(149, 165, 166, 0.3), rgba(127, 140, 141, 0.2));
      color: #bdc3c7;
    }
    &.rarity-rare { 
      background: linear-gradient(135deg, rgba(52, 152, 219, 0.3), rgba(41, 128, 185, 0.2));
      color: #74b9ff;
    }
    &.rarity-epic { 
      background: linear-gradient(135deg, rgba(155, 89, 182, 0.3), rgba(142, 68, 173, 0.2));
      color: #a29bfe;
    }
    &.rarity-legendary { 
      background: linear-gradient(135deg, rgba(243, 156, 18, 0.4), rgba(230, 126, 34, 0.3));
      color: #ffeaa0;
    }
    &.rarity-mythic { 
      background: linear-gradient(135deg, rgba(231, 76, 60, 0.4), rgba(192, 57, 43, 0.3));
      color: #ff7675;
    }
  }
}

.card-description {
  color: rgba(240, 240, 248, 0.75);
  font-size: 14px;
  line-height: 1.7;
  margin-bottom: 4px;
}

.card-progress {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 6px 0;
  
  .progress-bar {
    flex: 1;
    height: 10px;
    background: rgba(0, 0, 0, 0.35);
    border-radius: 6px;
    overflow: hidden;
    border: 1px solid rgba(212, 175, 55, 0.15);
    
    .progress-fill {
      height: 100%;
      background: linear-gradient(90deg, #d4af37, #7a5d24);
      transition: width 0.6s ease;
      box-shadow: 0 0 8px rgba(212, 175, 55, 0.5);
    }
  }
  
  .progress-text {
    font-size: 12px;
    color: rgba(240, 240, 248, 0.7);
    white-space: nowrap;
    font-weight: 600;
  }
}

.card-rewards {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin: 8px 0;
  
  .reward-item {
    @include pill-badge(rgba(212, 175, 55, 0.15), rgba(240, 240, 248, 0.9));
    font-size: 12px;
    border: 1px solid rgba(212, 175, 55, 0.2);
    
    &.reward-title {
      background: linear-gradient(135deg, rgba(243, 156, 18, 0.3), rgba(230, 126, 34, 0.2));
      color: #ffeaa0;
      border-color: rgba(243, 156, 18, 0.4);
    }
  }
}

.card-actions {
  display: flex;
  align-items: center;
  margin-top: 4px;
  
  .status-badge {
    @include pill-badge(rgba(0, 0, 0, 0.25), rgba(240, 240, 248, 0.7));
    font-size: 13px;
    border: 1px solid rgba(212, 175, 55, 0.15);
    
    &.locked-badge {
      background: rgba(0, 0, 0, 0.3);
      color: rgba(240, 240, 248, 0.5);
    }
    
    &.claimed-badge {
      background: linear-gradient(135deg, rgba(39, 174, 96, 0.3), rgba(34, 153, 84, 0.2));
      color: #55efc4;
      border-color: rgba(39, 174, 96, 0.4);
    }
  }
  
  .claim-button {
    @include pill-badge(linear-gradient(135deg, #d4af37, #7a5d24), #1f1505);
    padding: 8px 20px;
    font-size: 14px;
    border: none;
    cursor: pointer;
    transition: $transition;
    box-shadow: 0 4px 12px rgba(212, 175, 55, 0.3);
    gap: 6px;
    min-width: 120px;
    justify-content: center;
    
    &:hover {
      transform: translateY(-2px);
      box-shadow: 0 6px 18px rgba(212, 175, 55, 0.5);
      background: linear-gradient(135deg, #e5c158, #8b6b2a);
    }
    
    &:active {
      transform: translateY(0);
    }

    &:disabled {
      opacity: 0.7;
      cursor: not-allowed;
      box-shadow: none;
      transform: none;
    }

    .loading-indicator {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-weight: 600;
    }

    .loading-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: rgba(31, 21, 5, 0.6);
      border: 2px solid rgba(255, 255, 255, 0.7);
      animation: pulse 1s infinite ease-in-out;
    }
  }
}

@keyframes pulse {
  0% { transform: scale(0.8); opacity: 0.5; }
  50% { transform: scale(1); opacity: 1; }
  100% { transform: scale(0.8); opacity: 0.5; }
}

// 移动端适配
@media (max-width: 768px) {
  .achievement-card {
    flex-direction: column;
    text-align: center;
    padding: 16px;
    gap: 14px;
    
    .card-icon {
      font-size: 56px;
      min-width: auto;
    }
    
    .card-title {
      flex-direction: column;
      gap: 6px;
      align-items: center;
      
      .name {
        font-size: 16px;
      }
    }
    
    .card-description {
      font-size: 13px;
    }
    
    .card-rewards,
    .card-actions {
      justify-content: center;
    }
  }
}
</style>
