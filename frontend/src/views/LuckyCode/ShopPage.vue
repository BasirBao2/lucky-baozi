<template>
  <div class="shop-page">
    <LuckyCodeSubNav />
    
    <!-- 顶部信息 -->
    <el-card class="header-card" shadow="hover">
      <div class="header-content">
        <div class="left-section">
          <h2>🛒 道具商城</h2>
          <p class="subtitle">购买道具提升中奖率 · 所有道具永久有效</p>
        </div>
        <div class="right-section">
          <div class="balance-display">
            <span class="label">我的余额</span>
            <span class="value">{{ balance }} 灵石</span>
          </div>
          <div class="discount-pill" v-if="rankDiscount > 0">
            {{ rankName }}段位专享 {{ (rankDiscount * 100).toFixed(0) }}% OFF
          </div>
          <el-button class="inventory-btn" @click="$router.push('/lucky-code/my')">
            查看背包
          </el-button>
        </div>
      </div>
    </el-card>

    <!-- 单品道具 -->
    <el-card class="items-card" shadow="hover" :body-style="{ padding: '12px 20px 26px' }">
      <div class="section-header">
        <h3>💎 全部道具</h3>
        <div class="section-meta">
          <span>支持折扣：{{ rankDiscount > 0 ? `-${(rankDiscount * 100).toFixed(0)}%` : '无' }}</span>
          <span>支持模式：按道具说明为准</span>
        </div>
      </div>

      <el-skeleton v-if="loading" animated :rows="4" />
      <div v-else class="items-grid">
        <div
          v-for="item in items"
          :key="item.item_type"
          :class="['item-card', selectedItemType === item.item_type ? 'active' : '']"
          @click="selectItem(item)"
        >
          <div class="item-top">
            <div class="icon-wrapper">
              <span>{{ item.icon || '🎁' }}</span>
            </div>
            <div class="category-pill">
              {{ getCategoryName(item.category) }}
            </div>
          </div>

          <div class="item-body">
            <h4>{{ item.name }}</h4>
            <p class="desc">{{ item.description }}</p>
          </div>

          <div class="item-price">
            <span class="current">{{ getDiscountedPrice(item.price) }} 灵石</span>
            <span class="original" v-if="getDiscountedPrice(item.price) < item.price">
              {{ item.price }} 灵石
            </span>
          </div>

          <div class="item-actions">
            <el-tag size="small" type="info">
              {{ formatModes(item.available_modes) }}
            </el-tag>
            <el-button type="primary" @click.stop="showPurchaseDialog(item)">购买</el-button>
          </div>
        </div>
      </div>

      <div v-if="!loading && !items.length" class="empty-state">
        <el-empty description="暂未上架任何道具" />
      </div>
    </el-card>

    <!-- 礼包 -->
    <el-card class="bundles-card" shadow="hover" :body-style="{ padding: '12px 20px 26px' }">
      <div class="section-header">
        <h3>🎁 超值礼包</h3>
        <div class="section-meta">
          <span>限时折扣 · 下单即刻生效</span>
        </div>
      </div>

      <div class="bundles-grid" v-if="!loading && bundles.length">
        <div
          v-for="bundle in bundles"
          :key="bundle.bundle_id"
          class="bundle-card"
        >
          <div class="bundle-header">
            <div class="bundle-icon">🎀</div>
            <div>
              <p class="bundle-id">#{{ bundle.bundle_id }}</p>
              <h4>{{ bundle.name }}</h4>
            </div>
            <div class="savings-pill">
              立省 {{ bundle.original_price - bundle.bundle_price }} 灵石
            </div>
          </div>

          <div class="bundle-items">
            <div
              v-for="([itemType, qty], index) in bundle.items"
              :key="index"
              class="bundle-item-row"
            >
              <div class="bundle-item-name">
                <span class="icon">{{ getItemIcon(itemType) }}</span>
                <span>{{ getItemName(itemType) }}</span>
              </div>
              <div class="bundle-item-qty">× {{ qty }}</div>
            </div>
          </div>

          <div class="bundle-footer">
            <div class="prices">
              <span class="label">礼包价</span>
              <span class="value">{{ bundle.bundle_price }} 灵石</span>
            </div>
            <div class="prices original">
              <span class="label">原价</span>
              <span class="value">{{ bundle.original_price }} 灵石</span>
            </div>
            <el-button
              type="primary"
              :loading="bundleLoading[bundle.bundle_id]"
              @click="purchaseBundle(bundle)"
            >
              立即购买
            </el-button>
          </div>
        </div>
      </div>

      <div v-if="!loading && !bundles.length" class="empty-state">
        <el-empty description="暂无礼包" />
      </div>
    </el-card>

    <!-- 购买单品对话框 -->
    <el-dialog
      v-model="showDialog"
      width="520px"
      destroy-on-close
      :close-on-click-modal="false"
      class="dark-gold-dialog shop-buy-dialog"
    >
      <template #header>
        <div class="dialog-title">
          <span>购买道具</span>
          <span v-if="selectedItem"> · {{ selectedItem.name }}</span>
        </div>
      </template>

      <div v-if="selectedItem" class="purchase-dialog">
        <div class="preview">
          <div class="preview-icon">{{ selectedItem.icon }}</div>
          <div>
            <h4>{{ selectedItem.name }}</h4>
            <p>{{ selectedItem.description }}</p>
          </div>
        </div>

        <el-form label-width="88px" class="purchase-form">
          <el-form-item label="购买数量">
            <el-input-number
              v-model="purchaseQuantity"
              :min="1"
              :max="99"
              @change="handleQuantityChange"
            />
          </el-form-item>
          <el-form-item label="折扣后单价">
            <span class="price">{{ getDiscountedPrice(selectedItem.price) }} 灵石</span>
            <span
              class="original"
              v-if="getDiscountedPrice(selectedItem.price) < selectedItem.price"
            >
              原价 {{ selectedItem.price }} 灵石
            </span>
          </el-form-item>
          <el-form-item label="应付总额">
            <span class="total">{{ totalPrice }} 灵石</span>
          </el-form-item>
        </el-form>
      </div>

      <template #footer>
        <el-button @click="showDialog = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!selectedItem"
          :loading="purchasing"
          @click="confirmPurchase"
        >
          支付 {{ totalPrice }} 灵石
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import api from '@/api';
import LuckyCodeSubNav from '@/components/LuckyCodeSubNav.vue';
import { useUserStore } from '@/stores/user';

