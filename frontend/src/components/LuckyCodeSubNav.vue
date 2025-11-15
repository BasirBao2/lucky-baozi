<template>
  <div class="lucky-code-subnav">
    <div class="subnav-container">
      <router-link
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        class="subnav-item"
        :title="item.label"
      >
        <span class="nav-icon">{{ item.icon }}</span>
        <span class="nav-label">{{ item.label }}</span>
      </router-link>
    </div>
  </div>
</template>

<script setup>
const navItems = [
  { path: '/lucky-code/bet', label: '问道', icon: '🎴' },
  { path: '/lucky-code/results', label: '兑换阁', icon: '✨' },
  { path: '/lucky-code/shop', label: '仙坊', icon: '🏮' },
  { path: '/lucky-code/leaderboard', label: '问道榜', icon: '📜' },
  { path: '/lucky-code/my', label: '乾坤袋', icon: '🎒' }
]
</script>

<style scoped lang="scss">
.lucky-code-subnav {
  max-width: 1600px;
  margin: 0 auto 24px;
  padding: 0 20px;

  @media (max-width: 768px) {
    padding: 0 12px;
    margin-bottom: 16px;
  }
}

.subnav-container {
  display: flex;
  gap: 8px;
  justify-content: flex-start;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
  background: linear-gradient(135deg, rgba(42, 44, 64, 0.9), rgba(28, 30, 42, 0.9));
  backdrop-filter: blur(20px);
  border-radius: 16px;
  border: 1px solid rgba(212, 175, 55, 0.25);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  padding: 10px 12px;

  @media (max-width: 768px) {
    gap: 6px;
    padding: 8px 10px;
  }

  /* 超小屏时稍微再收紧 */
  @media (max-width: 480px) {
    gap: 4px;
    padding: 6px 8px;
  }

  &::-webkit-scrollbar {
    height: 4px;
  }

  &::-webkit-scrollbar-track {
    background: rgba(0, 0, 0, 0.2);
    border-radius: 2px;
  }

  &::-webkit-scrollbar-thumb {
    background: rgba(212, 175, 55, 0.4);
    border-radius: 2px;

    &:hover {
      background: rgba(212, 175, 55, 0.6);
    }
  }
}

.subnav-item {
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 18px;
  border-radius: 12px;
  color: rgba(240, 240, 248, 0.7);
  font-size: 14px;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  white-space: nowrap;
  flex-shrink: 0;
  position: relative;
  background: transparent;

  @media (max-width: 768px) {
    padding: 8px 14px;
    font-size: 13px;
    gap: 6px;
  }

  @media (max-width: 480px) {
    padding: 8px 10px;
    font-size: 12px;
    gap: 4px;
  }

  .nav-icon {
    font-size: 20px;
    line-height: 1;
    transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);

    @media (max-width: 768px) {
      font-size: 18px;
    }

    @media (max-width: 480px) {
      font-size: 16px;
    }
  }

  .nav-label {
    line-height: 1;
    letter-spacing: 0.5px;
  }

  /* 极小屏仅显示图标，节省空间，文本通过 title 提示 */
  @media (max-width: 420px) {
    .nav-label {
      display: none;
    }
  }

  &::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 12px;
    background: linear-gradient(135deg, rgba(212, 175, 55, 0), rgba(212, 175, 55, 0));
    opacity: 0;
    transition: opacity 0.25s;
  }

  &:hover {
    background: rgba(212, 175, 55, 0.08);
    color: #ffeaa0;
    transform: translateY(-2px);

    .nav-icon {
      transform: scale(1.1);
    }

    &::before {
      opacity: 1;
      background: linear-gradient(135deg, rgba(212, 175, 55, 0.15), rgba(212, 175, 55, 0.05));
    }
  }

  &.router-link-active {
    background: linear-gradient(135deg, rgba(212, 175, 55, 0.25), rgba(122, 93, 36, 0.2));
    color: #ffd786;
    box-shadow: 0 2px 8px rgba(212, 175, 55, 0.3), inset 0 1px 0 rgba(255, 255, 255, 0.15);
    border: 1px solid rgba(212, 175, 55, 0.4);

    .nav-icon {
      transform: scale(1.05);
      filter: drop-shadow(0 2px 4px rgba(212, 175, 55, 0.4));
    }

    &::after {
      content: '';
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 3px;
      background: linear-gradient(90deg, rgba(212, 175, 55, 0.9), rgba(212, 175, 55, 0.6));
      border-radius: 0 0 12px 12px;

      @media (max-width: 768px) {
        height: 2px;
      }
    }
  }
}
</style>
