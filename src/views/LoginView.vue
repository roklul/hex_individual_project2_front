<script setup>
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

const form = reactive({ email: '', password: '' })
const loading = ref(false)
const errorMessage = ref('')

async function submit() {
  loading.value = true
  errorMessage.value = ''
  try {
    const user = await auth.login(form)
    const fallback = user.role === 'organizer' ? { name: 'organizer' } : { name: 'home' }
    router.push(route.query.redirect || fallback)
  } catch {
    errorMessage.value = '帳號或密碼錯誤，或伺服器尚未啟動'
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="container py-5" style="max-width: 28rem">
    <h1 class="h2 mb-4">登入</h1>
    <form class="vstack gap-3" @submit.prevent="submit">
      <div>
        <label class="form-label" for="loginEmail">Email</label>
        <input
          id="loginEmail"
          v-model="form.email"
          class="form-control"
          type="email"
          required
          autocomplete="email"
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
          autocomplete="current-password"
        />
      </div>
      <p v-if="errorMessage" class="text-danger mb-0">{{ errorMessage }}</p>
      <button class="btn btn-primary" type="submit" :disabled="loading">
        {{ loading ? '登入中…' : '登入' }}
      </button>
      <p class="mb-0 small">
        還沒有帳號？<RouterLink :to="{ name: 'register' }">註冊新帳號</RouterLink>
      </p>
    </form>
  </section>
</template>
