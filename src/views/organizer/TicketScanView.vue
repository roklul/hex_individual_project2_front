<script setup>
import { computed, onMounted, ref } from 'vue'
import { QrcodeStream, setZXingModuleOverrides } from 'vue-qrcode-reader'
import { organizerApi, ticketApi } from '@/api'
import { getErrorMessage } from '@/api/http'
import { isEventEnded } from '@/utils/eventStatus'
import { formatTaipeiDateTime } from '@/utils/taipeiTime'

// 改載入專案內打包的 zxing_reader.wasm，避免現場連不到外部 CDN
setZXingModuleOverrides({
  locateFile: (path, prefix) =>
    path.endsWith('.wasm') ? '/wasm/zxing_reader.wasm' : `${prefix}${path}`,
})

// 手機後鏡頭需 HTTPS（localhost 例外），實機測試請用部署平台的 HTTPS Preview
const paused = ref(false)
const verifying = ref(false)
const manualCode = ref('')
const cameraError = ref('')
const scanResult = ref(null) // { ok: boolean, message: string, data?: object }

const events = ref([])
const loadingEvents = ref(true)
const eventsError = ref('')
const selectedEventId = ref('')

// 草稿還沒賣票；已下架但未結束的活動仍可驗票；已結束的排在最後且不能選
const eventOptions = computed(() =>
  events.value
    .filter((ev) => ev.status !== 'draft')
    .map((ev) => ({
      id: ev.id,
      ended: isEventEnded(ev),
      startAt: ev.startAt,
      label: `${ev.title}（${formatTaipeiDateTime(ev.startAt)}）`,
    }))
    .sort((a, b) => a.ended - b.ended || new Date(a.startAt) - new Date(b.startAt)),
)

const FALLBACK_MESSAGES = Object.freeze({
  TICKET_EVENT_MISMATCH: '此票券不屬於本活動',
  TICKET_ALREADY_USED: '此票券已核銷使用',
  EVENT_ENDED: '活動已結束，無法驗票',
  403: '非本主辦方活動票券',
  404: '查無此票號',
  409: '此票券無法核銷',
})

async function loadEvents() {
  loadingEvents.value = true
  eventsError.value = ''
  try {
    const res = await organizerApi.events()
    events.value = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
  } catch (err) {
    eventsError.value = getErrorMessage(err, '無法載入活動列表，請稍後再試')
  } finally {
    loadingEvents.value = false
  }
}

async function verifyTicket(rawCode) {
  const code = String(rawCode || '')
    .trim()
    .toUpperCase()
  if (!code || !selectedEventId.value || verifying.value) return
  verifying.value = true
  paused.value = true
  scanResult.value = null
  try {
    const res = await ticketApi.verify(code, selectedEventId.value)
    const data = res?.data || res
    scanResult.value = {
      ok: true,
      message: '驗票成功，已完成入場核銷',
      data,
    }
    manualCode.value = ''
  } catch (err) {
    const fallback =
      FALLBACK_MESSAGES[err?.response?.data?.code] ||
      FALLBACK_MESSAGES[err?.response?.status] ||
      '驗票失敗，請再試一次'
    scanResult.value = {
      ok: false,
      message: getErrorMessage(err, fallback),
    }
  } finally {
    verifying.value = false
  }
}

async function onDetect(detectedCodes) {
  const code = detectedCodes?.[0]?.rawValue
  if (!code) return
  await verifyTicket(code)
}

function onCameraError(err) {
  cameraError.value = `無法開啟相機（${err?.name || 'Error'}），請改用下方手動輸入票號`
}

function scanNext() {
  scanResult.value = null
  paused.value = false
}

onMounted(loadEvents)
</script>

<template>
  <section class="section-tight">
    <div class="container" style="max-width: 34rem">
      <div class="text-center mb-4">
        <h1 class="mb-2"><span class="sticker">掃碼驗票</span></h1>
        <p class="text-body-secondary mb-0">先選擇活動，再掃描票券 QR Code 或手動輸入票號</p>
      </div>

      <div class="card-soft p-4 mb-4">
        <label class="form-label fw-bold" for="scanEvent">驗票活動</label>
        <div v-if="eventsError" class="alert alert-danger py-2 small mb-0" role="alert">
          {{ eventsError }}
          <button type="button" class="btn btn-link btn-sm p-0 ms-2" @click="loadEvents">
            重試
          </button>
        </div>
        <select
          v-else
          id="scanEvent"
          v-model="selectedEventId"
          class="form-select"
          :disabled="loadingEvents || verifying"
          @change="scanNext"
        >
          <option value="" disabled>
            {{ loadingEvents ? '載入活動中…' : '請選擇活動' }}
          </option>
          <option v-for="ev in eventOptions" :key="ev.id" :value="ev.id" :disabled="ev.ended">
            {{ ev.ended ? '【已結束】' : '' }}{{ ev.label }}
          </option>
        </select>
        <p
          v-if="!loadingEvents && !eventsError && eventOptions.length === 0"
          class="form-text mb-0"
        >
          目前沒有可驗票的活動
        </p>
      </div>

      <div v-if="selectedEventId" class="card-soft p-4 mb-4">
        <div class="ratio ratio-1x1 mb-3 rounded-4 overflow-hidden bg-dark">
          <QrcodeStream :paused="paused" @detect="onDetect" @error="onCameraError" />
        </div>
        <p v-if="cameraError" class="small text-danger mb-2">{{ cameraError }}</p>
        <div v-if="paused" class="d-grid">
          <button class="btn btn-primary" type="button" :disabled="verifying" @click="scanNext">
            繼續掃下一張
          </button>
        </div>
      </div>

      <form class="card-soft p-4 mb-4" @submit.prevent="verifyTicket(manualCode)">
        <label class="form-label fw-bold" for="manualCode">手動輸入票號</label>
        <div class="input-group">
          <input
            id="manualCode"
            v-model="manualCode"
            class="form-control"
            placeholder="CTIX-XXXX-XXXX"
            :disabled="verifying || !selectedEventId"
          />
          <button
            class="btn btn-outline-primary"
            type="submit"
            :disabled="verifying || !selectedEventId || !manualCode.trim()"
          >
            {{ verifying ? '核銷中…' : '核銷' }}
          </button>
        </div>
      </form>

      <div
        v-if="scanResult"
        class="p-4 rounded-4 text-center text-white"
        :class="scanResult.ok ? 'bg-success' : 'bg-danger'"
        role="status"
      >
        <div class="mb-3 d-flex justify-content-center">
          <span
            class="stamp stamp-lg on-color"
            :class="scanResult.ok ? 'is-success' : 'is-invalid'"
            aria-hidden="true"
            style="position: static; transform: rotate(-6deg)"
          >
            <i class="bi" :class="scanResult.ok ? 'bi-check-lg' : 'bi-x-lg'"></i>
            <span class="stamp-text">{{ scanResult.ok ? '驗票成功' : '無效票券' }}</span>
          </span>
        </div>
        <p class="fs-5 fw-bold mb-1">{{ scanResult.message }}</p>
        <p v-if="scanResult.data?.eventTitle" class="small mb-1 opacity-75">
          {{ scanResult.data.eventTitle }}
        </p>
        <p v-if="scanResult.data?.ticketTypeName" class="fs-5 mb-1">
          票種：{{ scanResult.data.ticketTypeName }}
        </p>
        <p v-if="scanResult.data?.ticketCode" class="mb-0 num">{{ scanResult.data.ticketCode }}</p>
      </div>
    </div>
  </section>
</template>
