<script setup>
import { computed, nextTick, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { eventApi, orderApi } from '@/api'
import { getErrorMessage } from '@/api/http'
import { useAuthStore } from '@/stores/auth'
import { MAX_TICKETS_PER_ORDER } from '@/constants'
import { isEventEnded, isSaleEnded } from '@/utils/eventStatus'
import { formatTaipeiDateTime, formatTaipeiDateTimeRange } from '@/utils/taipeiTime'
import AdmitTicketCard from '@/components/common/AdmitTicketCard.vue'

const route = useRoute()
const router = useRouter()
const auth = useAuthStore()

const eventId = computed(() => String(route.params.id))

const eventData = ref(null)
const loading = ref(true)
const errorMessage = ref('')

const selectedTicketTypeId = ref('')
const quantity = ref(1)
const ordering = ref(false)
const orderSuccess = ref(null)
const orderError = ref('')
const successHeading = ref(null)
const now = ref(Date.now())

const selectedTier = computed(() =>
  eventData.value?.ticketTypes?.find((t) => t.id === selectedTicketTypeId.value),
)

const maxAllowedQty = computed(() => {
  const rem = Number(selectedTier.value?.remainingStock ?? 0)
  return Math.max(0, Math.min(MAX_TICKETS_PER_ORDER, rem))
})

// 不能購買的原因；空字串代表還能買
const unavailableReason = computed(() => {
  if (isEventEnded(eventData.value, now.value)) return '活動已結束'
  if (isSaleEnded(eventData.value, now.value)) return '已停止售票'
  const tiers = eventData.value?.ticketTypes || []
  return tiers.some((t) => Number(t.remainingStock) > 0) ? '' : '已售罄'
})

const buyButtonText = computed(() => {
  if (unavailableReason.value) return unavailableReason.value
  if (auth.isOrganizer) return '主辦方帳號不能購票'
  if (!auth.isLoggedIn) return '登入後立即搶票'
  return ordering.value ? '訂單處理中…' : '確認搶票付款'
})

function syncSelection(detail) {
  now.value = Date.now()
  const tiers = detail?.ticketTypes || []
  const current = tiers.find(
    (t) => t.id === selectedTicketTypeId.value && Number(t.remainingStock) > 0,
  )
  if (current) {
    const cap = Math.max(1, Math.min(MAX_TICKETS_PER_ORDER, Number(current.remainingStock)))
    if (quantity.value > cap) quantity.value = cap
    return
  }
  const firstAvailable = tiers.find((t) => Number(t.remainingStock) > 0)
  selectedTicketTypeId.value = firstAvailable?.id || ''
  quantity.value = 1
}

async function loadEvent() {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await eventApi.detail(eventId.value)
    eventData.value = res?.data || res
    syncSelection(eventData.value)
    orderError.value = ''
  } catch (err) {
    eventData.value = null
    errorMessage.value = getErrorMessage(err, '無法載入活動詳情，請稍後再試')
  } finally {
    loading.value = false
  }
}

async function refreshEventInBackground() {
  try {
    const res = await eventApi.detail(eventId.value)
    const nextData = res?.data || res
    if (nextData) {
      eventData.value = nextData
      syncSelection(nextData)
    }
  } catch {
    // 背景更新失敗時保留原畫面、成功訂單資訊與既有錯誤訊息
  }
}

function isTierDisabled(tier) {
  if (Number(tier.remainingStock) <= 0) return true
  return isSaleEnded(eventData.value, now.value)
}

function resetQuantity() {
  quantity.value = 1
  orderError.value = ''
}

function buyAgain() {
  orderSuccess.value = null
  resetQuantity()
}

