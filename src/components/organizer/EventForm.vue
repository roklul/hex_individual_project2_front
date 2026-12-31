<script setup>
import { computed, reactive, ref, watch } from 'vue'
import { fromTaipeiDateTimeLocal, toTaipeiDateTimeLocal } from '@/utils/taipeiTime'

const props = defineProps({
  initialEvent: { type: Object, default: null },
  submitting: { type: Boolean, default: false },
  submitError: { type: String, default: '' },
})

const emit = defineEmits(['submit', 'cancel', 'request-close'])

function makeEmptyTier() {
  return {
    _key: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    id: undefined,
    name: '',
    price: 0,
    totalStock: 0,
    soldCount: 0,
  }
}

const form = reactive({
  title: '',
  description: '',
  category: '',
  city: '',
  venue: '',
  coverUrl: '',
  startAt: '',
  endAt: '',
  saleEndAt: '',
  ticketTypes: [makeEmptyTier()],
})

const fieldErrors = ref({})
const tierErrors = ref([])
const confirmCloseOpen = ref(false)

const isPublishedEditing = computed(
  () => props.initialEvent?.status === 'published' || props.initialEvent?.status === 'sold_out',
)
const isClosedEditing = computed(() => props.initialEvent?.status === 'closed')

watch(
  () => props.initialEvent,
  (ev) => {
    confirmCloseOpen.value = false
    fieldErrors.value = {}
    tierErrors.value = []
    if (!ev) {
      form.title = ''
      form.description = ''
      form.category = ''
      form.city = ''
      form.venue = ''
      form.coverUrl = ''
      form.startAt = ''
      form.endAt = ''
      form.saleEndAt = ''
      form.ticketTypes = [makeEmptyTier()]
      return
    }
    form.title = ev.title || ''
    form.description = ev.description || ''
    form.category = ev.category || ''
    form.city = ev.city || ''
    form.venue = ev.venue || ''
    form.coverUrl = ev.coverUrl || ''
    form.startAt = toTaipeiDateTimeLocal(ev.startAt)
    form.endAt = toTaipeiDateTimeLocal(ev.endAt)
    form.saleEndAt = toTaipeiDateTimeLocal(ev.saleEndAt)
    form.ticketTypes =
      Array.isArray(ev.ticketTypes) && ev.ticketTypes.length > 0
        ? ev.ticketTypes.map((t) => ({
            _key: t.id,
            id: t.id,
            name: t.name || '',
            price: Number(t.price ?? 0),
            totalStock: Number(t.totalStock ?? 0),
            soldCount: Math.max(0, Number(t.totalStock ?? 0) - Number(t.remainingStock ?? 0)),
          }))
        : [makeEmptyTier()]
  },
  { immediate: true },
)

function addTier() {
  form.ticketTypes.push(makeEmptyTier())
}

function removeTier(index) {
  const tier = form.ticketTypes[index]
  if (!tier || tier.soldCount > 0) return
  form.ticketTypes.splice(index, 1)
}

function isNonNegInt(val) {
  return val !== '' && val !== null && Number.isInteger(Number(val)) && Number(val) >= 0
}

