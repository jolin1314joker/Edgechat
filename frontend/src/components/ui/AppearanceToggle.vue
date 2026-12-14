<script setup>
import { Moon, Sun } from '@lucide/vue';
import { computed } from 'vue';
import { useAppearanceMode } from '../../appearance-mode.ts';
import { useI18n } from '../../i18n.js';

defineProps({
  size: {
    type: Number,
    default: 18
  }
});

const { appearance, toggleAppearanceMode } = useAppearanceMode();
const { t } = useI18n();
const isDark = computed(() => appearance.value === 'dark');
const label = computed(() => (isDark.value ? t('theme.switchToLight') : t('theme.switchToDark')));
</script>

<template>
  <button
    type="button"
    class="appearance-toggle"
    :title="label"
    :aria-label="label"
    :aria-pressed="isDark"
    @click="toggleAppearanceMode"
  >
    <Sun v-if="isDark" :size="size" aria-hidden="true" />
    <Moon v-else :size="size" aria-hidden="true" />
  </button>
</template>

<style scoped>
.appearance-toggle {
  width: 34px;
  height: 34px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 999px;
  background: transparent;
  color: inherit;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background-color 0.2s ease, color 0.2s ease, transform 0.2s ease;
}

.appearance-toggle:hover {
  background: rgba(var(--site-brand-rgb, 91, 141, 191), 0.14);
  transform: scale(1.06);
}

.appearance-toggle:active {
  transform: scale(0.96);
}
</style>
