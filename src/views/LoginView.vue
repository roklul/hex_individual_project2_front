<script setup>
import { reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { getErrorMessage } from '@/api/http'
import { DEMO_ACCOUNTS, ROLES } from '@/constants'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const mode = ref(route.query.mode === 'register' ? 'register' : 'login')
const form = reactive({ name: '', email: '', password: '' })
const loading = ref(false)
const errorMessage = ref('')

watch(
  () => route.query.mode,
  (nextMode) => {
    mode.value = nextMode === 'register' ? 'register' : 'login'
    errorMessage.value = ''
  },
)

function fillDemo(type) {
  const acc = DEMO_ACCOUNTS[type]
  if (!acc) return
  mode.value = 'login'
  form.email = acc.email
  form.password = acc.password
  errorMessage.value = ''
}

function getSafeRedirect() {
  const raw = route.query.redirect
  if (typeof raw === 'string' && raw.startsWith('/') && !raw.startsWith('//')) {
    return raw
  }
  return null
}

function toggleMode() {
  mode.value = mode.value === 'login' ? 'register' : 'login'
  errorMessage.value = ''
}

async function submit() {
  loading.value = true
  errorMessage.value = ''
  try {
    let loggedUser = null
    if (mode.value === 'login') {
      loggedUser = await auth.login({ email: form.email.trim(), password: form.password })
    } else {
      const regData = await auth.register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      })
      loggedUser = regData?.user || null
      if (!auth.isLoggedIn) {
        loggedUser = await auth.login({ email: form.email.trim(), password: form.password })
      }
    }

    const safeRedirect = getSafeRedirect()
    const fallback =
      loggedUser?.role === ROLES.ORGANIZER ? { name: 'organizer' } : { name: 'home' }
    await router.push(safeRedirect || fallback)
  } catch (err) {
    errorMessage.value = getErrorMessage(
      err,
      mode.value === 'login' ? '帳號或密碼錯誤，或伺服器尚未啟動' : '註冊失敗，請確認欄位內容',
    )
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="container py-5" style="max-width: 32rem">
    <div class="card border-0 shadow-sm rounded-4 p-4 p-md-5">
      <div class="text-center mb-4">
        <h1 class="h3 fw-bold mb-2">
          {{ mode === 'login' ? '歡迎回到奇想售票' : '註冊購票會員' }}
        </h1>
        <p class="small text-body-secondary mb-0">
          {{
            mode === 'login'
              ? '無狀態 JWT 驗證，登入後即可搶票與開啟電子票夾'
              : '公開註冊將建立一般購票會員（主辦方帳號由系統預建）'
          }}
        </p>
      </div>

      <div v-if="mode === 'login'" class="p-3 rounded-4 bg-light border mb-4">
        <p class="small fw-bold mb-2">
          <i class="bi bi-lightning-charge-fill text-warning me-1"></i>Demo 快速體驗（一鍵帶入 Seed
          測試帳號）
        </p>
        <div class="d-flex flex-wrap gap-2">
          <button
            type="button"
            class="btn btn-outline-secondary btn-sm"
            @click="fillDemo('member')"
          >
            帶入購票會員
          </button>
          <button
            type="button"
            class="btn btn-outline-primary btn-sm"
            @click="fillDemo('organizer')"
          >
            帶入主辦方（後台＆驗票）
          </button>
        </div>
      </div>

      <div v-if="errorMessage" class="alert alert-danger py-2 small" role="alert">
        {{ errorMessage }}
      </div>

      <form class="vstack gap-3" @submit.prevent="submit">
        <div v-if="mode === 'register'">
          <label class="form-label" for="authName">顯示名稱</label>
          <input
            id="authName"
            v-model="form.name"
            class="form-control"
            type="text"
            required
            autocomplete="name"
            placeholder="王小明"
          />
        </div>

        <div>
          <label class="form-label" for="loginEmail">Email</label>
          <input
            id="loginEmail"
            v-model="form.email"
            class="form-control"
            type="email"
            required
            autocomplete="email"
            placeholder="name@example.com"
          />
        </div>

        <div>
          <label class="form-label" for="loginPassword">密碼</label>
          <input
            id="loginPassword"
            v-model="form.password"
            class="form-control"
            type="password"
            required
            minlength="8"
            :autocomplete="mode === 'login' ? 'current-password' : 'new-password'"
            placeholder="至少 8 碼英數"
          />
        </div>

        <button class="btn btn-primary btn-lg mt-2" type="submit" :disabled="loading">
          <span v-if="loading" class="spinner-border spinner-border-sm me-2"></span>
          {{ mode === 'login' ? '登入' : '完成註冊' }}
        </button>

        <button class="btn btn-outline-secondary" type="button" @click="toggleMode">
          {{ mode === 'login' ? '還沒有帳號？免費註冊會員' : '已經有帳號？返回登入' }}
        </button>
      </form>
    </div>
  </section>
</template>
