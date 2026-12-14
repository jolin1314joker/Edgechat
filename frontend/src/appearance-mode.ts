import { ref } from 'vue';

export type AppearanceMode = 'light' | 'dark';

const STORAGE_KEY = 'edgechat:appearance';
const appearance = ref<AppearanceMode>('light');

function detectInitialAppearance(): AppearanceMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors in private contexts.
  }
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function applyAppearanceMode(mode: AppearanceMode, root = document.documentElement) {
  appearance.value = mode;
  root.dataset.appearance = mode;
}

export function initAppearanceMode(): AppearanceMode {
  const mode = detectInitialAppearance();
  applyAppearanceMode(mode);
  return mode;
}

export function toggleAppearanceMode(): AppearanceMode {
  const next: AppearanceMode = appearance.value === 'dark' ? 'light' : 'dark';
  applyAppearanceMode(next);
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage write errors.
  }
  return next;
}

export function useAppearanceMode() {
  return {
    appearance,
    toggleAppearanceMode
  };
}
