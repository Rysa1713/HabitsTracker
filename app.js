

const KEYS = {
  text: "life_final_text",
  lists: "life_final_lists",
  habits: "life_final_habits",
  pomo: "life_final_pomodoro"
};


function jget(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function jset(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}


function initTextAutosave() {
  const saved = jget(KEYS.text, {});

  document.querySelectorAll("[data-key]").forEach((el) => {
    const storageKey = el.getAttribute("data-key");
    const isField = el.tagName === "TEXTAREA" || el.tagName === "INPUT";

    // Load saved value
    if (saved[storageKey] != null) {
      if (isField) el.value = saved[storageKey];
      else el.textContent = saved[storageKey];
    }

    // Save current value
    const save = () => {
      const next = jget(KEYS.text, {});
      next[storageKey] = isField ? el.value : el.textContent;
      jset(KEYS.text, next);
    };

    el.addEventListener("input", save);
    el.addEventListener("blur", save);
  });
}


const DEFAULT_LISTS = {
  goals: ["List", "List", "List"],
  forward: ["List", "List", "List"]
};

function loadLists() {
  const saved = jget(KEYS.lists, null);
  if (saved && typeof saved === "object") return saved;

  jset(KEYS.lists, DEFAULT_LISTS);
  return structuredClone(DEFAULT_LISTS);
}

function saveLists(lists) {
  jset(KEYS.lists, lists);
}

function renderList(listId) {
  const root = document.querySelector(`[data-list="${listId}"]`);
  if (!root) return;

  const lists = loadLists();
  const items = Array.isArray(lists[listId]) ? lists[listId] : [];

  root.innerHTML = "";

  items.forEach((text, idx) => {
    const row = document.createElement("div");
    row.className = "list-row";

    const num = document.createElement("div");
    num.className = "list-num";
    num.textContent = `${idx + 1}.`;

    const input = document.createElement("input");
    input.className = "list-input";
    input.value = text ?? "";
    input.placeholder = "Type…";

    input.addEventListener("input", () => {
      const next = loadLists();
      next[listId][idx] = input.value;
      saveLists(next);
    });

    const del = document.createElement("button");
    del.className = "list-del";
    del.type = "button";
    del.textContent = "×";
    del.title = "Delete item";

    del.addEventListener("click", () => {
      const next = loadLists();
      next[listId].splice(idx, 1);
      saveLists(next);
      renderList(listId);
    });

    row.append(num, input, del);
    root.appendChild(row);
  });
}

function addListItem(listId) {
  const lists = loadLists();

  if (!Array.isArray(lists[listId])) lists[listId] = [];
  lists[listId].push("");

  saveLists(lists);
  renderList(listId);
}


function defaultHabits() {
  return [
    { id: crypto.randomUUID(), name: "os tutorial", checks: [true, false, false, false, false, false, false] },
    { id: crypto.randomUUID(), name: "os practical", checks: [true, false, false, false, false, false, false] },
    { id: crypto.randomUUID(), name: "AP tutorial", checks: [false, false, false, false, false, false, false] },
    { id: crypto.randomUUID(), name: "SF tutorial", checks: [false, false, false, false, false, false, false] },
    { id: crypto.randomUUID(), name: "DSA tutorial", checks: [false, false, false, false, false, false, false] },
    { id: crypto.randomUUID(), name: "vitamins", checks: [false, false, false, false, false, false, false] },
    { id: crypto.randomUUID(), name: "Laundry", checks: [false, false, false, false, false, false, false] }
  ];
}

function loadHabits() {
  const saved = jget(KEYS.habits, null);
  if (Array.isArray(saved) && saved.length) return saved;

  const seeded = defaultHabits();
  jset(KEYS.habits, seeded);
  return seeded;
}

function saveHabits(habits) {
  jset(KEYS.habits, habits);
}

function renderHabits() {
  const tbody = document.querySelector("#habitTable tbody");
  const countEl = document.getElementById("habitCount");
  const habits = loadHabits();

  if (!tbody) return;
  tbody.innerHTML = "";

  habits.forEach((habit) => {
    const tr = document.createElement("tr");

    
    const tdName = document.createElement("td");
    tdName.className = "col-name";

    const wrap = document.createElement("div");
    wrap.className = "namecell";

   

    const input = document.createElement("input");
    input.className = "habit-input";
    input.value = habit.name;
    input.placeholder = "Habit name…";

    input.addEventListener("input", () => {
      const all = loadHabits();
      const idx = all.findIndex((x) => x.id === habit.id);
      if (idx >= 0) {
        all[idx].name = input.value;
        saveHabits(all);
      }
    });

    const del = document.createElement("button");
    del.className = "habit-del";
    del.type = "button";
    del.title = "Delete habit";
    del.textContent = "×";

    del.addEventListener("click", () => {
      const remaining = loadHabits().filter((x) => x.id !== habit.id);
      saveHabits(remaining);
      renderHabits();
    });

    wrap.append(input, del); 
    tdName.appendChild(wrap);
    tr.appendChild(tdName);

    
    for (let d = 0; d < 7; d++) {
      const td = document.createElement("td");
      td.className = "col-day";

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.className = "cb";
      cb.checked = !!habit.checks[d];

      cb.addEventListener("change", () => {
        const all = loadHabits();
        const idx = all.findIndex((x) => x.id === habit.id);
        if (idx >= 0) {
          all[idx].checks[d] = cb.checked;
          saveHabits(all);
        }
      });

      td.appendChild(cb);
      tr.appendChild(td);
    }

    tbody.appendChild(tr);
  });

  if (countEl) countEl.textContent = `COUNT ${habits.length}`;
}

function addHabit() {
  const habits = loadHabits();

  habits.push({
    id: crypto.randomUUID(),
    name: "New habit",
    checks: [false, false, false, false, false, false, false]
  });

  saveHabits(habits);
  renderHabits();
}


function initPomodoro() {
  const timeEl = document.getElementById("pomoTime");
  if (!timeEl) return;

  const modeEl = document.getElementById("pomoMode");

  const PRESETS = {
    focus: 25 * 60,
    break: 5 * 60,
    long: 15 * 60
  };

  const state = jget(KEYS.pomo, {
    mode: "focus",
    seconds: PRESETS.focus,
    running: false,
    last: null
  });

  const save = () => jset(KEYS.pomo, state);

  const fmt = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const label = (m) => (m === "focus" ? "Focus" : m === "break" ? "Break" : "Long Break");

  const render = () => {
    timeEl.textContent = fmt(state.seconds);
    if (modeEl) modeEl.textContent = label(state.mode);
  };

  const tick = () => {
    if (!state.running || !state.last) return;

    const now = Date.now();
    const diff = Math.floor((now - state.last) / 1000);

    if (diff > 0) {
      state.seconds = Math.max(0, state.seconds - diff);
      state.last = now;

      if (state.seconds === 0) {
        state.running = false;
        state.last = null;
      }

      save();
      render();
    }
  };

  let timer = null;

  const start = () => {
    if (state.running) return;

    state.running = true;
    state.last = Date.now();
    save();

    timer = setInterval(tick, 1000);
  };

  const pause = () => {
    state.running = false;
    state.last = null;
    save();

    if (timer) clearInterval(timer);
    timer = null;
    render();
  };

  const reset = () => {
    state.seconds = PRESETS[state.mode];
    state.running = false;
    state.last = null;
    save();

    if (timer) clearInterval(timer);
    timer = null;
    render();
  };

  const switchMode = (mode) => {
    state.mode = mode;
    state.seconds = PRESETS[mode];
    state.running = false;
    state.last = null;
    save();

    if (timer) clearInterval(timer);
    timer = null;
    render();
  };

  
  render();
  if (state.running) start();

  document.getElementById("pomoStart")?.addEventListener("click", start);
  document.getElementById("pomoPause")?.addEventListener("click", pause);
  document.getElementById("pomoReset")?.addEventListener("click", reset);

  document.getElementById("pomoFocus")?.addEventListener("click", () => switchMode("focus"));
  document.getElementById("pomoBreak")?.addEventListener("click", () => switchMode("break"));
  document.getElementById("pomoLong")?.addEventListener("click", () => switchMode("long"));
}


document.addEventListener("DOMContentLoaded", () => {
  initTextAutosave();

  
  const lists = loadLists();
  if (!lists.goals) lists.goals = [...DEFAULT_LISTS.goals];
  if (!lists.forward) lists.forward = [...DEFAULT_LISTS.forward];
  saveLists(lists);

  renderList("goals");
  renderList("forward");

  document.querySelectorAll("[data-add]").forEach((btn) => {
    btn.addEventListener("click", () => addListItem(btn.getAttribute("data-add")));
  });

  renderHabits();

  
  document.getElementById("addHabit")?.addEventListener("click", addHabit);
  document.getElementById("addHabit2")?.addEventListener("click", addHabit);
  document.getElementById("newPageRow")?.addEventListener("click", addHabit);

  initPomodoro();
});

