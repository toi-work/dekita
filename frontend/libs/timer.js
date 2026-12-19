export const modes = {
  duration: "所要時間優先",
  deadline: "完了時刻優先",
  combined: "両方を考慮",
};

function startTimer(task, mode, now) {
  const [hour, minute] = task.end.split(":").map(Number);
  const deadline = new Date(now).setHours(hour, minute, 0, 0);
  const durationEnd = now.getTime() + task.duration * 60000;
  let end = durationEnd;
  if (mode === "deadline") end = deadline;
  if (mode === "combined") end = Math.min(deadline, durationEnd);
  return {
    mode,
    startedAt: now.toISOString(),
    endsAt: new Date(end).toISOString(),
  };
}

export function updateProgress(record, person, taskId, action, now) {
  const tasks = record.list.tasks.filter(t => !t.who || t.who === person.id);
  const done = (record.checks[person.id] ??= {});
  record.timers ??= {};
  const timers = (record.timers[person.id] ??= {});
  const current = tasks.find(t => !done[t.id]);
  if (action === "start") {
    if (current?.id !== taskId || timers[taskId]) return false;
    timers[taskId] = startTimer(current, person.mode, now);
    return true;
  }
  if (action === "undo") {
    if (!done[taskId]) return false;
    delete done[taskId];
    // Discard the automatic start if undo moves focus back to an earlier task.
    const restored = tasks.find(t => !done[t.id]);
    if (current && restored !== current) delete timers[current.id];
    timers[restored.id] ??= startTimer(restored, person.mode, now);
    return true;
  }
  if (done[taskId] || !timers[current?.id]) return false;
  done[taskId] = now.toISOString();
  if (current?.id === taskId) {
    const next = tasks.find(t => !done[t.id]);
    if (next) timers[next.id] = startTimer(next, person.mode, now);
  }
  return true;
}