const userStore = useUserStore();
const balance = computed(() => userStore.balance ?? 0);

const items = ref([]);
const bundles = ref([]);
const loading = ref(false);
const showDialog = ref(false);
const selectedItem = ref(null);
const selectedItemType = ref('');
const purchaseQuantity = ref(1);
const purchasing = ref(false);
const bundleLoading = ref({});
const rankDiscount = ref(0);
const rankName = ref('普通玩家');

const totalPrice = computed(() => {
  if (!selectedItem.value) return 0;
  return Number(
    (getDiscountedPrice(selectedItem.value.price) * purchaseQuantity.value).toFixed(2)
  );
});

const categoryMap = {
  hint: '提示类',
  boost: '增益类',
  insurance: '保险类',
  special: '特殊',
};

const rankNameMap = {
  bronze: '炼气期',
  silver: '筑基期',
  gold: '金丹期',
  platinum: '元婴期',
  diamond: '化神期',
};

const modeMap = {
  easy: '简单',
  standard: '标准',
  hell: '地狱',
  classic: '经典',
  quick: '快速',
  super: '超级',
  all: '通用',
};

const loadData = async () => {
  loading.value = true;
  try {
    // 刷新用户余额
    // 全局导航已统一刷新余额，这里不再手动刷新
    
    const [itemsRes, bundlesRes, rankRes, privilegeRes] = await Promise.all([
      api.luckyCode.getShopItems(),
      api.luckyCode.getShopBundles(),
      api.luckyCode.getMyRank().catch(() => null),
      api.luckyCode.getPrivilegeSummary().catch(() => null),
    ]);

    items.value = itemsRes?.items || [];
    bundles.value = bundlesRes?.bundles || [];

    if (rankRes) {
      rankName.value = rankRes.rank_name || rankNameMap[rankRes.rank] || '普通玩家';
    }

    rankDiscount.value = privilegeRes?.privileges?.shop_discount || 0;
  } catch (error) {
    console.error(error);
    ElMessage.error('加载商城数据失败，请稍后重试');
  } finally {
    loading.value = false;
  }
};

