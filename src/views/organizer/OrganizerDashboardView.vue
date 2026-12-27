<script setup>
import { onMounted, ref } from 'vue'
import { organizerApi } from '@/api'
import { getErrorMessage } from '@/api/http'
import { formatTaipeiDateTime } from '@/utils/taipeiTime'
import EventForm from '@/components/organizer/EventForm.vue'

const STATUS_LABELS = Object.freeze({
  draft: { text: '草稿', badge: 'text-bg-secondary' },
  published: { text: '已上架', badge: 'text-bg-success' },
  sold_out: { text: '已售罄', badge: 'text-bg-danger' },
  closed: { text: '已下架', badge: 'text-bg-dark' },
})

const events = ref([])
const loading = ref(true)
const errorMessage = ref('')
const actionError = ref('')

const mode = ref('list') // 'list' | 'create' | 'edit'
const editingEvent = ref(null)
const loadingDetail = ref(false)
const submitting = ref(false)
const submitError = ref('')

const closingTarget = ref(null) // 頁面內確認下架對話框目標

function getStatusInfo(status) {
  return STATUS_LABELS[status] || { text: status || '未知', badge: 'text-bg-light border' }
}

function getStockStats(ev) {
  const tiers = ev.ticketTypes || []
  const total = tiers.reduce((acc, t) => acc + Number(t.totalStock || 0), 0)
  const sold = tiers.reduce(
    (acc, t) => acc + Math.max(0, Number(t.totalStock || 0) - Number(t.remainingStock ?? 0)),
    0,
  )
  return { sold, total }
}

async function loadEvents() {
  loading.value = true
  errorMessage.value = ''
  try {
    const res = await organizerApi.events()
    events.value = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : []
  } catch (err) {
    events.value = []
    errorMessage.value = getErrorMessage(err, '無法載入主辦方活動列表，請稍後再試')
  } finally {
    loading.value = false
  }
}

function startCreate() {
  editingEvent.value = null
  submitError.value = ''
  actionError.value = ''
  mode.value = 'create'
}

async function startEdit(ev) {
  loadingDetail.value = true
  actionError.value = ''
  submitError.value = ''
  try {
    const res = await organizerApi.eventDetail(ev.id)
    editingEvent.value = res?.data || res
    mode.value = 'edit'
  } catch (err) {
    actionError.value = getErrorMessage(err, '無法取得活動最新資料')
  } finally {
    loadingDetail.value = false
  }
}

async function handleFormSubmit(payload) {
  submitting.value = true
  submitError.value = ''
  try {
    if (mode.value === 'create') {
      await organizerApi.createEvent(payload)
    } else if (editingEvent.value?.id) {
      await organizerApi.updateEvent(editingEvent.value.id, payload)
    }
    mode.value = 'list'
    editingEvent.value = null
    await loadEvents()
  } catch (err) {
    submitError.value = getErrorMessage(err, '儲存活動失敗，請檢查欄位內容')
  } finally {
    submitting.value = false
  }
}

async function handlePublishFromList(ev) {
  submitting.value = true
  actionError.value = ''
  try {
    await organizerApi.updateEvent(ev.id, { status: 'published' })
    await loadEvents()
  } catch (err) {
    actionError.value = getErrorMessage(err, '活動上架失敗，請確認必填資料與票種已完整填寫')
  } finally {
    submitting.value = false
  }
}

async function confirmCloseEvent(ev) {
  const target = ev || closingTarget.value
  if (!target) return
  submitting.value = true
  actionError.value = ''
  submitError.value = ''
  try {
    await organizerApi.updateEvent(target.id, { status: 'closed' })
    closingTarget.value = null
    mode.value = 'list'
    editingEvent.value = null
    await loadEvents()
  } catch (err) {
    const msg = getErrorMessage(err, '活動下架失敗')
    if (mode.value === 'list') actionError.value = msg
    else submitError.value = msg
  } finally {
    submitting.value = false
  }
}

onMounted(loadEvents)
</script>

