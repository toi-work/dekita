<script setup>
import { updateProgress } from "../libs/timer";
import { computed, ref, watch, onUnmounted } from "vue";
import {
  clock,
  minutes,
  localDay,
  read,
  dayKey,
  snapshot,
  locked,
  tone,
  key,
} from "../libs/storage";
import PersonCard from "../components/PersonCard.vue";
const props = defineProps(["config"]);
const emit = defineEmits(["error"]);
const selectionKey = "dekita.selectedList.v1";
const selectedId = ref("");
try {
  selectedId.value = localStorage.getItem(selectionKey);
} catch (err) {
  emit("error", err);
}
const now = ref(new Date());
const timer = setInterval(() => (now.value = new Date()), 1000);
onUnmounted(() => clearInterval(timer));
const date = computed(() => localDay(now.value));
const time = computed(() => clock(now.value));
const list = computed(() =>
  props.config.lists.find((item) => item.id === selectedId.value) ??
  props.config.lists[0],
);
function selectList(id) {
  selectedId.value = id;
  try {
    localStorage.setItem(selectionKey, id);
  } catch (err) {
    emit("error", err);
  }
}
const people = computed(() =>
  props.config.people.filter((p) => list.value.people.includes(p.id)),
);
const progress = ref({});
watch(
  [date, list, () => props.config],
  () => {
    try {
      progress.value = read(dayKey(date.value, list.value)) ?? {};
    } catch (err) {
      progress.value = {};
      emit("error", err);
    }
  },
  { immediate: true },
);
const resetDialog = ref(null);
const selectedIds = ref([]);
const resetDay = ref("");
function hasProgress(record, id) {
  return Object.keys(record.checks?.[id] ?? {}).length > 0 ||
    Object.keys(record.timers?.[id] ?? {}).length > 0;
}
const candidates = computed(() => {
  const users = new Map();
  for (const entry of [progress.value, ...(progress.value.revisions ?? [])]) {
    for (const person of entry.people ?? []) {
      if (hasProgress(entry, person.id) && !users.has(person.id)) {
        users.set(person.id, person);
      }
    }
  }
  return [...users.values()];
});
const selected = computed(() =>
  candidates.value.filter(p => selectedIds.value.includes(p.id)),
);
const allSelected = computed({
  get: () => selected.value.length === candidates.value.length,
  set: checked => {
    selectedIds.value = checked ? candidates.value.map(p => p.id) : [];
  },
});
function clearPeople(entry, ids) {
  for (const id of ids) {
    delete entry.checks[id];
    if (entry.timers) delete entry.timers[id];
  }
  entry.people = entry.people.filter(p => !ids.has(p.id));
  return entry.people.some(p => hasProgress(entry, p.id));
}
function openReset() {
  now.value = new Date();
  resetDay.value = date.value;
  selectedIds.value = [];
  resetDialog.value.showModal();
}
defineExpose({ openReset });

async function reset() {
  const ids = new Set(selected.value.map(p => p.id));
  if (!ids.size) return;
  const displayed = list.value.id;
  const day = resetDay.value;
  resetDialog.value.close();
  try {
    await locked(() => {
      const moment = new Date();
      if (day !== localDay(moment) || displayed !== list.value.id) return;
      const storageKey = dayKey(day, list.value);
      const record = read(storageKey);
      if (!record) return;
      const active = clearPeople(record, ids);
      record.revisions = (record.revisions ?? []).filter(entry => clearPeople(entry, ids));
      if (active || record.revisions.length) {
        localStorage.setItem(storageKey, JSON.stringify(record));
        progress.value = record;
      } else {
        localStorage.removeItem(storageKey);
        progress.value = {};
      }
    });
  } catch (err) {
    emit("error", err);
  }
}

