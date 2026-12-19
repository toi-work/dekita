<script setup>
import { ref, shallowRef, watch, onMounted, onUnmounted } from "vue";
import { useRoute, useRouter } from "vue-router";
import { pages } from "./router/pages";
import { key, read, defaults, locked } from "./libs/storage";
const router = useRouter();
const route = useRoute();
const config = shallowRef(null);
const error = ref("");
const board = ref(null);
function report(err) {
  error.value = "保存データを扱えませんでした。 " + err.message;
}
function refresh() {
  try {
    config.value = read(key) ?? config.value;
  } catch (err) {
    report(err);
  }
}
watch(() => route.name, () => {
  error.value = "";
  refresh();
});
async function save(draft) {
  try {
    await locked(() => {
      if (JSON.stringify(read(key)) !== JSON.stringify(config.value))
        throw Error("別の画面で設定が変わりました。設定を開き直してください。");
      localStorage.setItem(key, JSON.stringify(draft));
      router.push({ name: "home" });
    });
  } catch (err) {
    report(err);
  }
}
function sync() {
  if (route.name !== "settings") refresh();
}
onMounted(async () => {
  try {
    await locked(() => {
      const saved = read(key);
      config.value = saved ?? defaults();
      if (saved === null)
        localStorage.setItem(key, JSON.stringify(config.value));
    });
  } catch (err) {
    report(err);
  }
  window.addEventListener("storage", sync);
});
onUnmounted(() => window.removeEventListener("storage", sync));
</script>
<template>
  <header>
    <RouterLink class="brand" to="/" aria-label="dekita ホーム">
      <span class="brand-icon">
        <svg width="18.75" height="18.75" viewBox="0 0 24 24" fill="none"
          stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
          stroke-linejoin="round" aria-hidden="true">
          <path d="m5 12 4 4L19 6" />
        </svg>
      </span>
      <span>dekita<span class="brand-dot">.</span></span>
    </RouterLink>
    <button class="menu-toggle" popovertarget="navigation" aria-label="メニュー">
      <svg width="24" height="24" viewBox="0 0 30 30" fill="none"
        stroke="currentColor" stroke-width="2.5" stroke-linecap="round" aria-hidden="true">
        <path d="M2 5h26M2 15h26M2 25h26" />
      </svg>
    </button>
    <nav id="navigation" popover aria-label="画面">
      <button
        v-for="{ label, name } in pages"
        :key="name"
        :aria-current="route.name === name ? 'page' : null"
        :disabled="route.name === name"
        @click="$event.currentTarget.parentElement.hidePopover(); router.push({ name })"
      >
        {{ label }}
      </button>
      <button
        v-if="route.name === 'home' && config"
        @click="$event.currentTarget.parentElement.hidePopover(); board.openReset()"
      >今日のおしたくをやり直す</button>
    </nav>
  </header>
  <main v-if="config">
    <RouterView v-slot="{ Component }">
      <component
        :is="Component"
        ref="board"
        :config="config"
        v-on="route.name === 'settings'
          ? { save, cancel: () => router.push({ name: 'home' }) }
          : { error: report }"
      />
    </RouterView>
  </main>
  <p id="error" role="alert">{{ error }}</p>
</template>
