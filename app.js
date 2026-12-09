(() => {
  const STORAGE_KEY = "attendance-demo-settings-v1";
  const STATS_KEY = "attendance-demo-stats-v1";
  const WEEKDAYS = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
  const entryTime = new Date();

  const pad = (value) => String(value).padStart(2, "0");
  const formatTime = (date) => `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  const formatDate = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  const formatDateTimeLocal = (date) =>
    `${formatDate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
  const formatWatermarkTime = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? `${formatDate(entryTime)} ${formatTime(entryTime)}` :
      `${formatDate(date)} ${formatTime(date)}`;
  };

  const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;
  const randomClock = (startHour, startMinute, endHour, endMinute) => {
    const start = startHour * 3600 + startMinute * 60;
    const end = endHour * 3600 + endMinute * 60;
    const seconds = randomInt(start, end);
    return `${pad(Math.floor(seconds / 3600))}:${pad(Math.floor((seconds % 3600) / 60))}:${pad(seconds % 60)}`;
  };

  const defaultSettings = () => ({
    startStatus: "done",
    startTime: randomClock(7, 50, 8, 20),
    endStatus: "done",
    endTime: randomClock(17, 35, 18, 5),
    watermarkName: "陈建良",
    watermarkId: "01245995",
    watermarkTime: formatDateTimeLocal(entryTime)
  });

  const readSettings = () => {
    try {
      return { ...defaultSettings(), ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
    } catch {
      return defaultSettings();
    }
  };

  let settings = readSettings();
  let statsMonth = new Date(entryTime.getFullYear(), entryTime.getMonth(), 1);

  const pages = [...document.querySelectorAll(".page")];
  const navItems = [...document.querySelectorAll(".nav-item")];
  const currentDate = document.getElementById("currentDate");
  const liveClock = document.getElementById("liveClock");
  const punchButton = document.getElementById("punchButton");

  function setPage(pageId) {
    pages.forEach((page) => page.classList.toggle("page--active", page.id === pageId));
    navItems.forEach((item) => item.classList.toggle("nav-item--active", item.dataset.page === pageId));
    document.getElementById(pageId).scrollTop = 0;
    if (pageId === "settingsPage") fillSettingsForm();
    if (pageId === "statsPage") renderStats();
  }

  navItems.forEach((item) => item.addEventListener("click", () => setPage(item.dataset.page)));

  function updateLiveDateTime() {
    const now = new Date();
    currentDate.textContent = `${formatDate(now)} ${WEEKDAYS[now.getDay()]}`;
    liveClock.textContent = formatTime(now);
  }

  function renderStatus(side, status, time) {
    const done = status === "done";
    document.getElementById(`${side}Status`).textContent = done ? "已打卡" : "未打卡";
    document.getElementById(`${side}Time`).textContent = done ? time : "-";
    const dot = document.getElementById(`${side}Dot`);
    dot.textContent = done ? "✓" : "";
    dot.classList.toggle("status-dot--ok", done);
    dot.classList.toggle("status-dot--pending", !done);
  }

  function renderCheckin() {
    renderStatus("workStart", settings.startStatus, settings.startTime);
    renderStatus("workEnd", settings.endStatus, settings.endTime);
    const complete = settings.startStatus === "done" && settings.endStatus === "done";
    punchButton.querySelector(".punch-button__title").textContent =
      complete ? "今日打卡已完成" : settings.startStatus === "pending" ? "上班打卡" : "下班打卡";
  }

  punchButton.addEventListener("click", () => {
    if (settings.startStatus === "pending") {
      settings.startStatus = "done";
      settings.startTime = formatTime(new Date());
    } else if (settings.endStatus === "pending") {
      settings.endStatus = "done";
      settings.endTime = formatTime(new Date());
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    renderCheckin();
    fillSettingsForm();
  });

  function renderWatermark() {
    const layer = document.getElementById("watermarkLayer");
    layer.replaceChildren();
    const text = `${settings.watermarkName}\n${settings.watermarkId}\n${formatWatermarkTime(settings.watermarkTime)}`;
    const columns = 3;
    const rows = 11;

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const mark = document.createElement("span");
        mark.className = "watermark-item";
        mark.textContent = text;
        mark.style.left = `${column * 42 - 10 + (row % 2 ? 18 : 0)}%`;
        mark.style.top = `${row * 10 - 2}%`;
        layer.appendChild(mark);
      }
    }
  }

  function getStatsStore() {
    try {
      return JSON.parse(localStorage.getItem(STATS_KEY) || "{}");
    } catch {
      return {};
    }
  }

  function getMonthStats(year, month) {
    const key = `${year}-${pad(month + 1)}`;
    const store = getStatsStore();
    if (store[key]) return store[key];

    const today = new Date();
    const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();
    const lastDay = new Date(year, month + 1, 0).getDate();
    const endDay = isCurrentMonth ? Math.max(0, today.getDate() - 1) : lastDay;
    const rows = [];

    for (let day = endDay; day >= 1; day -= 1) {
      const date = new Date(year, month, day);
      const weekend = date.getDay() === 0 || date.getDay() === 6;
      rows.push({
        day,
        weekday: WEEKDAYS[date.getDay()],
        weekend,
        start: weekend ? "" : randomClock(7, 45, 8, 30).slice(0, 5),
        end: weekend ? "" : randomClock(17, 30, 20, 10).slice(0, 5)
      });
    }

    store[key] = rows;
    localStorage.setItem(STATS_KEY, JSON.stringify(store));
    return rows;
  }

  function renderStats() {
    const year = statsMonth.getFullYear();
    const month = statsMonth.getMonth();
    const monthNumber = pad(month + 1);
    const finalDay = new Date(year, month + 1, 0).getDate();
    document.getElementById("monthLabel").textContent = `${year}年${monthNumber}月`;
    document.getElementById("statsRange").textContent = `统计范围 [${monthNumber}/01~${monthNumber}/${pad(finalDay)}]`;

    const list = document.getElementById("statsList");
    const rows = getMonthStats(year, month);
    list.replaceChildren();

    if (!rows.length) {
      const empty = document.createElement("div");
      empty.className = "stats-row stats-row--weekend";
      empty.style.gridTemplateColumns = "1fr";
      empty.style.textAlign = "center";
      empty.textContent = "暂无统计记录";
      list.appendChild(empty);
      return;
    }

    rows.forEach((record) => {
      const row = document.createElement("div");
      row.className = `stats-row${record.weekend ? " stats-row--weekend" : ""}`;
      row.innerHTML = `
        <span>${monthNumber}月${pad(record.day)}日</span>
        <span class="stats-row__weekday">${record.weekday}</span>
        <span class="stats-row__time">${record.weekend ? "-" : `${record.start} ~ ${record.end}`}</span>
      `;
      list.appendChild(row);
    });
  }

  document.getElementById("prevMonth").addEventListener("click", () => {
    statsMonth = new Date(statsMonth.getFullYear(), statsMonth.getMonth() - 1, 1);
    renderStats();
  });

  document.getElementById("nextMonth").addEventListener("click", () => {
    statsMonth = new Date(statsMonth.getFullYear(), statsMonth.getMonth() + 1, 1);
    renderStats();
  });

  function fillSettingsForm() {
    document.getElementById("startStatus").value = settings.startStatus;
    document.getElementById("startTime").value = settings.startTime;
    document.getElementById("endStatus").value = settings.endStatus;
    document.getElementById("endTime").value = settings.endTime;
    document.getElementById("watermarkName").value = settings.watermarkName;
    document.getElementById("watermarkId").value = settings.watermarkId;
    document.getElementById("watermarkTime").value = settings.watermarkTime;
  }

  document.getElementById("useCurrentTime").addEventListener("click", () => {
    document.getElementById("watermarkTime").value = formatDateTimeLocal(new Date());
  });

  document.getElementById("settingsForm").addEventListener("submit", (event) => {
    event.preventDefault();
    settings = {
      startStatus: document.getElementById("startStatus").value,
      startTime: document.getElementById("startTime").value || randomClock(7, 50, 8, 20),
      endStatus: document.getElementById("endStatus").value,
      endTime: document.getElementById("endTime").value || randomClock(17, 35, 18, 5),
      watermarkName: document.getElementById("watermarkName").value.trim() || "陈建良",
      watermarkId: document.getElementById("watermarkId").value.trim() || "01245995",
      watermarkTime: document.getElementById("watermarkTime").value || formatDateTimeLocal(new Date())
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    renderCheckin();
    renderWatermark();
    const message = document.getElementById("saveMessage");
    message.textContent = "设置已保存";
    window.setTimeout(() => {
      message.textContent = "";
    }, 1800);
  });

  updateLiveDateTime();
  renderCheckin();
  renderWatermark();
  renderStats();
  fillSettingsForm();
  window.setInterval(updateLiveDateTime, 1000);
})();
