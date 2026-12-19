<script setup>
import { modes } from "../libs/timer";
import { ref, computed } from "vue";
import { uid, newList } from "../libs/storage";
const props = defineProps(["config"]);
const emit = defineEmits(["save", "cancel"]);
const draft = ref(structuredClone(props.config));
const editing = ref(draft.value.lists[0].id);
const list = computed(() =>
  draft.value.lists.find((l) => l.id === editing.value),
);
const members = computed(() =>
  draft.value.people.filter((p) => list.value.people.includes(p.id)),
);
const error = ref("");
function addList() {
  const next = newList(
    "新しいリスト",
    draft.value.people.map((p) => p.id),
  );
  draft.value.lists.push(next);
  editing.value = next.id;
}
function removeList() {
  draft.value.lists = draft.value.lists.filter((l) => l.id !== editing.value);
  editing.value = draft.value.lists[0].id;
}
function updateMembers() {
  for (const task of list.value.tasks)
    if (!list.value.people.includes(task.who)) task.who = "";
}
function move(i, delta) {
  const tasks = list.value.tasks;
  const [task] = tasks.splice(i, 1);
  tasks.splice(i + delta, 0, task);
}
function save() {
  if (draft.value.people.some((p) => !p.name.trim())) {
    error.value = "使う人の名前を入力してください。";
    return;
  }
  for (const l of draft.value.lists) {
    if (!l.name.trim() || !l.people.length) {
      error.value = "各リストの名前と利用者を指定してください。";
      editing.value = l.id;
      return;
    }
    if (l.tasks.some(t => !Number.isInteger(t.duration) || t.duration < 1 || t.duration > 1440)) {
      error.value = "所要時間は1〜1440分の整数で指定してください。";
      editing.value = l.id;
      return;
    }
    if (
      l.tasks.some(
        (t) => !t.name.trim() || !t.start || !t.end || t.start >= t.end,
      )
    ) {
      error.value =
        l.name + " のやることに名前と開始より後の完了時刻を指定してください。";
      editing.value = l.id;
      return;
    }
  }
  error.value = "";
  emit("save", draft.value);
}
</script>
<template>
  <form class="settings" @submit.prevent="save">
    <h1>おうちの人の設定</h1>
    <section>
      <div class="section-title">
        <h2>使う人</h2>
        <button type="button" class="add"
          @click="draft.people.push({ id: uid(), name: '新しい人', mode: 'duration' })">
          ＋ 人を追加
        </button>
      </div>
      <div class="people">
        <div v-for="(p, i) in draft.people" :key="p.id" class="person">
          <label>お子さん {{ i + 1 }} の名前
            <input v-model="p.name" type="text" required />
          </label>
          <label>タイマーの方式
            <select v-model="p.mode">
              <option v-for="(name, mode) in modes" :key="mode" :value="mode">{{ name }}</option>
            </select>
          </label>
        </div>
      </div>
      <p class="hint">「両方を考慮」では、所要時間と目標完了までの残り時間のうち、短い方を使います。変更は次のタイマーから反映されます。</p>
    </section>

    <section>
      <div class="section-title">
        <h2>チェックリスト</h2>
        <button type="button" class="add" :disabled="draft.lists.length >= 5" @click="addList">
          ＋ リストを追加
        </button>
      </div>
      <div class="list-fields">
        <label>編集するリスト
          <select v-model="editing">
            <option v-for="l in draft.lists" :key="l.id" :value="l.id">{{ l.name }}</option>
          </select>
        </label>
        <label>リスト名<input v-model="list.name" type="text" required /></label>
        <label>出発時刻（任意）<input v-model="list.departure" type="time" /></label>
      </div>
      <div class="members">
        <b>このリストを使う人</b>
        <label v-for="p in draft.people" :key="p.id" class="check">
          <input v-model="list.people" type="checkbox" :value="p.id" @change="updateMembers" />
          {{ p.name }}
        </label>
        <button v-if="draft.lists.length > 1" class="remove" type="button" @click="removeList">
          このリストを削除
        </button>
      </div>
    </section>

    <section>
      <h2>やること</h2>
      <fieldset v-for="(t, i) in list.tasks" :key="t.id" class="task-editor">
        <legend>やること {{ i + 1 }}</legend>
        <button
          type="button"
          class="remove remove-task"
          :aria-label="'やること ' + (i + 1) + (t.name ? '「' + t.name + '」' : '') + 'を削除'"
          @click="list.tasks.splice(i, 1)"
        >
          <span aria-hidden="true">✗</span>
        </button>
        <div class="task-fields">
          <label>名前<input v-model="t.name" type="text" required /></label>
          <label>対象
            <select v-model="t.who">
              <option value="">みんな</option>
              <option v-for="p in members" :key="p.id" :value="p.id">{{ p.name }}</option>
            </select>
          </label>
          <label>所要時間（分）<input v-model.number="t.duration" type="number" min="1" max="1440" required /></label>
          <label>目標開始<input v-model="t.start" type="time" required /></label>
          <label>目標完了<input v-model="t.end" type="time" required /></label>
        </div>
        <div class="actions">
          <button type="button" :disabled="i === 0" @click="move(i, -1)">↑ 上へ</button>
          <button type="button" :disabled="i === list.tasks.length - 1" @click="move(i, 1)">↓ 下へ</button>
        </div>
      </fieldset>
      <button type="button" class="add add-task"
        @click="list.tasks.push({ id: uid(), name: '', who: '', start: '07:00', end: '07:10', duration: 10 })">
        ＋ やることを追加
      </button>
    </section>
    <label class="check"><input v-model="draft.sound" type="checkbox" />完了時に通知音を鳴らす</label>
    <footer>
      <p v-if="error" role="alert">{{ error }}</p>
      <div class="actions">
        <button type="button" @click="emit('cancel')">キャンセル</button>
        <button class="primary">設定を保存</button>
      </div>
    </footer>
  </form>
