<script setup>
import { computed } from "vue";
import TaskTimer from "./TaskTimer.vue";
const props = defineProps(["tasks", "person", "done", "time", "timers", "now"]);
const emit = defineEmits(["toggle"]);
const remaining = computed(() => props.tasks.filter((t) => !props.done[t.id]));
const current = computed(() => remaining.value[0]);
const timer = computed(() => props.timers[current.value?.id]);
const lastDone = computed(() =>
  props.tasks.reduce((latest, task) => {
    const stamp = props.done[task.id];
    return stamp && (!latest || stamp > props.done[latest.id]) ? task : latest;
  }, null),
);
</script>
<template>
  <article class="card">
    <div class="head person-header">
      <h2>{{ person.name }}</h2>
      <button
        v-if="current && !timer"
        class="start-list"
        :aria-label="person.name + 'のおしたくをはじめる'"
        @click="emit('toggle', person.id, current.id, 'start')"
      >▶ はじめる</button>
      <b>{{ tasks.length - remaining.length }} / {{ tasks.length }}</b>
    </div>
    <div class="focus">
      <div v-if="current">
        <div class="activity">
          <div>
            <small>{{ timer ? "いま やること" : "さいしょに やること" }}</small>
            <h3>{{ current.name }}</h3>
          </div>
          <TaskTimer :timer="timer" :now="now" :task="current" :mode="person.mode" />
        </div>
        <button v-if="timer" class="primary" @click="emit('toggle', person.id, current.id, 'complete')">
          ✓　できた！
        </button>
      </div>
      <h3 v-else-if="tasks.length">ぜんぶ できた！</h3>
      <template v-else>やることはまだありません</template>
    </div>
    <ol class="tasks" aria-label="おしたくのじゅんばん">
      <li
        v-for="t in tasks"
        :key="t.id"
        class="task"
        :class="{ done: done[t.id], current: t === current }"
        :aria-current="t === current ? 'step' : null"
      >
        <span class="status">
          <span v-if="done[t.id]" aria-label="できた" role="img">✓</span>
          <span v-else-if="t === current" class="now">▶ いま</span>
          <span v-else-if="t === remaining[1]" class="next">→ つぎ</span>
        </span>
        <span class="task-name">{{ t.name }}</span>
        <small v-if="timer && !done[t.id] && t !== current && time >= t.start">
          はじめるじかん
        </small>
      </li>
    </ol>
    <button
      v-if="lastDone"
      class="undo"
      @click="emit('toggle', person.id, lastDone.id, 'undo')"
    >↶「{{ lastDone.name }}」をとりけす</button>
  </article>
</template>
<style scoped>
.person-header { min-height: 48px; margin-bottom: 8px; }
.person-header h2 { margin: 0; }
.person-header b { margin-left: auto; }
.start-list {
  min-height: 48px;
  padding: 8px 16px;
  background: var(--brand-blue);
  color: white;
  font-size: 1.1rem;
}
.tasks { list-style: none; margin: 10px 0 0; padding: 0; }
.task {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px;
  min-height: 56px;
  font-weight: 700;
  font-size: 1.15rem;
}
.task + .task { border-top: 1px solid #e3e8f3; }
.status { flex: 0 0 66px; text-align: center; }
.now, .next {
  display: block;
  border-radius: 20px;
  padding: 5px 0;
  font-size: .94rem;
}
.now { background: var(--brand-blue); color: white; }
.next { background: #ffdf89; color: #51400e; }
.current { color: #2545a5; }
.done { color: var(--muted); }
.done .task-name { text-decoration: line-through; }
.task small { margin-left: auto; color: var(--muted); flex-shrink: 0; }
.undo { min-height: 44px; border: 0; font-size: .9rem; color: var(--muted); }
@media (max-width: 850px) {
  .task { flex-wrap: wrap; gap: 4px 8px; }
  .task small { font-size: .8rem; }
}
</style>
