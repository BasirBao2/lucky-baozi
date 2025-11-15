<template>
  <div class="donate-page">
    <div class="page-header">
      <h1 class="page-title">🎁 投喂渠道</h1>
      <p class="page-desc">选择投喂渠道，支持公益项目发展</p>
    </div>
    
    <DonateHub />
  </div>
</template>

<script setup>
import DonateHub from '@/components/DonateHub.vue'
</script>

<style scoped lang="scss">
.donate-page {
  max-width: 1600px;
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