async function handlePurchase() {
  if (!auth.isLoggedIn) {
    await router.push({ name: 'login', query: { redirect: route.fullPath } })
    return
  }
  if (auth.isOrganizer) return
  if (
    !selectedTicketTypeId.value ||
    !Number.isInteger(quantity.value) ||
    quantity.value < 1 ||
    quantity.value > MAX_TICKETS_PER_ORDER
  ) {
    orderError.value = `單筆訂單限購 1 ～ ${MAX_TICKETS_PER_ORDER} 張`
    return
  }

  const tierName = selectedTier.value?.name
  ordering.value = true
  orderError.value = ''
  try {
    const res = await orderApi.create({
      ticketTypeId: selectedTicketTypeId.value,
      quantity: quantity.value,
      paymentProvider: 'mock',
    })
    orderSuccess.value = { ...(res?.data || res), tierName }
    await nextTick()
    successHeading.value?.focus()
    await refreshEventInBackground()
  } catch (err) {
    orderError.value = getErrorMessage(err, '搶票下單失敗')
    if (err?.response?.status === 409) {
      await refreshEventInBackground()
    }
  } finally {
    ordering.value = false
  }
}

onMounted(loadEvent)
</script>

<template>
  <section class="section-tight">
    <div class="container">
      <div v-if="loading" class="text-center py-5">
        <div class="spinner-border text-primary" role="status"></div>
        <p class="mt-2 text-body-secondary">正在載入活動詳情…</p>
      </div>

      <div v-else-if="errorMessage" class="card-soft p-5 text-center" role="alert">
        <h1 class="h5 text-danger mb-2">活動詳情載入失敗</h1>
        <p class="text-body-secondary mb-3">{{ errorMessage }}</p>
        <div class="d-flex justify-content-center gap-2">
          <button type="button" class="btn btn-primary" @click="loadEvent">重試</button>
          <RouterLink class="btn btn-outline-secondary" :to="{ name: 'home' }">
            返回活動列表
          </RouterLink>
        </div>
      </div>

      <template v-else-if="eventData">
        <div class="row g-4">
          <!-- 左側：活動視覺與說明 -->
          <div class="col-12 col-lg-7">
            <div class="img-frame ratio-16x9 mb-4 overflow-hidden">
              <img
                :src="eventData.coverUrl || eventData.cover_url || '/images/hero-live-crowd.jpg'"
                :alt="eventData.title"
                class="w-100 h-100 object-fit-cover"
              />
            </div>
            <div class="d-flex gap-2 mb-2">
              <span class="badge rounded-pill text-bg-secondary">
                {{ eventData.category || '現場活動' }}
              </span>
              <span class="badge rounded-pill text-bg-light border">
                {{ eventData.city || '台灣' }}
              </span>
            </div>
            <h1 class="h2 fw-bold mb-3">{{ eventData.title }}</h1>
            <p class="text-body-secondary mb-2">
              <i class="bi bi-building me-2"></i>主辦單位：{{ eventData.organizerName || '未提供' }}
            </p>
            <p class="text-body-secondary mb-2">
              <i class="bi bi-calendar-event me-2"></i
              >{{ formatTaipeiDateTimeRange(eventData.startAt, eventData.endAt) }}
            </p>
            <p v-if="eventData.saleEndAt" class="text-body-secondary mb-2">
              <i class="bi bi-hourglass-split me-2"></i>售票至
              {{ formatTaipeiDateTime(eventData.saleEndAt) }}
            </p>
            <p class="text-body-secondary mb-4">
              <i class="bi bi-geo-alt me-2"></i>{{ eventData.venue }}
            </p>

            <div class="card-soft p-4 mb-4">
              <h2 class="h4 mb-3"><span class="marker">活動介紹</span></h2>
              <p class="mb-0" style="white-space: pre-line">{{ eventData.description }}</p>
            </div>
          </div>

          <!-- 右側：票種選擇與立即搶票（上限 MAX_TICKETS_PER_ORDER = 4） -->
          <div class="col-12 col-lg-5">
            <div class="card-soft p-4">
              <AdmitTicketCard
                v-if="orderSuccess"
                stamp-type="valid"
                stamp-text="有效"
                stamp-icon="bi-check-lg"
              >
                <div class="p-3" style="padding-bottom: 5.5rem !important">
                  <h2 ref="successHeading" class="h5 text-success fw-bold mb-2" tabindex="-1">
                    🎉 購票成功！
                  </h2>
                  <p class="small mb-1">
                    訂單編號：<code>{{ orderSuccess.orderNumber || orderSuccess.orderId }}</code>
                  </p>
                  <p v-if="orderSuccess.tierName && orderSuccess.quantity" class="small mb-3">
                    {{ orderSuccess.tierName }} × {{ orderSuccess.quantity }} 張，共 NT$
                    {{ Number(orderSuccess.totalAmount).toLocaleString() }}
                  </p>
                  <div class="d-flex flex-wrap gap-2">
                    <RouterLink class="btn btn-primary btn-sm" :to="{ name: 'my-tickets' }">
                      前往我的票夾
                    </RouterLink>
                    <button
                      v-if="!unavailableReason"
                      type="button"
                      class="btn btn-outline-primary btn-sm"
                      @click="buyAgain"
                    >
                      再買一筆
                    </button>
                  </div>
                </div>
              </AdmitTicketCard>

              <template v-else>
                <div class="d-flex justify-content-between align-items-center mb-3">
                  <h2 id="tierHeading" class="h4 mb-0"><span class="marker">選擇票種</span></h2>
                  <span class="badge rounded-pill text-bg-warning">
                    每筆限購 {{ MAX_TICKETS_PER_ORDER }} 張
                  </span>
                </div>

                <div
                  class="d-flex flex-column gap-3 mb-4"
                  role="radiogroup"
                  aria-labelledby="tierHeading"
                >
                  <label
                    v-for="tier in eventData.ticketTypes"
                    :key="tier.id"
                    class="d-flex gap-3 p-3 rounded-4 border"
                    :class="{
                      'border-primary border-2 bg-white': selectedTicketTypeId === tier.id,
                      'opacity-50 bg-light': isTierDisabled(tier),
                    }"
                    :style="{ cursor: isTierDisabled(tier) ? 'not-allowed' : 'pointer' }"
                  >
                    <input
                      v-model="selectedTicketTypeId"
                      class="form-check-input flex-shrink-0"
                      type="radio"
                      name="ticketType"
                      :value="tier.id"
                      :disabled="isTierDisabled(tier) || ordering"
                      @change="resetQuantity"
                    />
                    <span class="flex-grow-1">
                      <span class="d-flex justify-content-between align-items-center">
                        <strong>{{ tier.name }}</strong>
                        <span class="price fw-bold text-primary">
                          NT$ {{ Number(tier.price).toLocaleString() }}
                        </span>
                      </span>
                      <span class="d-block mt-1 small">
                        <span v-if="Number(tier.remainingStock) <= 0" class="text-danger fw-bold">
                          已售罄
                        </span>
                        <span
                          v-else-if="Number(tier.remainingStock) <= 10"
                          class="text-danger fw-bold"
                        >
                          🔥 即將完售（剩 {{ tier.remainingStock }} 張）
                        </span>
                        <span v-else class="text-body-secondary">
                          剩餘 {{ tier.remainingStock }} 張
                        </span>
                      </span>
                    </span>
                  </label>
                </div>

                <div v-if="selectedTier && !unavailableReason" class="mb-3">
                  <label class="form-label fw-bold" for="ticketQtySelect">購買張數</label>
                  <select
                    id="ticketQtySelect"
                    v-model.number="quantity"
                    class="form-select"
                    :disabled="ordering"
                    @change="orderError = ''"
                  >
                    <option v-for="n in maxAllowedQty" :key="n" :value="n">{{ n }} 張</option>
                  </select>
                  <div class="d-flex justify-content-between align-items-center mt-3">
                    <span class="text-body-secondary">總金額（模擬付款，不會實際扣款）</span>
                    <strong class="price fs-4 text-primary text-nowrap">
                      NT$ {{ (Number(selectedTier.price) * quantity).toLocaleString() }}
                    </strong>
                  </div>
                </div>

                <div v-if="orderError" class="alert alert-danger py-2 small" role="alert">
                  {{ orderError }}
                </div>

                <div class="d-grid">
                  <button
                    type="button"
                    class="btn btn-primary btn-lg"
                    :disabled="auth.isOrganizer || !selectedTier || !!unavailableReason || ordering"
                    @click="handlePurchase"
                  >
                    <span v-if="ordering" class="spinner-border spinner-border-sm me-2"></span>
                    {{ buyButtonText }}
                  </button>
                </div>
              </template>
            </div>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>
