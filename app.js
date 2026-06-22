const STORAGE_KEY = "pulseday-static-state-v1";

const defaultState = {
  checkinPending: false,
  checkinTime: "08:12",
  habits: {},
  quickChecks: {},
  calendarView: "month",
  selectedDay: "",
  sleepStretchDone: false,
  habitDrafts: [],
  goalDrafts: [],
};

const loadState = () => {
  try {
    return { ...defaultState, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
  } catch {
    return { ...defaultState };
  }
};

const state = loadState();

const saveState = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
};

const bootIcons = () => {
  if (window.lucide) {
    window.lucide.createIcons({
      attrs: {
        "stroke-width": 2.2,
      },
    });
  }
};

const formatTime = (date) =>
  new Intl.DateTimeFormat("zh-CN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);

const normalizeKey = (value) => value.trim().replace(/\s+/g, "-").toLowerCase();

const escapeHtml = (value) =>
  String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

const showToast = (message) => {
  let root = document.querySelector(".toast-root");

  if (!root) {
    root = document.createElement("div");
    root.className = "toast-root";
    root.setAttribute("role", "status");
    root.setAttribute("aria-live", "polite");
    document.body.append(root);
  }

  const toast = document.createElement("div");
  toast.className = "toast";
  toast.textContent = message;
  root.append(toast);

  window.setTimeout(() => {
    toast.classList.add("leaving");
    toast.addEventListener("transitionend", () => toast.remove(), { once: true });
  }, 1800);
};

const setButtonIcon = (button, iconName) => {
  const current = button.querySelector("[data-lucide]");
  if (!current) return;

  const next = document.createElement("i");
  next.setAttribute("data-lucide", iconName);
  next.setAttribute("aria-hidden", "true");
  current.replaceWith(next);
  bootIcons();
};

const closeOverlay = () => {
  document.querySelector(".modal-backdrop")?.remove();
  document.querySelector(".drawer-backdrop")?.remove();
};

const openDialog = ({ title, fields, submitText, onSubmit }) => {
  closeOverlay();

  const backdrop = document.createElement("div");
  backdrop.className = "modal-backdrop";
  backdrop.innerHTML = `
    <form class="modal-card">
      <div class="modal-head">
        <h2>${escapeHtml(title)}</h2>
        <button class="icon-button compact" type="button" data-close-overlay aria-label="关闭">
          <i data-lucide="x" aria-hidden="true"></i>
        </button>
      </div>
      <div class="modal-fields">
        ${fields
          .map(
            (field) => `
              <label>
                <span>${escapeHtml(field.label)}</span>
                <input name="${escapeHtml(field.name)}" type="${field.type || "text"}" value="${escapeHtml(field.value || "")}" placeholder="${escapeHtml(field.placeholder || "")}" ${field.required === false ? "" : "required"} />
              </label>
            `,
          )
          .join("")}
      </div>
      <button class="primary-action" type="submit">
        <i data-lucide="check" aria-hidden="true"></i>
        <span>${escapeHtml(submitText)}</span>
      </button>
    </form>
  `;

  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop || event.target.closest("[data-close-overlay]")) {
      closeOverlay();
    }
  });

  backdrop.querySelector("form").addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onSubmit(Object.fromEntries(formData.entries()));
    closeOverlay();
  });

  document.body.append(backdrop);
  bootIcons();
  backdrop.querySelector("input")?.focus();
};

const openDrawer = (title, body) => {
  closeOverlay();

  const backdrop = document.createElement("div");
  backdrop.className = "drawer-backdrop";
  backdrop.innerHTML = `
    <aside class="drawer-card" aria-label="${escapeHtml(title)}">
      <div class="modal-head">
        <h2>${escapeHtml(title)}</h2>
        <button class="icon-button compact" type="button" data-close-overlay aria-label="关闭">
          <i data-lucide="x" aria-hidden="true"></i>
        </button>
      </div>
      ${body}
    </aside>
  `;

  backdrop.addEventListener("click", (event) => {
    if (event.target === backdrop || event.target.closest("[data-close-overlay]")) {
      closeOverlay();
    }
  });

  document.body.append(backdrop);
  bootIcons();
};

