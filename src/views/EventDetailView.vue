<script setup>
import { MAX_TICKETS_PER_ORDER } from '@/constants'

defineProps({
  id: { type: String, required: true },
})
</script>

<template>
  <section class="container py-5">
    <h1 class="h2 mb-3">活動詳情</h1>
    <p class="text-body-secondary">活動 ID：{{ id }}</p>
    <p class="text-body-secondary">
      票種與即時庫存、購票（每筆上限 {{ MAX_TICKETS_PER_ORDER }} 張，送出時帶
      Idempotency-Key）、評論與提問。
    </p>
  </section>
</template>
