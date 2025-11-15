<template>
  <div class="redemption-page">
    <RedemptionCode :show-history="true" />
  </div>
</template>

<script setup>
import RedemptionCode from '@/components/RedemptionCode.vue'
</script>

<style scoped lang="scss">
.redemption-page {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px 20px;
}

@media (max-width: 768px) {
  .redemption-page {
    padding: 15px;
  }
}
</style>