function validate(targetStatus) {
  const errors = {}
  const tErrors = form.ticketTypes.map(() => ({}))
  const requireAll = targetStatus === 'published' || targetStatus === 'closed'

  const title = form.title.trim()
  const description = form.description.trim()
  const category = form.category.trim()
  const city = form.city.trim()
  const venue = form.venue.trim()
  const coverUrl = form.coverUrl.trim()

  if (!title) errors.title = '請填寫活動名稱'
  else if (title.length > 120) errors.title = '活動名稱不可超過 120 字'

  if (requireAll && !description) errors.description = '上架時活動介紹為必填'

  if (requireAll && !category) errors.category = '上架時活動類型為必填'
  else if (category.length > 40) errors.category = '活動類型不可超過 40 字'

  if (requireAll && !city) errors.city = '上架時城市為必填'
  else if (city.length > 20) errors.city = '城市不可超過 20 字'

  if (requireAll && !venue) errors.venue = '上架時場地為必填'
  else if (venue.length > 200) errors.venue = '場地不可超過 200 字'

  if (coverUrl.length > 500) errors.coverUrl = '封面圖片網址不可超過 500 字'

  const startIso = fromTaipeiDateTimeLocal(form.startAt)
  const endIso = fromTaipeiDateTimeLocal(form.endAt)
  const saleEndIso = fromTaipeiDateTimeLocal(form.saleEndAt)

  if (requireAll && !startIso) errors.startAt = '上架時開始時間為必填'
  if (requireAll && !endIso) errors.endAt = '上架時結束時間為必填'
  if (startIso && endIso && new Date(endIso).getTime() <= new Date(startIso).getTime()) {
    errors.endAt = '結束時間必須晚於開始時間'
  }
  if (saleEndIso && endIso && new Date(saleEndIso).getTime() > new Date(endIso).getTime()) {
    errors.saleEndAt = '停售時間不可晚於結束時間'
  }

  if (requireAll && form.ticketTypes.length === 0) {
    errors.ticketTypes = '上架時至少需要一個票種'
  }

  let totalSum = 0
  form.ticketTypes.forEach((t, idx) => {
    const tName = String(t.name || '').trim()
    if (requireAll && !tName) {
      tErrors[idx].name = '票種名稱為必填'
    } else if (tName.length > 80) {
      tErrors[idx].name = '票種名稱不可超過 80 字'
    }

    if (!isNonNegInt(t.price)) {
      tErrors[idx].price = '票價須為 0 以上整數'
    }
    if (!isNonNegInt(t.totalStock)) {
      tErrors[idx].totalStock = '總張數須為 0 以上整數'
    } else {
      const stockNum = Number(t.totalStock)
      if (stockNum < t.soldCount) {
        tErrors[idx].totalStock = `總張數不得低於已售 ${t.soldCount} 張`
      }
      totalSum += stockNum
    }
  })

  if (requireAll && form.ticketTypes.length > 0 && totalSum < 1 && !errors.ticketTypes) {
    errors.ticketTypes = '上架時總張數至少須為 1 張'
  }

  fieldErrors.value = errors
  tierErrors.value = tErrors

  const hasFieldError = Object.keys(errors).length > 0
  const hasTierError = tErrors.some((te) => Object.keys(te).length > 0)
  return !hasFieldError && !hasTierError
}

function handleSave(targetStatus) {
  if (props.submitting) return
  if (!validate(targetStatus)) return

  const startIso = fromTaipeiDateTimeLocal(form.startAt)
  const endIso = fromTaipeiDateTimeLocal(form.endAt)
  const saleEndIso = fromTaipeiDateTimeLocal(form.saleEndAt)

  const tiersToSubmit = form.ticketTypes
    .filter((t) => {
      if (targetStatus !== 'draft') return true
      const isBlankNew =
        !t.id && !String(t.name || '').trim() && Number(t.price) === 0 && Number(t.totalStock) === 0
      return !isBlankNew
    })
    .map((t) => {
      const item = {
        name: String(t.name || '').trim(),
        price: Number(t.price),
        totalStock: Number(t.totalStock),
      }
      if (t.id) item.id = t.id
      return item
    })

  const payload = {
    title: form.title.trim(),
    description: form.description.trim(),
    category: form.category.trim(),
    city: form.city.trim(),
    venue: form.venue.trim(),
    coverUrl: form.coverUrl.trim(),
    startAt: startIso || null,
    endAt: endIso || null,
    saleEndAt: saleEndIso || null,
    status: targetStatus,
    ticketTypes: tiersToSubmit,
  }

  emit('submit', payload)
}
</script>