async function toggle(person, task, action) {
  const displayed = list.value.id,
    day = date.value;
  try {
    await locked(() => {
      const config = read(key),
        moment = new Date(),
        plan = config.lists.find((item) => item.id === displayed);
      if (
        localDay(moment) !== day ||
        !plan ||
        list.value.id !== displayed ||
        !plan.people.includes(person) ||
        !plan.tasks.some((t) => t.id === task && (!t.who || t.who === person))
      )
        return;
      const storageKey = dayKey(day, plan);
      const latest = snapshot(day, plan, config);
      const record = read(storageKey) ?? latest;
      if (
        JSON.stringify([record.list, record.people]) !==
        JSON.stringify([latest.list, latest.people])
      ) {
        if (record.people.some(p => hasProgress(record, p.id))) (record.revisions ??= []).push({
          at: moment.toISOString(),
          list: record.list,
          people: record.people,
          checks: structuredClone(record.checks),
          timers: structuredClone(record.timers),
        });
        record.list = latest.list;
        record.people = latest.people;
      }
      const user = record.people.find(p => p.id === person);
      if (!user || !updateProgress(record, user, task, action, moment)) return;
      localStorage.setItem(storageKey, JSON.stringify(record));
      now.value = moment;
      progress.value = record;
      if (action === "complete" && config.sound) tone();
    });
  } catch (err) {
    emit("error", err);
  }
}
</script>
<template>
  <dialog ref="resetDialog" aria-labelledby="reset-title">
    <h2 id="reset-title">今日のおしたくをやり直す</h2>
    <p>「{{ list.name }}」</p>
    <form v-if="candidates.length && resetDay === date" @submit.prevent="reset">
      <fieldset>
        <legend>やり直す人</legend>
        <label v-if="candidates.length > 1">
          <input type="checkbox" v-model="allSelected"
            :indeterminate="selected.length > 0 && !allSelected" />
          全員を選択
        </label>
        <label v-for="p in candidates" :key="p.id">
          <input type="checkbox" v-model="selectedIds" :value="p.id" />
          {{ p.name }}
        </label>
      </fieldset>
      <p>選んだ人の今日のチェック、タイマー、ふりかえりの記録をこのリストから削除します。元に戻せません。</p>
      <div class="row">
        <button type="button" @click="resetDialog.close()">キャンセル</button>
        <button class="confirm" :disabled="!selected.length">削除してやり直す</button>
      </div>
    </form>
    <template v-else>
      <p>今日の記録はまだありません。</p>
      <button @click="resetDialog.close()">閉じる</button>
    </template>
  </dialog>
  <section class="hero">
    <select :value="list.id" @change="selectList($event.target.value)" aria-label="表示するリスト">
      <option v-for="l in config.lists" :key="l.id" :value="l.id">
        {{ l.name }}
      </option>
    </select>
    <div class="time-cards">
      <div class="time-card">
        <span class="time-icon">
          <svg width="19" height="19" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
            stroke-linejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
        </span>
        <div>
          <div class="time-label">{{ now.toLocaleDateString("ja-JP", {
            month: "long", day: "numeric", weekday: "short",
          }) }}</div>
          <strong aria-label="いまのじかん">{{ time }}</strong>
        </div>
      </div>
      <div v-if="list.departure" class="time-card departure" :title="list.departure + ' しゅっぱつ'">
        <span class="time-icon">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
            stroke-linejoin="round" aria-hidden="true">
            <path d="M4 21h16M7 21V4h10v17m-4-8h.1" />
          </svg>
        </span>
        <div>
          <div class="time-label">しゅっぱつまで</div>
          <div>あと <strong>{{ Math.max(0, minutes(list.departure) - minutes(time)) }}</strong> ふん</div>
        </div>
      </div>
    </div>
  </section>
  <div class="grid board">
    <PersonCard
      v-for="p in people"
      :key="p.id"
      :person="p"
      :tasks="list.tasks.filter((t) => !t.who || t.who === p.id)"
      :done="progress.checks?.[p.id] || {}"
      :timers="progress.timers?.[p.id] || {}"
      :now="now"
      :time="time"
      @toggle="toggle"
    />
  </div>
</template>

<style scoped>
dialog {
  width: min(92vw, 440px);
  border: none;
  border-radius: 18px;
  padding: 24px;
  color: inherit;
  overflow-wrap: anywhere;
}
dialog::backdrop { background: #19274466; }
dialog label { display: flex; min-height: 44px; cursor: pointer; }
dialog input { width: 22px; height: 22px; }
dialog .row { justify-content: end; }
.confirm { color: white; background: var(--brand-blue); }
.confirm:disabled { opacity: .45; cursor: default; }
</style>