const getCategoryName = (category) => categoryMap[category] || '道具';

const getDiscountedPrice = (price = 0) => {
  if (!rankDiscount.value) return price;
  const discounted = price * (1 - rankDiscount.value);
  return Number(discounted.toFixed(2));
};

const selectItem = (item) => {
  selectedItemType.value = item.item_type;
};

const showPurchaseDialog = (item) => {
  selectedItem.value = item;
  purchaseQuantity.value = 1;
  showDialog.value = true;
};

const handleQuantityChange = (value) => {
  if (!value || value < 1) {
    purchaseQuantity.value = 1;
  }
};

const confirmPurchase = async () => {
  if (!selectedItem.value) return;
  purchasing.value = true;
  try {
    const result = await api.luckyCode.purchaseItem({
      item_type: selectedItem.value.item_type,
      quantity: purchaseQuantity.value,
    });
    
    // 更新余额
    if (result?.new_balance !== undefined) {
      userStore.updateBalance(result.new_balance);
    }
    
    ElMessage.success('购买成功');
    showDialog.value = false;
    await loadData();
  } catch (error) {
    const message = error?.response?.data?.detail || error?.message || '购买失败';
    ElMessage.error(message);
  } finally {
    purchasing.value = false;
  }
};

const purchaseBundle = async (bundle) => {
  if (!bundle?.bundle_id) return;
  
  // 二次确认
  try {
    await ElMessageBox.confirm(
      `确认购买「${bundle.name}」礼包？将花费 ${bundle.bundle_price} 灵石`,
      '确认购买',
      {
        confirmButtonText: '确认购买',
        cancelButtonText: '取消',
        type: 'warning',
        center: true
      }
    );
  } catch {
    // 用户取消
    return;
  }
  
  bundleLoading.value = { ...bundleLoading.value, [bundle.bundle_id]: true };
  try {
    const result = await api.luckyCode.purchaseBundle(bundle.bundle_id);
    
    // 更新余额
    if (result?.new_balance !== undefined) {
      userStore.updateBalance(result.new_balance);
    }
    
    // 显示详细的购买成功信息
    ElMessage({
      type: 'success',
      message: `礼包购买成功！已添加到库存`,
      duration: 3000,
      showClose: true
    });
    
    // 刷新数据
    await loadData();
  } catch (error) {
    const message = error?.response?.data?.detail || error?.message || '购买礼包失败';
    ElMessage.error(message);
  } finally {
    bundleLoading.value = { ...bundleLoading.value, [bundle.bundle_id]: false };
  }
};

const getItemIcon = (itemType) => {
  const config = items.value.find((item) => item.item_type === itemType);
  return config?.icon || '🎁';
};

const getItemName = (itemType) => {
  const config = items.value.find((item) => item.item_type === itemType);
  return config?.name || itemType;
};

const formatModes = (modes) => {
  if (!modes || !modes.length) return '通用';
  return modes.map(mode => modeMap[mode] || mode).join(' / ');
};

onMounted(() => {
  loadData();
});
</script>

<style scoped lang="scss">
@use './styles-override' as *;

