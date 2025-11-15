<template>
  <div class="lucky-code-layout">
    <!-- 导航菜单 -->
    <Navigation />

    <!-- 页面内容 -->
    <div class="page-content">
      <router-view v-slot="{ Component }">
        <transition name="fade" mode="out-in">
          <component :is="Component" />
        </transition>
      </router-view>
    </div>

    <!-- 返回顶部 -->
    <el-backtop :right="50" :bottom="50" />
  </div>
</template>

<script setup>
import Navigation from '@/components/LuckyCode/Navigation.vue';
</script>

<style scoped lang="scss">
.lucky-code-layout {
  min-height: 100vh;
  background: linear-gradient(135deg, #0f0c29 0%, #302b63 50%, #24243e 100%);
  background-attachment: fixed;
  position: relative;

  .page-content {
    min-height: calc(100vh - 60px);
    position: relative;
    z-index: 1;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