const createHabitRow = ({ name, note, icon = "sparkles", tone = "violet", checked = false }) => {
  const row = document.createElement("label");
  row.className = `habit-row${checked ? " complete" : ""}`;
  row.dataset.habitKey = normalizeKey(name);
  row.innerHTML = `
    <input type="checkbox" ${checked ? "checked" : ""} />
    <span class="habit-icon ${tone}"><i data-lucide="${icon}" aria-hidden="true"></i></span>
    <span>
      <strong>${escapeHtml(name)}</strong>
      <small>${escapeHtml(note)}</small>
    </span>
  `;
  return row;
};

const renderHabitDrafts = () => {
  const list = document.querySelector(".habit-list");
  if (!list) return;

  state.habitDrafts.forEach((habit) => {
    if (list.querySelector(`[data-habit-key="${normalizeKey(habit.name)}"]`)) return;
    list.append(createHabitRow({ ...habit, checked: Boolean(state.habits[normalizeKey(habit.name)]) }));
  });
};

const renderGoalDrafts = () => {
  const board = document.querySelector(".goal-board");
  if (!board) return;

  state.goalDrafts.forEach((goal) => {
    const key = normalizeKey(goal.name);
    if (board.querySelector(`[data-goal-key="${key}"]`)) return;

    const card = document.createElement("article");
    card.className = "goal-card draft";
    card.dataset.goalKey = key;
    card.innerHTML = `
      <div class="goal-icon green"><i data-lucide="target" aria-hidden="true"></i></div>
      <p>${escapeHtml(goal.name)}</p>
      <h2>${escapeHtml(goal.target)}</h2>
      <div class="progress-track"><span style="width: 0%"></span></div>
      <small>草稿 · 0 天</small>
    `;
    board.append(card);
  });
};

const syncHabitsFromState = () => {
  document.querySelectorAll(".habit-row").forEach((row) => {
    const name = row.querySelector("strong")?.textContent || "";
    const key = row.dataset.habitKey || normalizeKey(name);
    const input = row.querySelector("input");
    row.dataset.habitKey = key;

    if (!(key in state.habits)) {
      state.habits[key] = Boolean(input?.checked);
    }

    if (input) input.checked = Boolean(state.habits[key]);
    row.classList.toggle("complete", Boolean(state.habits[key]));
  });
  saveState();
};

const applyCheckinState = () => {
  const button = document.querySelector("#checkinButton");
  const time = document.querySelector("#checkinTime");
  if (!button || !time) return;

  const label = button.querySelector("span:last-child");
  button.classList.toggle("pending", state.checkinPending);

  if (state.checkinPending) {
    button.style.background = "var(--coral)";
    button.style.boxShadow = "0 18px 40px rgba(226, 99, 75, 0.32)";
    label.textContent = "补打卡";
    time.textContent = "待完成";
    setButtonIcon(button, "plus");
  } else {
    button.style.background = "var(--green)";
    button.style.boxShadow = "0 18px 40px rgba(47, 155, 114, 0.35)";
    label.textContent = "已打卡";
    time.textContent = state.checkinTime;
    setButtonIcon(button, "check");
  }
};

const applyCalendarState = () => {
  const target = state.calendarView || "month";

  document.querySelectorAll("[data-calendar-tab]").forEach((tab) => {
    const active = tab.dataset.calendarTab === target;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-pressed", String(active));
  });

  document.querySelectorAll("[data-calendar-view]").forEach((view) => {
    view.hidden = view.dataset.calendarView !== target;
  });

  if (state.selectedDay) {
    document.querySelectorAll(".cal-day").forEach((day) => {
      day.classList.toggle("selected", day.textContent.trim() === state.selectedDay);
    });
  }
};

const applyQuickChecks = () => {
  document.querySelectorAll(".quick-check-grid button").forEach((button) => {
    const label = button.textContent.trim();
    button.classList.toggle("selected", Boolean(state.quickChecks[label]));
  });
};