.shop-page {
  @include lucky-page-shell;
  padding-top: 12px;

  .header-card {
    h2 {
      margin: 4px 0 8px;
      font-size: 32px;
      font-weight: 800;
      @include gradient-text;
    }

    .subtitle {
      margin: 0;
      color: rgba(240, 240, 248, 0.65);
      letter-spacing: 0.4px;
    }

    .header-content {
      display: flex;
      justify-content: space-between;
      gap: 20px;
      align-items: flex-start;
      flex-wrap: wrap;
    }

    .right-section {
      display: flex;
      align-items: center;
      gap: 16px;
      flex-wrap: wrap;

      .balance-display {
        display: flex;
        flex-direction: column;
        gap: 4px;

        .label {
          font-size: 12px;
          color: rgba(240, 240, 248, 0.6);
        }

        .value {
          font-size: 26px;
          font-weight: 800;
          letter-spacing: 0.8px;
          @include gradient-text;
        }
      }

      .discount-pill {
        @include pill-badge(rgba(255, 240, 182, 0.25), #fef6d2);
        border: 1px solid rgba(255, 226, 150, 0.3);
      }

      .inventory-btn {
        font-weight: 700;
        letter-spacing: 0.4px;
      }
    }
  }

  .section-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 16px;

    h3 {
      @include section-title;
    }

    .section-meta {
      display: flex;
      gap: 18px;
      font-size: 13px;
      color: rgba(240, 240, 248, 0.6);
      letter-spacing: 0.4px;
    }
  }

  .items-card,
  .bundles-card {
    :deep(.el-card__body) {
      padding: 20px;
    }
  }

  .items-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 22px;
  }

  .item-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 22px 20px 24px;
    border-radius: 20px;
    border: 1px solid rgba(212, 175, 55, 0.32);
    background: linear-gradient(150deg, rgba(56, 44, 26, 0.88), rgba(30, 24, 18, 0.93));
    box-shadow: 0 18px 34px rgba(0, 0, 0, 0.32), inset 0 0 0 1px rgba(255, 226, 150, 0.12);
    cursor: pointer;
    transition: all 0.25s ease;

    &.active {
      border-color: rgba(255, 222, 120, 0.85);
      box-shadow: 0 24px 36px rgba(212, 175, 55, 0.3), inset 0 0 18px rgba(255, 226, 150, 0.18);
    }

    .item-top {
      display: flex;
      align-items: center;
      justify-content: space-between;

      .icon-wrapper {
        width: 52px;
        height: 52px;
        border-radius: 16px;
        background: radial-gradient(circle at 35% 30%, rgba(255, 240, 200, 0.55), rgba(212, 175, 55, 0.24));
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 28px;
        box-shadow: inset 0 0 0 1px rgba(255, 232, 160, 0.2);
      }

      .category-pill {
        @include pill-badge(rgba(255, 236, 179, 0.25), #ffeaa0);
      }
    }

    h4 {
      margin: 4px 0;
      font-size: 18px;
      font-weight: 800;
      color: #fff5d6;
    }

    .desc {
      margin: 0;
      font-size: 13px;
      color: rgba(240, 240, 248, 0.7);
      letter-spacing: 0.5px;
      line-height: 1.5;
      min-height: 42px;
    }

    .item-price {
      display: flex;
      align-items: baseline;
      gap: 10px;

      .current {
        font-size: 24px;
        font-weight: 800;
        @include gradient-text;
      }

      .original {
        font-size: 13px;
        color: rgba(240, 240, 248, 0.4);
        text-decoration: line-through;
      }
    }

    .item-actions {
      display: flex;
      justify-content: space-between;
      align-items: center;

      :deep(.el-tag) {
        border: none;
        background: rgba(42, 44, 60, 0.6);
        color: rgba(240, 240, 248, 0.85);
      }
    }
  }

  .bundles-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
    gap: 24px;

    .bundle-card {
      position: relative;
      border-radius: 22px;
      border: 1px solid rgba(212, 175, 55, 0.32);
      padding: 24px 22px 26px;
      background: linear-gradient(150deg, rgba(52, 40, 26, 0.92), rgba(22, 18, 16, 0.94));
      box-shadow: 0 20px 36px rgba(0, 0, 0, 0.33), inset 0 0 0 1px rgba(255, 223, 140, 0.14);

      .bundle-header {
        display: flex;
        align-items: center;
        gap: 14px;

        .bundle-icon {
          width: 52px;
          height: 52px;
          border-radius: 18px;
          background: radial-gradient(circle at 40% 30%, rgba(255, 238, 196, 0.55), rgba(212, 175, 55, 0.22));
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 26px;
        }

        .bundle-id {
          margin: 0;
          font-size: 12px;
          color: rgba(240, 240, 248, 0.45);
        }

        h4 {
          margin: 2px 0 0;
          font-size: 20px;
          font-weight: 800;
          color: #fff5d6;
        }

        .savings-pill {
          margin-left: auto;
          @include pill-badge(rgba(117, 241, 168, 0.25), #1c291f);
          font-weight: 700;
        }
      }

      .bundle-items {
        margin: 16px 0;
        border-radius: 16px;
        background: rgba(22, 24, 32, 0.8);
        border: 1px solid rgba(255, 233, 160, 0.12);
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 10px;

        .bundle-item-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          color: rgba(240, 240, 248, 0.78);
          font-size: 13px;

          .bundle-item-name {
            display: flex;
            align-items: center;
            gap: 8px;
            font-weight: 600;

            .icon {
              font-size: 18px;
            }
          }

          .bundle-item-qty {
            font-weight: 700;
            color: #ffd787;
          }
        }
      }

      .bundle-footer {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(140px, auto));
        gap: 12px;
        align-items: center;

        .prices {
          display: flex;
          flex-direction: column;
          gap: 4px;

          .label {
            font-size: 12px;
            color: rgba(240, 240, 248, 0.55);
          }

          .value {
            font-size: 22px;
            font-weight: 800;
            color: #75f1a8;
          }

          &.original .value {
            font-size: 14px;
            text-decoration: line-through;
            color: rgba(240, 240, 248, 0.42);
          }
        }
      }
    }
  }

  .empty-state {
    padding: 24px 0;
    text-align: center;

    :deep(.el-empty__description) {
      color: rgba(240, 240, 248, 0.6);
    }
  }

  .purchase-dialog {
    .preview {
      display: flex;
      gap: 16px;
      margin-bottom: 20px;

      .preview-icon {
        width: 52px;
        height: 52px;
        border-radius: 16px;
        background: radial-gradient(circle at 35% 30%, rgba(255, 240, 200, 0.55), rgba(212, 175, 55, 0.24));
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 26px;
      }

      h4 {
        margin: 0 0 4px;
        font-size: 20px;
        font-weight: 700;
        color: #fff5d6;
      }

      p {
        margin: 0;
        color: rgba(240, 240, 248, 0.7);
      }
    }

    .purchase-form {
      .price {
        font-size: 20px;
        font-weight: 700;
        @include gradient-text;
      }

      .original {
        margin-left: 10px;
        color: rgba(240, 240, 248, 0.45);
        text-decoration: line-through;
      }

      .total {
        font-size: 24px;
        font-weight: 800;
        color: #75f1a8;
      }
    }
  }
}

