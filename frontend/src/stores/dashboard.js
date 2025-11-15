import { defineStore } from 'pinia'
import { ref } from 'vue'
import { getDashboardData } from '@/api/leaderboard'
import { useUserStore } from './user'

export const useDashboardStore = defineStore('dashboard', () => {
  const loading = ref(false)
  const signData = ref({
    today_signed: false,
    today_reward: null,
    history: []
  })
  const lotteryData = ref({
    remaining_attempts: 0,
    history: [],
    last_record: null,
    cost: 0,
    max_attempts: 5,
    base_attempts: 5,
    free_credits: 0,
    extra_purchased: 0,
    extra_purchase_limit: 30,
    extra_purchase_cost: 20,
    can_purchase_extra: true
  })
  const leaderboard = ref([])
  const personalSummary = ref({
    total_quota: 0,
    total_cost: 0,
    net_change: 0,
    attempts: 0,
    rank_gain: null,
    rank_loss: null
  })
  
  // 加载仪表盘数据
  async function loadDashboard() {
    loading.value = true
    try {
      const data = await getDashboardData()
      const userStore = useUserStore()
      
      signData.value = data.sign
      lotteryData.value = data.lottery
      leaderboard.value = data.leaderboard
      personalSummary.value = data.leaderboard_self
      userStore.updateBalance(data.balance)
      
      return data
    } catch (error) {
      throw error
    } finally {
      loading.value = false
    }
  }
  
  // 更新签到数据
  function updateSignData(data) {
    signData.value = {
      ...signData.value,
      ...data
    }
  }
  
  // 更新抽奖数据
  function updateLotteryData(data) {
    lotteryData.value = {
      ...lotteryData.value,
      ...data
    }
  }
  
  return {
    loading,
    signData,
    lotteryData,
    leaderboard,
    personalSummary,
    loadDashboard,
    updateSignData,
    updateLotteryData
  }
})