</template>

<style scoped>
.settings {
  max-width: 900px;
  margin: auto;
  font-size: 14px;
}
h1 { font-size: 1.55rem; }
h2 { margin: 0; font-size: 1.12rem; }
section {
  background: white;
  border: 1px solid #e2dfd5;
  border-radius: 18px;
  margin: 14px 0;
  padding: clamp(12px, 2vw, 22px);
}
.section-title, .members, .actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.section-title { justify-content: space-between; margin-bottom: 12px; }
.people, .person, .list-fields, .task-fields, label {
  display: grid;
  min-width: 0;
  gap: 12px;
}
.people { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.person { padding: 14px; background: #f1f5ff; border-radius: 12px; }
.person:nth-child(even) { background: #f6f3fc; }
.list-fields { grid-template-columns: 1fr 1fr minmax(150px, .6fr); }
.task-fields { grid-template-columns: 1.6fr 1fr repeat(3, minmax(110px, 1fr)); }
label { margin: 0; gap: 5px; font-weight: 700; }
input:not([type="checkbox"]), select {
  width: 100%;
  min-width: 0;
  height: 44px;
  font-size: 16px;
  font-weight: 500;
}
.hint { color: var(--muted); margin: 12px 0 0; line-height: 1.6; }
.members { margin-top: 12px; gap: 14px; }
.check { display: flex; min-height: 40px; overflow-wrap: anywhere; }
input[type="checkbox"] { width: 20px; height: 20px; margin: 0 4px 0 0; }
button { min-height: 44px; }
button:disabled { opacity: .4; cursor: default; }
.add { color: var(--brand-blue); background: #edf2ff; border-color: transparent; }
.add-task { width: 100%; margin-top: 12px; }
.task-editor { position: relative; padding: 32px 12px 12px; border-radius: 12px; margin: 14px 0 0; }
.remove-task {
  position: absolute;
  top: -10px;
  right: 2px;
  width: 44px;
  font-size: 20px;
  line-height: 1;
  background: transparent;
}
legend { padding: 0 6px; color: var(--brand-blue); }
.task-editor .actions { margin-top: 8px; }
.task-editor button, .remove { border: none; }
.remove { margin-left: auto; color: #a23939; }
footer {
  position: sticky;
  bottom: 0;
  padding: 12px 0;
  margin-top: 10px;
  background: #f8f6ef;
  border-top: 1px solid #ddd9ce;
}
footer .actions { justify-content: flex-end; }
footer button { padding-inline: 20px; }
.primary { width: auto; margin: 0; font-size: 1rem; }
[role="alert"] { color: #8a2424; }
input, select, button { scroll-margin-bottom: 90px; }
@media (max-width: 800px) {
  .task-fields { grid-template-columns: repeat(6, minmax(0, 1fr)); }
  .task-fields label { grid-column: span 2; }
  .task-fields label:nth-child(-n+2) { grid-column: span 3; }
}
@media (max-width: 600px) {
  .people, .list-fields { grid-template-columns: 1fr; }
  .members { gap: 8px; }
  .members b { width: 100%; }
  .task-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .task-fields label, .task-fields label:nth-child(-n+2) { grid-column: auto; }
  .task-fields label:first-child { grid-column: 1 / -1; }
  footer button { flex: 1; padding-inline: 6px; }
}
</style>