<template>
  <form class="card-soft p-4 p-md-5" novalidate @submit.prevent>
    <div class="d-flex justify-content-between align-items-center mb-4">
      <h2 class="h4 mb-0">
        {{ initialEvent ? '編輯活動' : '建立新活動' }}
      </h2>
      <button
        type="button"
        class="btn btn-outline-secondary btn-sm"
        :disabled="submitting"
        @click="emit('cancel')"
      >
        返回列表
      </button>
    </div>

    <div v-if="submitError" class="alert alert-danger py-2 small" role="alert">
      {{ submitError }}
    </div>

    <div class="row g-3">
      <div class="col-12">
        <label class="form-label fw-bold" for="evTitle">活動名稱（120 字內）</label>
        <input id="evTitle" v-model="form.title" class="form-control" maxlength="120" />
        <div v-if="fieldErrors.title" class="invalid-feedback d-block">
          {{ fieldErrors.title }}
        </div>
      </div>

      <div class="col-12 col-md-6">
        <label class="form-label fw-bold" for="evCategory">活動類型（40 字內）</label>
        <input
          id="evCategory"
          v-model="form.category"
          class="form-control"
          list="evCategoryOptions"
          maxlength="40"
          placeholder="例如：音樂演出"
        />
        <datalist id="evCategoryOptions">
          <option value="音樂演出" />
          <option value="劇場與演出" />
          <option value="市集與選物" />
          <option value="講座與工作坊" />
        </datalist>
        <div v-if="fieldErrors.category" class="invalid-feedback d-block">
          {{ fieldErrors.category }}
        </div>
      </div>

      <div class="col-12 col-md-6">
        <label class="form-label fw-bold" for="evCity">城市（20 字內）</label>
        <input
          id="evCity"
          v-model="form.city"
          class="form-control"
          list="evCityOptions"
          maxlength="20"
          placeholder="例如：台北"
        />
        <datalist id="evCityOptions">
          <option value="台北" />
          <option value="新北" />
          <option value="台中" />
          <option value="台南" />
          <option value="高雄" />
          <option value="線上" />
        </datalist>
        <div v-if="fieldErrors.city" class="invalid-feedback d-block">
          {{ fieldErrors.city }}
        </div>
      </div>

      <div class="col-12">
        <label class="form-label fw-bold" for="evVenue">場地（200 字內）</label>
        <input id="evVenue" v-model="form.venue" class="form-control" maxlength="200" />
        <div v-if="fieldErrors.venue" class="invalid-feedback d-block">
          {{ fieldErrors.venue }}
        </div>
      </div>

      <div class="col-12 col-md-6">
        <label class="form-label fw-bold" for="evStartAt">開始時間（台北時間）</label>
        <input id="evStartAt" v-model="form.startAt" type="datetime-local" class="form-control" />
        <div v-if="fieldErrors.startAt" class="invalid-feedback d-block">
          {{ fieldErrors.startAt }}
        </div>
      </div>

      <div class="col-12 col-md-6">
        <label class="form-label fw-bold" for="evEndAt">結束時間（台北時間）</label>
        <input id="evEndAt" v-model="form.endAt" type="datetime-local" class="form-control" />
        <div v-if="fieldErrors.endAt" class="invalid-feedback d-block">
          {{ fieldErrors.endAt }}
        </div>
      </div>

      <div class="col-12 col-md-6">
        <label class="form-label fw-bold" for="evSaleEndAt">停售時間（選填，台北時間）</label>
        <input
          id="evSaleEndAt"
          v-model="form.saleEndAt"
          type="datetime-local"
          class="form-control"
          aria-describedby="evSaleEndAtHelp"
        />
        <div id="evSaleEndAtHelp" class="form-text">留空就賣到活動結束</div>
        <div v-if="fieldErrors.saleEndAt" class="invalid-feedback d-block">
          {{ fieldErrors.saleEndAt }}
        </div>
      </div>

      <div class="col-12">
        <label class="form-label fw-bold" for="evCoverUrl">封面圖片網址（選填，500 字內）</label>
        <input
          id="evCoverUrl"
          v-model="form.coverUrl"
          class="form-control"
          maxlength="500"
          placeholder="未填寫將使用預設活動圖片"
        />
        <div v-if="fieldErrors.coverUrl" class="invalid-feedback d-block">
          {{ fieldErrors.coverUrl }}
        </div>
      </div>

      <div class="col-12">
        <label class="form-label fw-bold" for="evDescription">活動介紹</label>
        <textarea id="evDescription" v-model="form.description" rows="4" class="form-control" />
        <div v-if="fieldErrors.description" class="invalid-feedback d-block">
          {{ fieldErrors.description }}
        </div>
      </div>
    </div>

    <hr class="my-4" />

    <div class="d-flex justify-content-between align-items-center mb-3">
      <h3 class="h5 mb-0">票種設定</h3>
      <button type="button" class="btn btn-outline-primary btn-sm" @click="addTier">
        + 新增票種
      </button>
    </div>

    <div v-if="fieldErrors.ticketTypes" class="alert alert-danger py-2 small">
      {{ fieldErrors.ticketTypes }}
    </div>

    <div class="d-flex flex-column gap-3 mb-4">
      <div
        v-for="(tier, idx) in form.ticketTypes"
        :key="tier._key"
        class="p-3 rounded-4 border bg-light"
      >
        <div class="row g-2 align-items-start">
          <div class="col-12 col-md-5">
            <label class="form-label small fw-bold" :for="`tierName-${idx}`">票種名稱</label>
            <input
              :id="`tierName-${idx}`"
              v-model="tier.name"
              class="form-control form-control-sm"
              maxlength="80"
              placeholder="例如：早鳥搖滾票"
            />
            <div v-if="tierErrors[idx]?.name" class="invalid-feedback d-block">
              {{ tierErrors[idx].name }}
            </div>
          </div>

          <div class="col-6 col-md-3">
            <label class="form-label small fw-bold" :for="`tierPrice-${idx}`">票價 (NT$)</label>
            <input
              :id="`tierPrice-${idx}`"
              v-model.number="tier.price"
              type="number"
              min="0"
              step="1"
              class="form-control form-control-sm"
            />
            <div v-if="tierErrors[idx]?.price" class="invalid-feedback d-block">
              {{ tierErrors[idx].price }}
            </div>
          </div>

          <div class="col-6 col-md-2">
            <label class="form-label small fw-bold" :for="`tierStock-${idx}`">總張數</label>
            <input
              :id="`tierStock-${idx}`"
              v-model.number="tier.totalStock"
              type="number"
              min="0"
              step="1"
              class="form-control form-control-sm"
            />
            <div v-if="tier.id" class="form-text small">已售 {{ tier.soldCount }} 張</div>
            <div v-if="tierErrors[idx]?.totalStock" class="invalid-feedback d-block">
              {{ tierErrors[idx].totalStock }}
            </div>
          </div>

          <div class="col-12 col-md-2 d-flex align-items-end justify-content-md-end pt-md-4">
            <button
              type="button"
              class="btn btn-outline-danger btn-sm"
              :disabled="tier.soldCount > 0 || submitting"
              :title="tier.soldCount > 0 ? '已售出的票種不能刪除' : '刪除此票種'"
              @click="removeTier(idx)"
            >
              刪除
            </button>
          </div>
        </div>
      </div>
    </div>

    <div
      v-if="confirmCloseOpen"
      class="alert alert-warning d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3"
      role="dialog"
      aria-label="確認下架活動"
    >
      <span class="small fw-bold">確認要下架此活動嗎？下架後前台將停止接受新購票。</span>
      <div class="d-flex gap-2">
        <button
          type="button"
          class="btn btn-danger btn-sm"
          :disabled="submitting"
          @click="emit('request-close', initialEvent)"
        >
          確認下架
        </button>
        <button
          type="button"
          class="btn btn-outline-secondary btn-sm"
          :disabled="submitting"
          @click="confirmCloseOpen = false"
        >
          取消
        </button>
      </div>
    </div>

    <div class="d-flex flex-wrap gap-2 justify-content-end">
      <template v-if="isPublishedEditing">
        <button
          type="button"
          class="btn btn-outline-danger"
          :disabled="submitting"
          @click="confirmCloseOpen = true"
        >
          下架
        </button>
        <button
          type="button"
          class="btn btn-primary"
          :disabled="submitting"
          @click="handleSave('published')"
        >
          {{ submitting ? '儲存中…' : '儲存變更' }}
        </button>
      </template>

      <template v-else-if="isClosedEditing">
        <button
          type="button"
          class="btn btn-outline-primary"
          :disabled="submitting"
          @click="handleSave('closed')"
        >
          {{ submitting ? '儲存中…' : '儲存變更' }}
        </button>
        <button
          type="button"
          class="btn btn-primary"
          :disabled="submitting"
          @click="handleSave('published')"
        >
          {{ submitting ? '處理中…' : '上架' }}
        </button>
      </template>

      <template v-else>
        <button
          type="button"
          class="btn btn-outline-primary"
          :disabled="submitting"
          @click="handleSave('draft')"
        >
          {{ submitting ? '處理中…' : '儲存草稿' }}
        </button>
        <button
          type="button"
          class="btn btn-primary"
          :disabled="submitting"
          @click="handleSave('published')"
        >
          {{ submitting ? '處理中…' : '上架' }}
        </button>
      </template>
    </div>
  </form>
</template>
