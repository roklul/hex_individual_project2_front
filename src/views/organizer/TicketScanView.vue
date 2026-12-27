<script setup>
import { ref } from 'vue'
import { QrcodeStream, setZXingModuleOverrides } from 'vue-qrcode-reader'
import { ticketApi } from '@/api'
import { getErrorMessage } from '@/api/http'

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

async function verifyTicket(rawCode) {
  const code = String(rawCode || '')
    .trim()
    .toUpperCase()
  if (!code || verifying.value) return
  verifying.value = true
  paused.value = true
  scanResult.value = null
  try {
    const res = await ticketApi.verify(code)
    const data = res?.data || res
    scanResult.value = {
      ok: true,
      message: '驗票成功，已完成入場核銷',
      data,
    }
    manualCode.value = ''
  } catch (err) {
    const status = err?.response?.status
    const fallback =
      status === 409
        ? '此票券已核銷使用'
        : status === 403
          ? '非本主辦方活動票券'
          : status === 404
            ? '查無此票號'
            : '驗票失敗，請再試一次'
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
</script>

<template>
  <section class="section-tight">
    <div class="container" style="max-width: 34rem">
      <div class="text-center mb-4">
        <h1 class="mb-2"><span class="sticker">掃碼驗票</span></h1>
        <p class="text-body-secondary mb-0">掃描會員票夾 QR Code，或手動輸入票號核銷</p>
      </div>

      <div class="card-soft p-4 mb-4">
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
            :disabled="verifying"
          />
          <button
            class="btn btn-outline-primary"
            type="submit"
            :disabled="verifying || !manualCode.trim()"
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
        <p v-if="scanResult.data?.ticketCode" class="mb-0 num">{{ scanResult.data.ticketCode }}</p>
      </div>
    </div>
  </section>
</template>
