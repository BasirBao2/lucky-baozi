<template>
  <el-dialog
    v-model="visible"
    title="⏰ 时光倒流"
    width="500px"
    :close-on-click-modal="false"
    @close="handleClose"
    class="dark-gold-dialog"
  >
    <div class="time-rewind-dialog">
      <div v-if="loading" class="loading-state">
        <el-skeleton :rows="3" animated />
      </div>

      <div v-else-if="!checkData.can_use" class="cannot-use-state">
        <div class="icon-wrapper">
          <span class="icon">⏰</span>
        </div>
        <p class="message">{{ checkData.reason || '暂时无法使用时光倒流卡' }}</p>
        <div class="card-info">
          <span>剩余卡数：{{ checkData.card_count || 0 }}</span>
        </div>
      </div>

      <div v-else class="can-use-state">
        <div class="info-card">
          <h4>🎯 可以重投的投注</h4>
          <div class="bet-info">
            <div class="info-row">
              <span class="label">期号：</span>
              <span class="value">{{ checkData.period }}</span>
            </div>
            <div class="info-row">
              <span class="label">模式：</span>
              <span class="value">{{ getModeLabel(checkData.mode) }}</span>
            </div>
            <div class="info-row">
              <span class="label">原密码：</span>
              <span class="value code">{{ checkData.original_code?.join(' ') }}</span>
            </div>
          </div>
        </div>

        <div class="card-info">
          <span class="label">拥有时光倒流卡：</span>
          <span class="value">{{ checkData.card_count }} 张</span>
        </div>

        <el-alert
          type="info"
          :closable="false"
          show-icon
          style="margin-top: 16px"
        >
          <template #title>
            使用时光倒流卡后，您可以免费重新选择密码投注本期
          </template>
        </el-alert>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button
          v-if="checkData.can_use"
          type="primary"
          :loading="using"
          @click="handleUseCard"
        >
          使用时光倒流卡
        </el-button>
        <el-button
          v-else-if="!checkData.has_card"
          type="primary"
          @click="handleGoToShop"
        >
          前往购买
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, watch } from 'vue';
import { ElMessage } from 'element-plus';
import { useRouter } from 'vue-router';
import api from '@/api';

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
});

const emit = defineEmits(['update:modelValue', 'success']);

const router = useRouter();
const visible = ref(false);
const loading = ref(false);
const using = ref(false);
const checkData = ref({
  can_use: false,
  has_card: false,
  card_count: 0,
  reason: ''
});

watch(() => props.modelValue, (val) => {
  visible.value = val;
  if (val) {
    loadCheckData();
  }
});

watch(visible, (val) => {
  if (!val) {
    emit('update:modelValue', false);
  }
});

const loadCheckData = async () => {
  loading.value = true;
  try {
    const data = await api.luckyCode.checkTimeRewind();
    checkData.value = data;
  } catch (error) {
    console.error('检查时光倒流卡失败', error);
    ElMessage.error('检查失败，请稍后重试');
    handleClose();
  } finally {
    loading.value = false;
  }
};

const handleUseCard = async () => {
  if (!checkData.value.bet_id) return;
  
  using.value = true;
  try {
    const result = await api.luckyCode.useTimeRewind(checkData.value.bet_id);
    ElMessage.success(result.message || '时光倒流卡使用成功！');
    emit('success', {
      period: result.period,
      mode: result.mode,
      remaining_cards: result.remaining_cards
    });
    handleClose();
  } catch (error) {
    const message = error?.response?.data?.detail || error?.message || '使用失败';
    ElMessage.error(message);
  } finally {
    using.value = false;
  }
};

const handleGoToShop = () => {
  router.push('/lucky-code/shop');
  handleClose();
};

const handleClose = () => {
  visible.value = false;
};

const getModeLabel = (mode) => {
  const labels = {
    easy: '简单模式',
    standard: '标准模式',
    hell: '地狱模式'
  };
  return labels[mode] || mode;
};
</script>

<style scoped lang="scss">
.time-rewind-dialog {
  min-height: 200px;

  .loading-state {
    padding: 20px 0;
  }

  .cannot-use-state,
  .can-use-state {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }

  .cannot-use-state {
    align-items: center;
    text-align: center;
    padding: 20px 0;

    .icon-wrapper {
      width: 80px;
      height: 80px;
      border-radius: 50%;
      background: rgba(212, 175, 55, 0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 16px;

      .icon {
        font-size: 40px;
      }
    }

    .message {
      font-size: 16px;
      color: rgba(240, 240, 248, 0.85);
      margin: 0;
    }

    .card-info {
      margin-top: 12px;
      font-size: 14px;
      color: rgba(240, 240, 248, 0.65);
    }
  }

  .can-use-state {
    .info-card {
      padding: 16px;
      border-radius: 12px;
      background: rgba(26, 28, 42, 0.75);
      border: 1px solid rgba(212, 175, 55, 0.2);

      h4 {
        margin: 0 0 12px;
        font-size: 16px;
        color: #ffeaa0;
      }

      .bet-info {
        display: flex;
        flex-direction: column;
        gap: 8px;

        .info-row {
          display: flex;
          align-items: center;
          font-size: 14px;

          .label {
            color: rgba(240, 240, 248, 0.65);
            min-width: 80px;
          }

          .value {
            color: #f7f3dc;
            font-weight: 600;

            &.code {
              font-family: 'Courier New', monospace;
              font-size: 16px;
              color: #ffeaa0;
              letter-spacing: 2px;
            }
          }
        }
      }
    }

    .card-info {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      padding: 12px;
      border-radius: 8px;
      background: rgba(18, 20, 32, 0.5);
      font-size: 14px;

      .label {
        color: rgba(240, 240, 248, 0.65);
      }

      .value {
        color: #75f1a8;
        font-weight: 700;
        font-size: 16px;
      }
    }
  }

  .dialog-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
  }
}

:deep(.el-dialog) {
  background: linear-gradient(135deg, rgba(26, 28, 42, 0.98), rgba(18, 20, 32, 0.98));
  border: 1px solid rgba(212, 175, 55, 0.25);
  border-radius: 20px;
}

:deep(.el-dialog__header) {
  border-bottom: 1px solid rgba(212, 175, 55, 0.15);
  padding: 20px 24px;
}

:deep(.el-dialog__title) {
  color: #ffeaa0;
  font-size: 20px;
  font-weight: 700;
}

:deep(.el-dialog__body) {
  padding: 24px;
}

:deep(.el-dialog__footer) {
  border-top: 1px solid rgba(212, 175, 55, 0.15);
  padding: 16px 24px;
}
</style>
