<script setup>
import { computed } from "vue";
const props = defineProps(["timer", "now", "task", "mode"]);
const end = computed(() => Date.parse(props.timer.endsAt));
const left = computed(() => Math.max(0, end.value - Math.max(props.now.getTime(), Date.parse(props.timer.startedAt))));
const fraction = computed(() => {
  if (!props.timer) return 1;
  const total = end.value - Date.parse(props.timer.startedAt);
  return total > 0 ? Math.min(1, left.value / total) : 0;
});
</script>
<template>
  <div class="dial" role="timer">
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="49" fill="#dce4f6" />
      <circle cx="50" cy="50" r="24.5" fill="none" stroke-width="49"
        transform="rotate(-90 50 50)" pathLength="100"
        :stroke="fraction <= 0.2 ? '#efb348' : 'var(--brand-blue)'"
        :stroke-dasharray="fraction * 100 + ' 100'" />
      <circle cx="50" cy="50" r="35" fill="white" />
    </svg>
    <div v-if="!timer">
      <template v-if="mode === 'deadline'"><strong>{{ task.end }}</strong>まで</template>
      <template v-else>
        <span><b>{{ task.duration }}</b> ふん</span>
        <span v-if="mode === 'combined'">{{ task.end }}まで</span>
      </template>
    </div>
    <div v-else-if="left"><span>あと</span><span><b>{{ Math.ceil(left / 60000) }}</b> ふん</span></div>
    <div v-else>じかんだよ</div>
  </div>
</template>
<style scoped>
.dial { position: relative; width: clamp(96px, 13vw, 124px); }
svg { display: block; width: 100%; }
.dial div {
  position: absolute;
  inset: 0;
  display: grid;
  place-content: center;
  text-align: center;
  font-size: .8rem;
  font-weight: 700;
  line-height: 1.1;
}
.dial b { font-size: 1.45rem; }
</style>
