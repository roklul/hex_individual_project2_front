<script setup>
import { ref } from 'vue'
import { QrcodeStream } from 'vue-qrcode-reader'
import { ticketApi } from '@/api'

// 手機後鏡頭需 HTTPS（localhost 例外），實機測試請用部署平台的 HTTPS Preview
const paused = ref(false)
const result = ref(null)
const errorMessage = ref('')

async function onDetect(detectedCodes) {
  const code = detectedCodes[0]?.rawValue
  if (!code) return
  paused.value = true
  errorMessage.value = ''
  result.value = null
  try {
    const { data } = await ticketApi.verify(code)
    result.value = data
  } catch (err) {
    const status = err.response?.status
    errorMessage.value =
      status === 409
        ? '這張票已經核銷過了'
        : status === 403
          ? '這張票不屬於你的活動'
          : status === 404
            ? '查無此票號'
            : '驗票失敗，請再試一次'
  }
}

function onCameraError(err) {
  errorMessage.value = `無法開啟相機：${err.name}`
}

function scanNext() {
  result.value = null
  errorMessage.value = ''
  paused.value = false
}
</script>

<template>
  <section class="container py-5" style="max-width: 32rem">
    <h1 class="h2 mb-4">掃碼驗票</h1>
    <div class="ratio ratio-1x1 mb-3 rounded-4 overflow-hidden">
      <QrcodeStream :paused="paused" @detect="onDetect" @error="onCameraError" />
    </div>
    <p v-if="result" class="text-success fw-bold">
      ✓ {{ result.eventTitle }}｜{{ result.ticketCode }} 驗票成功
    </p>
    <p v-if="errorMessage" class="text-danger fw-bold">✕ {{ errorMessage }}</p>
    <button v-if="paused" class="btn btn-primary" type="button" @click="scanNext">掃下一張</button>
  </section>
</template>
