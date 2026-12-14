<script setup>
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, Globe, Lock, MessageCircle, User } from '@lucide/vue';
import { computed, onMounted, reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import store from '../store.js';
import { useI18n } from '../i18n.js';
import LanguageSwitch from '../components/ui/LanguageSwitch.vue';
import AppearanceToggle from '../components/ui/AppearanceToggle.vue';
import { getStoredNativeServerOrigin, isCapacitorAndroid } from '../capacitor-platform.ts';
import { readLoginSubmission } from '../login-submission.ts';
import { loadAuthFonts } from '../auth-fonts.js';
import api from '../api.js';
import LoginVerification from '../components/LoginVerification.vue';

onMounted(loadAuthFonts);

const route = useRoute();
const router = useRouter();
const { t } = useI18n();
const loading = ref(false);
const error = ref('');
const verification = ref(null);
const showPassword = ref(false);
const form = reactive({
  serverOrigin: getStoredNativeServerOrigin(),
  username: '',
  password: ''
});
const registered = computed(() => route.query.registered === '1');
const siteIconUrl = computed(() => store.site.siteIconUrl || '');

async function submit(event) {
  if (loading.value) return;
  loading.value = true;
  error.value = '';
  try {
    // Android WebView 的自动填充不一定触发 input 事件，提交时以输入框当前值为准。
    const submitted = new FormData(event.currentTarget);
    const { serverOrigin, credentials } = readLoginSubmission(submitted);
    if (isCapacitorAndroid) {
      await store.configureNativeServer(serverOrigin);
    }
    const configuration = await api.loginVerification();
    if (configuration.enabled) credentials.turnstileToken = await verification.value.verify(configuration.siteKey);
    await store.login(credentials);
    router.push('/');
  } catch (currentError) {
    error.value = currentError.message.startsWith('turnstile_') ? t('verification.failed') : currentError.message === 'native_server_https_required'
      ? t('auth.serverHttpsRequired')
      : currentError.message === 'native_server_unavailable'
        ? t('auth.serverUnavailable')
        : currentError.message;
  } finally {
    loading.value = false;
  }
}
</script>

<template>
  <div class="login-page">
    <div class="ambient-orb ambient-orb--primary" aria-hidden="true"></div>
    <div class="ambient-orb ambient-orb--secondary" aria-hidden="true"></div>

    <div class="login-toolbar">
      <AppearanceToggle class="login-toolbar__toggle" :size="17" />
      <span class="login-toolbar__divider" aria-hidden="true"></span>
      <LanguageSwitch class="login-language-switch" />
    </div>

    <div class="login-card">
      <div class="title-group">
        <div class="brand-badge" aria-hidden="true">
          <img v-if="siteIconUrl" :src="siteIconUrl" alt="" class="brand-badge__img" />
          <MessageCircle v-else :size="26" :stroke-width="1.9" class="brand-badge__icon" />
        </div>
        <h1 class="welcome-text">{{ t('auth.welcomeBack') }}</h1>
        <h2 class="brand-name">{{ store.site.siteName }}</h2>
      </div>

      <p v-if="registered" class="status-banner status-banner--success">
        <CheckCircle2 :size="16" aria-hidden="true" />
        <span>{{ t('auth.registerSuccess') }}</span>
      </p>

      <form class="login-form" @submit.prevent="submit">
        <div v-if="isCapacitorAndroid" class="field-group">
          <Globe :size="18" class="field-icon" aria-hidden="true" />
          <input
            v-model.trim="form.serverOrigin"
            class="login-input"
            :placeholder="t('auth.serverOrigin')"
            autocomplete="url"
            inputmode="url"
            name="serverOrigin"
            required
            type="url"
          />
        </div>

        <div class="field-group">
          <User :size="18" class="field-icon" aria-hidden="true" />
          <input
            v-model.trim="form.username"
            class="login-input"
            :placeholder="t('auth.account')"
            autocomplete="username"
            name="username"
            required
            type="text"
          />
        </div>

        <div class="field-group">
          <Lock :size="18" class="field-icon" aria-hidden="true" />
          <input
            v-model="form.password"
            class="login-input login-input--with-toggle"
            :placeholder="t('auth.password')"
            autocomplete="current-password"
            name="password"
            required
            :type="showPassword ? 'text' : 'password'"
          />
          <button
            type="button"
            class="password-toggle"
            :aria-label="showPassword ? 'Hide password' : 'Show password'"
            :aria-pressed="showPassword"
            @click="showPassword = !showPassword"
          >
            <EyeOff v-if="showPassword" :size="18" aria-hidden="true" />
            <Eye v-else :size="18" aria-hidden="true" />
          </button>
        </div>

        <LoginVerification ref="verification" />

        <button class="login-btn" :disabled="loading" type="submit">
          <span v-if="loading" class="btn-spinner" aria-hidden="true"></span>
          <span>{{ loading ? t('auth.signingIn') : t('auth.signIn') }}</span>
          <ArrowRight v-if="!loading" :size="18" class="btn-arrow" aria-hidden="true" />
        </button>

        <p v-if="error" class="status-banner status-banner--error" role="alert">
          <AlertCircle :size="16" aria-hidden="true" />
          <span>{{ error }}</span>
        </p>
      </form>
    </div>
  </div>
</template>

<style scoped>
.login-page {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 18px;
  background-color: var(--auth-canvas, #f5f7fb);
  position: relative;
  overflow: hidden;
  isolation: isolate;
}

.login-page::before {
  content: '';
  position: fixed;
  inset: 0;
  z-index: -2;
  background: var(--auth-tide, linear-gradient(145deg, #f3f7fc 0%, #e4eef9 45%, #edf4fb 100%));
  pointer-events: none;
}

.ambient-orb {
  position: fixed;
  border-radius: 999px;
  filter: blur(76px);
  opacity: 0.55;
  pointer-events: none;
  z-index: -1;
}

.ambient-orb--primary {
  width: min(56vw, 440px);
  height: min(56vw, 440px);
  top: -10%;
  left: -8%;
  background: radial-gradient(circle, rgba(var(--site-brand-rgb, 91, 141, 191), 0.34) 0%, transparent 72%);
  animation: orbFloatA 14s ease-in-out infinite alternate;
}

.ambient-orb--secondary {
  width: min(60vw, 480px);
  height: min(60vw, 480px);
  right: -10%;
  bottom: -14%;
  background: radial-gradient(circle, rgba(var(--site-secondary-rgb, 130, 180, 230), 0.42) 0%, transparent 72%);
  animation: orbFloatB 16s ease-in-out infinite alternate;
}

@keyframes orbFloatA {
  0% { transform: translate(0, 0) scale(1); }
  100% { transform: translate(36px, 28px) scale(1.08); }
}

@keyframes orbFloatB {
  0% { transform: translate(0, 0) scale(1); }
  100% { transform: translate(-32px, -24px) scale(1.06); }
}

.login-toolbar {
  position: absolute;
  top: max(18px, env(safe-area-inset-top));
  right: max(18px, env(safe-area-inset-right));
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px 4px 6px;
  border-radius: 999px;
  background: var(--auth-card-bg, rgba(255, 255, 255, 0.58));
  border: 1px solid var(--auth-card-border, rgba(255, 255, 255, 0.78));
  backdrop-filter: blur(18px) saturate(150%);
  -webkit-backdrop-filter: blur(18px) saturate(150%);
  box-shadow: 0 8px 24px rgba(var(--site-brand-rgb, 91, 141, 191), 0.12);
  color: var(--auth-ink, #2c4a6e);
}

.login-toolbar__toggle {
  color: var(--auth-ink, #2c4a6e);
}

.login-toolbar__divider {
  width: 1px;
  height: 16px;
  background: currentColor;
  opacity: 0.18;
  margin-right: 2px;
}

.login-language-switch {
  color: var(--auth-ink, #2c4a6e);
}

.login-card {
  width: 100%;
  max-width: 412px;
  padding: 40px 34px 36px;
  border-radius: 28px;
  background: var(--auth-card-bg, rgba(255, 255, 255, 0.62));
  border: 1px solid var(--auth-card-border, rgba(255, 255, 255, 0.82));
  backdrop-filter: blur(26px) saturate(165%);
  -webkit-backdrop-filter: blur(26px) saturate(165%);
  box-shadow:
    0 24px 60px rgba(var(--site-brand-rgb, 91, 141, 191), 0.16),
    0 4px 16px rgba(15, 23, 42, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.24);
  display: flex;
  flex-direction: column;
  align-items: center;
  position: relative;
  z-index: 1;
  animation: cardEnter 0.65s cubic-bezier(0.16, 1, 0.3, 1) forwards;
}

@keyframes cardEnter {
  0% {
    opacity: 0;
    transform: translateY(18px) scale(0.98);
  }
  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.title-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  margin-bottom: 28px;
}

.brand-badge {
  width: 58px;
  height: 58px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
  background: var(--site-avatar, linear-gradient(135deg, #e5f0fc, #d4e6fa));
  border: 1px solid rgba(255, 255, 255, 0.9);
  box-shadow:
    0 10px 24px rgba(var(--site-brand-rgb, 91, 141, 191), 0.18),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  overflow: hidden;
}

.brand-badge__img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.brand-badge__icon {
  color: var(--auth-brand, #5b8dbf);
}

.welcome-text {
  font-family: 'Dancing Script', 'PingFang SC', 'Microsoft YaHei', cursive, sans-serif;
  font-size: 36px;
  font-weight: 700;
  line-height: 1.2;
  color: var(--auth-ink, #2c4a6e);
  margin: 0 0 6px;
  letter-spacing: 1px;
}

.brand-name {
  font-family: 'Great Vibes', 'PingFang SC', 'Microsoft YaHei', serif;
  font-size: 24px;
  font-weight: 500;
  line-height: 1.3;
  color: var(--auth-brand, #5b8dbf);
  margin: 0;
  letter-spacing: 2px;
  opacity: 0.92;
}

.login-form {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.field-group {
  position: relative;
  display: flex;
  align-items: center;
  width: 100%;
  border-radius: 14px;
  background: var(--auth-input-bg, rgba(255, 255, 255, 0.74));
  border: 1px solid rgba(var(--site-brand-rgb, 91, 141, 191), 0.24);
  box-shadow: inset 0 1px 2px rgba(15, 23, 42, 0.03);
  transition:
    border-color 0.2s ease,
    background-color 0.2s ease,
    box-shadow 0.2s ease,
    transform 0.2s ease;
}

.field-group:hover {
  border-color: rgba(var(--site-brand-rgb, 91, 141, 191), 0.42);
  background: var(--auth-input-hover, rgba(255, 255, 255, 0.86));
}

.field-group:focus-within {
  border-color: var(--auth-brand, #5b8dbf);
  background: var(--auth-input-focus, rgba(255, 255, 255, 0.95));
  box-shadow:
    0 0 0 4px rgba(var(--site-brand-rgb, 91, 141, 191), 0.18),
    0 6px 16px rgba(var(--site-brand-rgb, 91, 141, 191), 0.1);
}

.field-icon {
  position: absolute;
  left: 15px;
  color: var(--auth-muted, #6c7f96);
  pointer-events: none;
  transition: color 0.2s ease;
  flex-shrink: 0;
}

.field-group:focus-within .field-icon {
  color: var(--auth-brand, #5b8dbf);
}

.login-input {
  width: 100%;
  height: 50px;
  padding: 0 16px 0 44px;
  border: none;
  border-radius: 14px;
  background: transparent;
  font-size: 15px;
  font-weight: 500;
  color: var(--auth-ink, #2c4a6e);
  outline: none;
  caret-color: var(--auth-brand, #5b8dbf);
}

.login-input--with-toggle {
  padding-right: 46px;
}

.login-input::placeholder {
  color: var(--auth-muted, #7f91a6);
  font-weight: 400;
  opacity: 0.85;
}

.login-input:-webkit-autofill,
.login-input:-webkit-autofill:hover,
.login-input:-webkit-autofill:focus {
  -webkit-text-fill-color: var(--auth-ink, #2c4a6e);
  -webkit-box-shadow: 0 0 0 1000px var(--auth-input-focus, rgba(255, 255, 255, 0.92)) inset;
  box-shadow: 0 0 0 1000px var(--auth-input-focus, rgba(255, 255, 255, 0.92)) inset;
  transition: background-color 5000s ease-in-out 0s;
}

.password-toggle {
  position: absolute;
  right: 8px;
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--auth-muted, #6c7f96);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: color 0.2s ease, background-color 0.2s ease;
}

.password-toggle:hover {
  color: var(--auth-brand, #5b8dbf);
  background: rgba(var(--site-brand-rgb, 91, 141, 191), 0.1);
}

.login-btn {
  width: 100%;
  height: 50px;
  margin-top: 8px;
  padding: 0 20px;
  border-radius: 14px;
  border: 1px solid var(--site-action-border, rgba(91, 141, 191, 0.28));
  background: var(--site-action-bg, linear-gradient(125deg, #4b82ba 0%, #6ba1d6 100%));
  color: var(--site-on-action, #ffffff);
  font-size: 16px;
  font-weight: 600;
  letter-spacing: 2px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  cursor: pointer;
  box-shadow:
    0 10px 24px rgba(var(--site-brand-rgb, 91, 141, 191), 0.22),
    inset 0 1px 0 rgba(255, 255, 255, 0.55);
  transition:
    transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1),
    box-shadow 0.22s ease,
    filter 0.2s ease,
    opacity 0.2s ease;
}

.login-btn:hover:not(:disabled) {
  background: var(--site-action-hover, linear-gradient(125deg, #3e74ac 0%, #5b93cb 100%));
  transform: translateY(-1.5px);
  box-shadow:
    0 14px 28px rgba(var(--site-brand-rgb, 91, 141, 191), 0.28),
    inset 0 1px 0 rgba(255, 255, 255, 0.65);
}

.login-btn:active:not(:disabled) {
  background: var(--site-action-pressed, linear-gradient(125deg, #36689b 0%, #4f85bc 100%));
  transform: translateY(0);
}

.login-btn:disabled {
  opacity: 0.62;
  cursor: not-allowed;
}

.btn-arrow {
  transition: transform 0.2s ease;
}

.login-btn:hover:not(:disabled) .btn-arrow {
  transform: translateX(3px);
}

.btn-spinner {
  width: 16px;
  height: 16px;
  border-radius: 50%;
  border: 2px solid currentColor;
  border-top-color: transparent;
  animation: spin 0.75s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.status-banner {
  width: 100%;
  margin: 0;
  padding: 10px 14px;
  border-radius: 12px;
  font-size: 13px;
  line-height: 1.45;
  display: flex;
  align-items: center;
  gap: 8px;
}

.status-banner--success {
  margin-bottom: 16px;
  color: #2f7254;
  background: rgba(74, 141, 110, 0.12);
  border: 1px solid rgba(74, 141, 110, 0.24);
}

.status-banner--error {
  margin-top: 2px;
  color: #b43c38;
  background: rgba(217, 83, 79, 0.1);
  border: 1px solid rgba(217, 83, 79, 0.24);
}

@media (max-width: 480px) {
  .login-card {
    padding: 32px 22px 28px;
    border-radius: 24px;
  }

  .welcome-text {
    font-size: 30px;
  }

  .brand-name {
    font-size: 21px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .ambient-orb,
  .login-card,
  .btn-spinner {
    animation: none;
  }

  .field-group,
  .login-btn,
  .btn-arrow,
  .password-toggle {
    transition: none;
  }

  .login-btn:hover:not(:disabled) {
    transform: none;
  }
}
</style>