const applyPrimaryActions = () => {
  document.querySelectorAll(".primary-action").forEach((button) => {
    if (button.closest(".modal-card")) return;
    const label = button.querySelector("span");
    button.classList.toggle("done", state.sleepStretchDone);
    if (label) {
      label.textContent = state.sleepStretchDone ? "已完成" : "完成打卡";
      setButtonIcon(button, state.sleepStretchDone ? "check" : "check-circle-2");
    }
  });
};

const hydrateState = () => {
  renderHabitDrafts();
  renderGoalDrafts();
  syncHabitsFromState();
  applyCheckinState();
  applyCalendarState();
  applyQuickChecks();
  applyPrimaryActions();
  bootIcons();
};

const bindCheckinDemo = () => {
  const button = document.querySelector("#checkinButton");
  if (!button) return;

  button.addEventListener("click", () => {
    state.checkinPending = !state.checkinPending;
    if (!state.checkinPending) state.checkinTime = formatTime(new Date());
    saveState();
    applyCheckinState();
    showToast(state.checkinPending ? "今日打卡已切换为待完成" : "已完成今日打卡");
  });
};

const bindHabitRows = () => {
  document.addEventListener("change", (event) => {
    const input = event.target.closest(".habit-row input");
    if (!input) return;

    const row = input.closest(".habit-row");
    const name = row?.querySelector("strong")?.textContent || "";
    const key = row?.dataset.habitKey || normalizeKey(name);
    state.habits[key] = input.checked;
    saveState();

    row?.classList.toggle("complete", input.checked);
    showToast(input.checked ? "习惯已标记完成" : "习惯已恢复为待完成");
  });
};

const bindCalendarTabs = () => {
  document.querySelectorAll("[data-calendar-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.calendarView = tab.dataset.calendarTab;
      saveState();
      applyCalendarState();
      showToast(state.calendarView === "quarter" ? "已切换到季度汇总" : "已切换到月历热力");
    });
  });
};

const bindCalendarDays = () => {
  document.querySelectorAll(".cal-day").forEach((day) => {
    day.addEventListener("click", () => {
      state.selectedDay = day.textContent.trim();
      saveState();
      applyCalendarState();

      const status = day.classList.contains("missed")
        ? "未完成"
        : day.classList.contains("rest")
          ? "休息日"
          : day.classList.contains("next")
            ? "待计划"
            : "已完成";

      showToast(`已选中 6 月 ${state.selectedDay} 日：${status}`);
    });
  });
};

const openAddHabitDialog = () => {
  openDialog({
    title: "新增习惯",
    submitText: "添加习惯",
    fields: [
      { label: "习惯名称", name: "name", placeholder: "例如 冥想 10 分钟" },
      { label: "备注", name: "note", placeholder: "例如 21:00 前完成", required: false },
    ],
    onSubmit: ({ name, note }) => {
      const cleanName = name.trim();
      if (!cleanName) return;

      const habit = { name: cleanName, note: note.trim() || "今日待完成" };
      state.habitDrafts.push(habit);
      state.habits[normalizeKey(cleanName)] = false;
      saveState();

      const list = document.querySelector(".habit-list");
      list?.append(createHabitRow(habit));
      bootIcons();
      showToast("习惯已添加");
    },
  });
};

const openAddGoalDialog = () => {
  openDialog({
    title: "新增目标",
    submitText: "创建目标",
    fields: [
      { label: "目标名称", name: "name", placeholder: "例如 每日冥想" },
      { label: "目标值", name: "target", placeholder: "例如 14 天", required: false },
    ],
    onSubmit: ({ name, target }) => {
      const cleanName = name.trim();
      if (!cleanName) return;

      state.goalDrafts.push({ name: cleanName, target: target.trim() || "7 天" });
      saveState();
      renderGoalDrafts();
      bootIcons();
      showToast("目标草稿已创建");
    },
  });
};

