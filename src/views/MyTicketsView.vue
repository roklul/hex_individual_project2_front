<script setup>
import { computed, onMounted, ref } from 'vue'
import QRCode from 'qrcode'
import { ticketApi } from '@/api'
import { getErrorMessage } from '@/api/http'
import AdmitTicketCard from '@/components/common/AdmitTicketCard.vue'

const tickets = ref([])
const qrMap = ref({})
const loading = ref(true)
const errorMessage = ref('')
const activeTab = ref('upcoming') // 'upcoming' | 'ended' | 'all'

// 僅依據 endAt 判斷活動是否已結束，不用 startAt
function isEventEnded(ticket) {
  const rawEnd = ticket.endAt || ticket.end_at
  if (!rawEnd) return false
  return new Date(rawEnd).getTime() < Date.now()
}

const filteredTickets = computed(() => {
  if (activeTab.value === 'all') return tickets.value
  return tickets.value.filter((t) =>
    activeTab.value === 'ended' ? isEventEnded(t) : !isEventEnded(t),
  )
})

function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('zh-TW', {
    timeZone: 'Asia/Taipei',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function generateQrCodes(list) {
  const entries = await Promise.all(
    list.map(async (t) => {
      const code = t.ticketCode || t.ticket_code
      if (!code) return null
      const url = await QRCode.toDataURL(code, { width: 200, margin: 1 })
      return [code, url]
    }),
  )
  qrMap.value = Object.fromEntries(entries.filter(Boolean))
}

async function loadTickets() {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await ticketApi.mine()
    const list = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
    tickets.value = list
    await generateQrCodes(list)
  } catch (err) {
    tickets.value = []
    qrMap.value = {}
    errorMessage.value = getErrorMessage(err, '無法載入電子票夾，請稍後再試')
  } finally {
    loading.value = false
  }
}

onMounted(loadTickets)
</script>

<template>
  <section class="section-tight">
    <div class="container">
      <div class="text-center mb-4">
        <h1 class="mb-2"><span class="sticker">我的電子票夾</span></h1>
        <p class="text-body-secondary mb-0">入場時請向主辦方出示票面 QR Code 進行掃碼核銷蓋章</p>
      </div>

      <div v-if="loading" class="text-center py-5">
        <div class="spinner-border text-primary" role="status"></div>
        <p class="mt-2 text-body-secondary">正在載入您的電子票券…</p>
      </div>

      <div v-else-if="errorMessage" class="card-soft p-5 text-center" role="alert">
        <h2 class="h5 text-danger mb-2">電子票夾載入失敗</h2>
        <p class="text-body-secondary mb-3">{{ errorMessage }}</p>
        <button type="button" class="btn btn-primary" @click="loadTickets">重試</button>
      </div>

      <div v-else-if="tickets.length === 0" class="card-soft p-5 text-center">
        <h2 class="h4">目前還沒有任何票券</h2>
        <p class="text-body-secondary mb-3">逛逛最新現場活動，三步就能把票裝進手機裡！</p>
        <RouterLink class="btn btn-primary" :to="{ name: 'home' }">探索活動</RouterLink>
      </div>

      <template v-else>
        <div class="d-flex justify-content-center gap-2 mb-4">
          <button
            type="button"
            class="btn btn-sm"
            :class="activeTab === 'upcoming' ? 'btn-primary' : 'btn-outline-primary'"
            @click="activeTab = 'upcoming'"
          >
            即將到來
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :class="activeTab === 'ended' ? 'btn-primary' : 'btn-outline-primary'"
            @click="activeTab = 'ended'"
          >
            已結束
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :class="activeTab === 'all' ? 'btn-primary' : 'btn-outline-primary'"
            @click="activeTab = 'all'"
          >
            全部票券
          </button>
        </div>

        <div v-if="filteredTickets.length === 0" class="card-soft p-5 text-center">
          <h2 class="h5 mb-2">此分類目前沒有票券</h2>
          <p class="text-body-secondary mb-0">可切換上方「即將到來／已結束／全部票券」檢視</p>
        </div>

        <div v-else class="row g-4 justify-content-center">
          <div
            v-for="t in filteredTickets"
            :key="t.id || t.ticketCode"
            class="col-12 col-md-6 col-xl-4 d-flex"
          >
            <AdmitTicketCard
              class="w-100"
              has-band
              stamp-position="bottom-right"
              :faded="t.status === 'used' || isEventEnded(t)"
              :stamp-type="t.status === 'used' ? 'used' : isEventEnded(t) ? 'invalid' : 'valid'"
              :stamp-text="t.status === 'used' ? '已使用' : isEventEnded(t) ? '已結束' : '有效'"
              :stamp-icon="
                t.status === 'used'
                  ? 'bi-check2-all'
                  : isEventEnded(t)
                    ? 'bi-clock-history'
                    : 'bi-check-lg'
              "
            >
              <template #band>
                <div class="p-3">
                  <div class="d-flex gap-1 flex-wrap mb-1">
                    <span class="badge rounded-pill text-bg-warning">
                      {{ t.ticketTypeName || t.ticketType?.name || '電子入場票' }}
                    </span>
                    <span
                      class="badge rounded-pill"
                      :class="isEventEnded(t) ? 'text-bg-secondary' : 'text-bg-light text-dark'"
                    >
                      {{ isEventEnded(t) ? '活動已結束' : '即將到來' }}
                    </span>
                  </div>
                  <h2 class="h5 mb-1 text-light">{{ t.eventTitle || t.event?.title }}</h2>
                  <p class="small mb-1 opacity-75">{{ t.venue || t.event?.venue }}</p>
                  <p v-if="t.startAt || t.start_at" class="small mb-0 opacity-75">
                    {{ formatDate(t.startAt || t.start_at) }}
                  </p>
                </div>
              </template>

              <div class="p-4 text-center" style="padding-bottom: 5.5rem !important">
                <div class="bg-white p-3 rounded-4 d-inline-block border mb-3">
                  <img
                    v-if="qrMap[t.ticketCode || t.ticket_code]"
                    :src="qrMap[t.ticketCode || t.ticket_code]"
                    :alt="`入場 QR Code ${t.ticketCode || t.ticket_code}`"
                    width="170"
                    height="170"
                    :class="{ 'opacity-50': t.status === 'used' }"
                  />
                </div>
                <p class="num fw-bold fs-5 mb-1">{{ t.ticketCode || t.ticket_code }}</p>
                <p class="small text-body-secondary mb-3">
                  {{
                    t.status === 'used'
                      ? `已於 ${formatDate(t.usedAt || t.used_at)} 核銷入場`
                      : isEventEnded(t)
                        ? '此活動已結束，票券僅供留存檢視'
                        : '請勿將 QR Code 截圖外流，每張票限核銷一次'
                  }}
                </p>
              </div>
            </AdmitTicketCard>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>
