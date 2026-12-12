<script setup>
import BrandMark from './BrandMark.vue'

const year = new Date().getFullYear()
</script>

<template>
  <footer class="site-footer">
    <div class="container">
      <div class="row gy-4 gy-lg-5">
        <div class="col-lg-4">
          <RouterLink class="site-brand" :to="{ name: 'home' }">
            <BrandMark />
            <span class="site-brand-name">CarnivalTix</span>
            <span class="site-brand-sub">奇想售票平台</span>
          </RouterLink>
          <p class="site-footer-lead">搶票不超賣、票券直接長在手機裡。</p>
        </div>
        <div class="col-6 col-md-4 col-lg-2 offset-lg-2">
          <h2 class="site-footer-title">購票者</h2>
          <ul class="list-unstyled site-footer-links mb-0">
            <li><RouterLink :to="{ name: 'events' }">探索活動</RouterLink></li>
            <li><RouterLink :to="{ name: 'my-tickets' }">我的票夾</RouterLink></li>
          </ul>
        </div>
        <div class="col-6 col-md-4 col-lg-2">
          <h2 class="site-footer-title">主辦方</h2>
          <ul class="list-unstyled site-footer-links mb-0">
            <li><RouterLink :to="{ name: 'organizer' }">主辦方後台</RouterLink></li>
            <li><RouterLink :to="{ name: 'organizer-scan' }">掃碼驗票</RouterLink></li>
          </ul>
        </div>
      </div>
      <p class="site-footer-copy">© {{ year }} CarnivalTix 奇想售票平台｜六角學院單人專題</p>
    </div>
  </footer>
</template>
