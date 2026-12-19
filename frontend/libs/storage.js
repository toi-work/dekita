const key = "dekita.settings.v1";
const prefix = "dekita.day.v1.";
const uid = () => crypto.randomUUID();
const localDay = (d) =>
  [
    d.getFullYear(),
    ...[d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")),
  ].join("-");
const clock = (d) => d.toTimeString().slice(0, 5);
const minutes = (time) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
function newList(name, people) {
  return {
    id: uid(),
    name,
    people: [...people],
    departure: "",
    tasks: [],
  };
}
function defaults() {
  const people = ["そら", "ひなた"].map((name) => ({ id: uid(), name, mode: "duration" }));
  const list = newList(
    "あさのおしたく",
    people.map((p) => p.id),
  );
  list.departure = "07:50";
  list.tasks = [
    ["あさごはん", "07:00", "07:20"],
    ["おきがえ", "07:20", "07:30"],
    ["はみがき", "07:30", "07:40"],
    ["もちものチェック", "07:40", "07:50"],
  ].map(([name, start, end]) => ({ id: uid(), name, start, end, duration: minutes(end) - minutes(start), who: "" }));
  return { version: 1, people, lists: [list], sound: false };
}
function read(k) {
  const raw = localStorage.getItem(k);
  if (raw === null) return null;
  const data = JSON.parse(raw);
  if (data.version !== 1) throw Error("保存形式を確認してください。");
  if (k === key) {
    for (const person of data.people) person.mode ??= "duration";
    for (const list of data.lists) {
      for (const task of list.tasks) {
        task.duration ??= minutes(task.end) - minutes(task.start);
      }
    }
  }
  return data;
}
function dayKey(date, list) {
  return prefix + date + "." + list.id;
}
function snapshot(date, list, config) {
  return {
    version: 1,
    date,
    list: structuredClone(list),
    people: structuredClone(
      config.people.filter((p) => list.people.includes(p.id)),
    ),
    checks: {},
  };
}
function tone() {
  const ctx = new AudioContext(),
    oscillator = ctx.createOscillator(),
    gain = ctx.createGain();
  oscillator.frequency.value = 660;
  gain.gain.setValueAtTime(0.09, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.22);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.onended = () => ctx.close();
  oscillator.start();
  oscillator.stop(ctx.currentTime + 0.23);
}
function locked(fn) {
  return navigator.locks
    ? navigator.locks.request("dekita.write", fn)
    : Promise.resolve().then(fn);
}

export {
  key,
  prefix,
  uid,
  localDay,
  clock,
  minutes,
  newList,
  defaults,
  read,
  dayKey,
  snapshot,
  tone,
  locked,
};
