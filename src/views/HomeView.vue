<script setup>
import { onMounted, ref } from 'vue'
import { eventApi } from '@/api'
import { getErrorMessage } from '@/api/http'
import { isSaleEnded } from '@/utils/eventStatus'
import AdmitTicketCard from '@/components/common/AdmitTicketCard.vue'

const events = ref([])
const loading = ref(true)
const errorMessage = ref('')

async function fetchEvents() {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await eventApi.list()
    events.value = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
  } catch (err) {
    events.value = []
    errorMessage.value = getErrorMessage(err, '無法載入活動列表，請稍後再試')
  } finally {
    loading.value = false
  }
}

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

function isSoldOut(ev) {
  if (ev.status === 'sold_out') return true
  if (ev.remainingTotal === undefined || ev.remainingTotal === null) return false
  return Number(ev.remainingTotal) <= 0
}

// 不能購買時的標示；空字串代表還能買
function unavailableLabel(ev) {
  if (isSoldOut(ev)) return '已售罄'
  if (isSaleEnded(ev)) return '已停售'
  return ''
}

function formatMinPrice(ev) {
  const raw = ev.minPrice ?? ev.price
  if (raw === undefined || raw === null || Number.isNaN(Number(raw))) return null
  return Number(raw).toLocaleString()
}

onMounted(fetchEvents)
</script>

<template>
  <div>
    <!-- 頁首看板（奶油黃帶 .section-butter） -->
    <section class="section-tight section-butter text-center">
      <div class="container">
        <p class="small fw-bold text-uppercase mb-2">CarnivalTix · 奇想售票平台</p>
        <h1 class="mb-3"><span class="sticker">好的現場，不應該錯過</span></h1>
        <p class="page-lead mx-auto mb-0" style="max-width: 640px">
          不用登入就能查看場次與剩餘票數，購票後電子票券立即放進票夾！
        </p>
      </div>
    </section>

    <!-- 活動列表 -->
    <section class="section-tight">
      <div class="container">
        <div class="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
          <h2 class="h3 mb-0"><span class="marker">熱門現場活動</span></h2>
          <span v-if="!loading && !errorMessage" class="small text-body-secondary">
            共 {{ events.length }} 場活動
          </span>
        </div>

        <div v-if="loading" class="text-center py-5">
          <div class="spinner-border text-primary" role="status"></div>
          <p class="mt-2 text-body-secondary">正在載入活動列表…</p>
        </div>

        <div v-else-if="errorMessage" class="card-soft p-5 text-center" role="alert">
          <h3 class="h5 text-danger mb-2">活動列表載入失敗</h3>
          <p class="text-body-secondary mb-3">{{ errorMessage }}</p>
          <button type="button" class="btn btn-primary" @click="fetchEvents">重試</button>
        </div>

        <div v-else-if="events.length === 0" class="card-soft p-5 text-center">
          <h3 class="h4">目前尚無公開活動</h3>
          <p class="text-body-secondary mb-0">請稍後再回來看看最新場次！</p>
        </div>

        <div v-else class="row g-4">
          <div v-for="ev in events" :key="ev.id" class="col-12 col-md-6 col-xl-4 d-flex">
            <AdmitTicketCard
              class="w-100"
              :faded="!!unavailableLabel(ev)"
              stamp-position="top-right"
              :stamp-type="unavailableLabel(ev) ? 'expired' : ''"
              :stamp-text="unavailableLabel(ev)"
              stamp-icon="bi-slash-circle"
            >
              <div class="p-3 d-flex flex-column h-100">
                <div class="img-frame ratio-16x9 mb-3 overflow-hidden">
                  <img
                    :src="ev.coverUrl || ev.cover_url || '/images/hero-live-crowd.jpg'"
                    :alt="ev.title"
                    class="w-100 h-100 object-fit-cover"
                  />
                </div>

                <div class="d-flex flex-wrap gap-2 mb-2">
                  <span class="badge rounded-pill text-bg-secondary">
                    {{ ev.category || '現場活動' }}
                  </span>
                  <span class="badge rounded-pill text-bg-light border">
                    {{ ev.city || '台灣' }}
                  </span>
                  <span v-if="unavailableLabel(ev)" class="badge rounded-pill text-bg-danger">
                    {{ unavailableLabel(ev) }}
                  </span>
                  <span v-else class="badge rounded-pill text-bg-success">熱賣中</span>
                </div>

                <h3 class="h5 fw-bold mb-2">{{ ev.title }}</h3>

                <ul class="list-unstyled small text-body-secondary mb-3">
                  <li>
                    <i class="bi bi-calendar-event me-1"></i
                    >{{ formatDate(ev.startAt || ev.start_at) }}
                  </li>
                  <li><i class="bi bi-geo-alt me-1"></i>{{ ev.venue }}</li>
                </ul>

                <hr class="admit-divider my-2" />

                <div class="mt-auto pt-2 d-flex justify-content-between align-items-center">
                  <div>
                    <template v-if="formatMinPrice(ev) !== null">
                      <span class="small text-body-secondary d-block">票價起</span>
                      <strong class="price fs-5 text-primary">
                        NT$ {{ formatMinPrice(ev) }}
                      </strong>
                    </template>
                    <span v-else class="small text-body-secondary">依票種定價</span>
                  </div>
                  <RouterLink
                    class="btn btn-sm"
                    :class="unavailableLabel(ev) ? 'btn-outline-secondary' : 'btn-primary'"
                    :to="{ name: 'event-detail', params: { id: ev.id } }"
                  >
                    {{ unavailableLabel(ev) ? '查看詳情' : '立即選票' }}
                  </RouterLink>
                </div>
              </div>
            </AdmitTicketCard>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
