<template>
  <div class="lottery-page">
    <LotteryStation ref="lotteryStationRef" />
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import LotteryStation from '@/components/LotteryStation.vue'
import { useDashboardStore } from '@/stores/dashboard'

const lotteryStationRef = ref(null)
const dashboardStore = useDashboardStore()

// 页面加载时获取数据
onMounted(async () => {
  await dashboardStore.loadDashboard()
})

// 暴露方法供外部调用（如果需要）
defineExpose({
  openHistoryDialog: () => {
    lotteryStationRef.value?.openHistoryDialog()
  }
})
</script>

<style scoped lang="scss">
.lottery-page {
  max-width: 1400px;
  margin: 0 auto;
  padding: 0.5rem 0;
}

.page-header {
  margin-bottom: 0.5rem;
  margin-top: 0;
  text-align: center;
}

.page-title {
  margin: 0 0 0.5rem;
  font-size: clamp(2rem, 4vw, 3rem);
  font-weight: 800;
  background: linear-gradient(135deg, #ffeaa0, #d4af37);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  letter-spacing: 2px;
  text-shadow: 0 4px 12px rgba(212, 175, 55, 0.3);
}

.page-desc {
  margin: 0;
  font-size: clamp(0.85rem, 2vw, 0.95rem);
  color: rgba(240, 240, 248, 0.7);
  letter-spacing: 0.5px;
}
</style>
