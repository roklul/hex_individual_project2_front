<script setup>
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import BrandMark from './BrandMark.vue'

const auth = useAuthStore()
const router = useRouter()

function logout() {
  auth.logout()
  router.push({ name: 'home' })
}
</script>

<template>
  <header class="site-header">
    <nav class="navbar navbar-expand-lg" aria-label="主要導覽">
      <div class="container">
        <RouterLink class="navbar-brand site-brand" :to="{ name: 'home' }">
          <BrandMark />
          <span class="site-brand-name">CarnivalTix</span>
          <span class="site-brand-sub">奇想售票平台</span>
        </RouterLink>

        <div class="d-flex d-lg-none align-items-center gap-2 ms-auto">
          <button
            class="btn btn-icon site-icon-btn navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#siteNav"
            aria-controls="siteNav"
            aria-expanded="false"
            aria-label="開啟選單"
          >
            <i class="bi bi-list" aria-hidden="true"></i>
          </button>
        </div>

        <div id="siteNav" class="collapse navbar-collapse">
          <div class="site-menu-panel">
            <ul class="navbar-nav site-nav">
              <li class="nav-item">
                <RouterLink class="nav-link" :to="{ name: 'home' }" exact-active-class="active"
                  >首頁</RouterLink
                >
              </li>
              <li class="nav-item">
                <RouterLink class="nav-link" :to="{ name: 'events' }">活動列表</RouterLink>
              </li>
              <li v-if="auth.isLoggedIn && !auth.isOrganizer" class="nav-item">
                <RouterLink class="nav-link" :to="{ name: 'my-tickets' }">我的票夾</RouterLink>
              </li>
              <template v-if="auth.isOrganizer">
                <li class="nav-item">
                  <RouterLink
                    class="nav-link"
                    :to="{ name: 'organizer' }"
                    exact-active-class="active"
                    >主辦方後台</RouterLink
                  >
                </li>
                <li class="nav-item">
                  <RouterLink class="nav-link" :to="{ name: 'organizer-scan' }"
                    >掃碼驗票</RouterLink
                  >
                </li>
              </template>
            </ul>
            <div class="site-header-actions">
              <template v-if="auth.isLoggedIn">
                <span class="small">{{ auth.user?.name }}</span>
                <button class="btn btn-text" type="button" @click="logout">登出</button>
              </template>
              <template v-else>
                <RouterLink class="btn btn-text site-login" :to="{ name: 'login' }"
                  >登入</RouterLink
                >
                <RouterLink class="btn btn-primary btn-sm" :to="{ name: 'register' }"
                  >註冊</RouterLink
                >
              </template>
            </div>
          </div>
        </div>
      </div>
    </nav>

    <!-- 遮陽棚：紅白條紋的扇形下緣（裝飾） -->
    <div class="site-awning" aria-hidden="true"></div>
  </header>
</template>
