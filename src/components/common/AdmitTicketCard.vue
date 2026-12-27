<script setup>
defineProps({
  flat: { type: Boolean, default: false },
  small: { type: Boolean, default: false },
  hasBand: { type: Boolean, default: false },
  faded: { type: Boolean, default: false },
  stampType: {
    type: String,
    default: '', // '', 'valid', 'success', 'used', 'expired', 'cancelled', 'invalid'
  },
  stampText: { type: String, default: '' },
  stampIcon: { type: String, default: 'bi-check-lg' },
  stampPosition: {
    type: String,
    default: 'bottom-right', // 'bottom-right' | 'top-right'
  },
})
</script>

<template>
  <article class="admit position-relative" :class="{ 'is-flat': flat, 'is-sm': small }">
    <div class="admit-paper" :class="{ 'has-band': hasBand, 'is-faded': faded }">
      <div v-if="hasBand" class="admit-band">
        <slot name="band" />
      </div>
      <div v-if="hasBand" class="admit-body">
        <slot />
      </div>
      <slot v-else />
    </div>

    <span
      v-if="stampType && stampText"
      class="stamp"
      :class="`is-${stampType}`"
      aria-hidden="true"
      :style="
        stampPosition === 'top-right'
          ? {
              right: '1rem',
              top: '1rem',
              pointerEvents: 'none',
              backgroundColor: 'rgba(255, 255, 255, 0.94)',
              borderRadius: '50%',
              mixBlendMode: 'normal',
              boxShadow: '0 2px 10px rgba(0, 0, 0, 0.18)',
            }
          : {
              right: '1rem',
              bottom: '1rem',
              pointerEvents: 'none',
            }
      "
    >
      <i class="bi" :class="stampIcon"></i>
      <span class="stamp-text">{{ stampText }}</span>
    </span>
  </article>
</template>
