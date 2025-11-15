<template>
  <div class="sign-page">
    <SignStation />
  </div>
</template>

<script setup>
import SignStation from '@/components/SignStation.vue'
</script>

<style scoped lang="scss">
.sign-page {
  max-width: 1400px;
  margin: 0 auto;
}

.page-header {
  margin-bottom: 28px;
  text-align: center;
}

.page-title {
  margin: 0 0 12px;
  font-size: 36px;
  font-weight: 800;
  background: linear-gradient(135deg, #ffeaa0, #d4af37);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  letter-spacing: 1px;
  text-shadow: 0 4px 12px rgba(212, 175, 55, 0.3);
}

.page-desc {
  margin: 0;
  font-size: 15px;
  color: rgba(240, 240, 248, 0.7);
  letter-spacing: 0.5px;
}
</style>