const exportStats = () => {
  const habitRows = [...document.querySelectorAll(".habit-row")].map((row) => {
    const name = row.querySelector("strong")?.textContent || "未命名习惯";
    const done = row.querySelector("input")?.checked ? "完成" : "待完成";
    return `${name},${done}`;
  });

  const rankRows = [...document.querySelectorAll(".rank-list li")].map((row) => {
    const name = row.querySelector("strong")?.textContent || "项目";
    const rate = row.querySelector("em")?.textContent || "";
    return `${name},${rate}`;
  });

  const csv = ["类型,状态", ...habitRows, ...rankRows].join("\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "pulseday-stats.csv";
  link.click();
  URL.revokeObjectURL(url);
  showToast("统计数据已导出");
};

const openNotifications = () => {
  openDrawer(
    "通知",
    `
      <ul class="drawer-list">
        <li><strong>睡前拉伸</strong><span>距离目标时间还有 42 分钟</span></li>
        <li><strong>连续打卡</strong><span>当前已保持 18 天</span></li>
        <li><strong>本周趋势</strong><span>完成率比上周提升 12%</span></li>
      </ul>
    `,
  );
};

const openProfile = () => {
  openDrawer(
    "个人中心",
    `
      <div class="profile-card">
        <img src="./assets/user-avatar.svg" alt="" />
        <h3>早安计划</h3>
        <p>连续第 18 天 · 本月完成 71 次</p>
      </div>
      <ul class="drawer-list">
        <li><strong>最长连续</strong><span>18 天</span></li>
        <li><strong>最高效时段</strong><span>07:00 - 09:00</span></li>
        <li><strong>当前目标</strong><span>${state.goalDrafts.length + 4} 个</span></li>
      </ul>
    `,
  );
};

const bindQuickCheckButtons = () => {
  document.querySelectorAll(".quick-check-grid button").forEach((button) => {
    button.addEventListener("click", () => {
      const label = button.textContent.trim();
      state.quickChecks[label] = !state.quickChecks[label];
      saveState();
      applyQuickChecks();
      showToast(state.quickChecks[label] ? `${label} 已补卡` : `${label} 已取消`);
    });
  });
};

const bindPrimaryActions = () => {
  document.querySelectorAll(".primary-action").forEach((button) => {
    if (button.closest(".modal-card")) return;

    button.addEventListener("click", () => {
      state.sleepStretchDone = !state.sleepStretchDone;
      saveState();
      applyPrimaryActions();
      showToast(state.sleepStretchDone ? "睡前拉伸已完成" : "睡前拉伸已恢复为待完成");
    });
  });
};

const bindGeneralButtons = () => {
  document.addEventListener("click", (event) => {
    const button = event.target.closest("button");
    if (!button) return;

    if (
      button.id === "checkinButton" ||
      button.matches("[data-calendar-tab], .cal-day, .primary-action") ||
      button.closest(".quick-check-grid") ||
      button.closest(".modal-card")
    ) {
      return;
    }

    const label = button.getAttribute("aria-label") || button.textContent.trim();

    if (label === "筛选") {
      const strip = document.querySelector(".week-strip");
      strip?.classList.toggle("dim-done");
      showToast(strip?.classList.contains("dim-done") ? "已突出显示异常日期" : "已恢复全部日期");
      return;
    }

    if (label === "新增习惯") {
      openAddHabitDialog();
      return;
    }

    if (label === "新增目标") {
      openAddGoalDialog();
      return;
    }

    if (label === "导出") {
      exportStats();
      return;
    }

    if (label === "同步") {
      saveState();
      showToast(`已同步到 ${formatTime(new Date())}`);
      return;
    }

    if (label === "编辑") {
      document.querySelector(".quick-check-grid")?.classList.toggle("editing");
      showToast("常用习惯编辑状态已切换");
      return;
    }

    if (label === "打开菜单") {
      document.body.classList.toggle("nav-expanded");
      showToast(document.body.classList.contains("nav-expanded") ? "导航已展开" : "导航已收起");
      return;
    }

    if (label === "通知") {
      openNotifications();
      return;
    }

    if (label === "个人中心") {
      openProfile();
      return;
    }

    if (label === "关闭") {
      closeOverlay();
      return;
    }

    if (label) showToast(`${label} 已触发`);
  });
};

hydrateState();
bindCheckinDemo();
bindHabitRows();
bindCalendarTabs();
bindCalendarDays();
bindQuickCheckButtons();
bindPrimaryActions();
bindGeneralButtons();
