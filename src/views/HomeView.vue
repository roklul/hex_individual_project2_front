<template>
  <section class="container py-5">
    <div class="p-4 p-lg-5 text-center mx-auto" style="max-width: 40rem">
      <h1 class="display-6 mb-3">歡迎來到 CarnivalTix</h1>
      <p class="mb-4">
        Vue 3 + Vite + Bootstrap 5.3 + Sass 前端骨架已就緒，樣式沿用 06 嘉年華主題。
      </p>
      <RouterLink class="btn btn-primary" :to="{ name: 'events' }">探索活動</RouterLink>
    </div>
  </section>
</template>