/* 购买单品弹窗 - 适配暗金主题 */
:deep(.shop-buy-dialog) {
  /* 背景与边框适配主题 */
  background: linear-gradient(135deg, rgba(26, 28, 42, 0.98), rgba(18, 20, 32, 0.98));
  border: 1px solid rgba(212, 175, 55, 0.25);
  border-radius: 20px;
}

:deep(.shop-buy-dialog .el-dialog__header) {
  border-bottom: 1px solid rgba(212, 175, 55, 0.15);
  padding: 20px 24px;
}

:deep(.shop-buy-dialog .el-dialog__title) {
  color: #ffeaa0;
  font-size: 20px;
  font-weight: 700;
}

/* 使用自定义 header 时的标题样式 */
:deep(.shop-buy-dialog .dialog-title) {
  color: #ffeaa0;
  font-size: 20px;
  font-weight: 700;
}

:deep(.shop-buy-dialog .el-dialog__close) {
  color: rgba(240, 240, 248, 0.6);
}

:deep(.shop-buy-dialog .el-dialog__close:hover) {
  color: #ffeaa0;
}

:deep(.shop-buy-dialog .el-dialog__body) {
  padding: 24px;
}

:deep(.shop-buy-dialog .el-dialog__footer) {
  border-top: 1px solid rgba(212, 175, 55, 0.15);
  padding: 16px 24px;
}

/* 表单与控件在深色背景下的可读性增强 */
:deep(.shop-buy-dialog .el-form-item__label) {
  color: rgba(240, 240, 248, 0.75);
}

:deep(.shop-buy-dialog .el-input-number .el-input__wrapper) {
  background: rgba(26, 28, 42, 0.75);
  box-shadow: inset 0 0 0 1px rgba(212, 175, 55, 0.18);
}

:deep(.shop-buy-dialog .el-button--primary) {
  /* 与页面黄金主色一致 */
  background: linear-gradient(180deg, #f2d37a, #c89d2a);
  border-color: #c89d2a;
  color: #1c291f;
}

:deep(.shop-buy-dialog .el-button--primary.is-disabled),
:deep(.shop-buy-dialog .el-button--primary:disabled) {
  background: linear-gradient(180deg, #e5d9a5, #c8b972);
  border-color: #c8b972;
  opacity: 0.85;
}
</style>