<template>
  <section class="section-tight">
    <div class="container">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div>
          <h1 class="mb-1"><span class="sticker">主辦方活動管理</span></h1>
          <p class="text-body-secondary mb-0">建立活動、調整票種庫存與控制上架狀態</p>
        </div>
        <div class="d-flex gap-2">
          <RouterLink class="btn btn-outline-primary" :to="{ name: 'organizer-scan' }">
            <i class="bi bi-qr-code-scan me-1"></i>掃碼驗票
          </RouterLink>
          <button
            v-if="mode === 'list'"
            type="button"
            class="btn btn-primary"
            :disabled="loadingDetail"
            @click="startCreate"
          >
            + 建立活動
          </button>
        </div>
      </div>

      <EventForm
        v-if="mode === 'create' || mode === 'edit'"
        :initial-event="editingEvent"
        :submitting="submitting"
        :submit-error="submitError"
        @submit="handleFormSubmit"
        @cancel="((mode = 'list'), (editingEvent = null))"
        @request-close="confirmCloseEvent"
      />

      <template v-else>
        <div v-if="actionError" class="alert alert-danger py-2 small mb-3" role="alert">
          {{ actionError }}
        </div>

        <div
          v-if="closingTarget"
          class="alert alert-warning d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4"
          role="dialog"
          aria-label="確認下架活動"
        >
          <span>
            確定要下架「<strong>{{ closingTarget.title }}</strong
            >」嗎？下架後前台將停止接受新購買。
          </span>
          <div class="d-flex gap-2">
            <button
              type="button"
              class="btn btn-danger btn-sm"
              :disabled="submitting"
              @click="confirmCloseEvent(closingTarget)"
            >
              確認下架
            </button>
            <button
              type="button"
              class="btn btn-outline-secondary btn-sm"
              :disabled="submitting"
              @click="closingTarget = null"
            >
              取消
            </button>
          </div>
        </div>

        <div v-if="loading" class="text-center py-5">
          <div class="spinner-border text-primary" role="status"></div>
          <p class="mt-2 text-body-secondary">正在載入您的活動…</p>
        </div>

        <div v-else-if="errorMessage" class="card-soft p-5 text-center" role="alert">
          <h2 class="h5 text-danger mb-2">活動列表載入失敗</h2>
          <p class="text-body-secondary mb-3">{{ errorMessage }}</p>
          <button type="button" class="btn btn-primary" @click="loadEvents">重試</button>
        </div>

        <div v-else-if="events.length === 0" class="card-soft p-5 text-center">
          <h2 class="h4 mb-2">目前還沒有建立任何活動</h2>
          <p class="text-body-secondary mb-3">立即建立第一個活動草稿並設定票種！</p>
          <button type="button" class="btn btn-primary" @click="startCreate">+ 建立活動</button>
        </div>

        <div v-else class="d-flex flex-column gap-3">
          <div v-for="ev in events" :key="ev.id" class="card-soft p-3 p-md-4">
            <div class="d-flex flex-column flex-md-row justify-content-between gap-3">
              <div>
                <div class="d-flex align-items-center gap-2 mb-2 flex-wrap">
                  <span class="badge rounded-pill" :class="getStatusInfo(ev.status).badge">
                    {{ getStatusInfo(ev.status).text }}
                  </span>
                  <h2 class="h5 mb-0 fw-bold">{{ ev.title }}</h2>
                </div>
                <div class="small text-body-secondary d-flex flex-wrap gap-3">
                  <span>
                    <i class="bi bi-calendar-event me-1"></i
                    >{{ formatTaipeiDateTime(ev.startAt) || '未設定時間' }}
                  </span>
                  <span>
                    <i class="bi bi-ticket-perforated me-1"></i>已售 {{ getStockStats(ev).sold }} ／
                    {{ getStockStats(ev).total }} 張
                  </span>
                </div>
              </div>

              <div class="d-flex flex-wrap align-items-center gap-2">
                <button
                  type="button"
                  class="btn btn-outline-primary btn-sm"
                  :disabled="submitting || loadingDetail"
                  @click="startEdit(ev)"
                >
                  編輯
                </button>
                <button
                  v-if="ev.status === 'draft' || ev.status === 'closed'"
                  type="button"
                  class="btn btn-success btn-sm"
                  :disabled="submitting"
                  @click="handlePublishFromList(ev)"
                >
                  上架
                </button>
                <button
                  v-if="ev.status === 'published' || ev.status === 'sold_out'"
                  type="button"
                  class="btn btn-outline-danger btn-sm"
                  :disabled="submitting"
                  @click="closingTarget = ev"
                >
                  下架
                </button>
              </div>
            </div>
          </div>
        </div>
      </template>
    </div>
  </section>
</template>
