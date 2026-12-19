<script setup>
import { modes } from "../libs/timer";
import { ref, watch } from "vue";
import { prefix, read, clock } from "../libs/storage";
const props = defineProps(["config"]);
const emit = defineEmits(["error"]);
const dates = ref([]),
  selected = ref(""),
  records = ref([]);
watch(
  [() => props.config, selected],
  () => {
    try {
      const keys = Object.keys(localStorage).filter((k) =>
        k.startsWith(prefix),
      );
      dates.value = [
        ...new Set(keys.map((k) => k.slice(prefix.length, prefix.length + 10))),
      ]
        .sort()
        .reverse();
      if (!dates.value.includes(selected.value))
        selected.value = dates.value[0] ?? "";
      records.value = keys
        .filter((k) => k.startsWith(prefix + selected.value + "."))
        .map(read);
    } catch (err) {
      emit("error", err);
    }
  },
  { immediate: true },
);
</script>
<template>
  <h1>ふりかえり</h1>
  <p v-if="!dates.length">
    「はじめる」を押すと、その日のおしたくがここに残ります。
  </p>
  <label v-else
    >記録した日<select v-model="selected">
      <option v-for="d in dates" :key="d">{{ d }}</option>
    </select></label
  >
  <section v-for="record in records" :key="record.list.id">
    <component
      v-for="r in [record, ...(record.revisions || [])]"
      :is="r.at ? 'details' : 'div'"
      :key="r.at || 'latest'"
    >
      <summary v-if="r.at">
        {{ clock(new Date(r.at)) }}
        {{ r.resetName ? r.resetName + " のやり直し前の記録" : "より前の設定と記録" }}
      </summary>
      <h2>{{ r.list.name }}</h2>
      <div class="grid">
        <article v-for="p in r.people" :key="p.id" class="card">
          <h3>{{ p.name }}</h3>
          <p
            v-for="t in r.list.tasks.filter((t) => !t.who || t.who === p.id)"
            :key="t.id"
          >
            {{ r.checks[p.id]?.[t.id] ? "✓" : "□" }}　{{ t.name }}　<small v-if="r.timers?.[p.id]?.[t.id]">
              {{ modes[r.timers[p.id][t.id].mode] }} ·
              {{ clock(new Date(r.timers[p.id][t.id].startedAt)) }} 開始
            </small> <small>{{
              r.checks[p.id]?.[t.id]
                ? clock(new Date(r.checks[p.id][t.id])) + " 完了"
                : "未完了"
            }}</small>
          </p>
        </article>
      </div></component
    >
  </section>
</template>
