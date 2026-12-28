
const activityNames = {
    EYE: "👀 Eye exercise",
    WATER: "💧 Hydration",
    MOVE: "🧘 Movement"
};

function localDateKey(timestamp) {
    const date = new Date(timestamp);

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function formatWorkTime(milliseconds) {
    const minutes = Math.floor(milliseconds / 60000);
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;

    if (hours > 0) {
        return `${hours}h ${remainingMinutes}m`;
    }

    return `${minutes} min`;
}

function addText(parent, tag, text, className = "") {
    const element = document.createElement(tag);
    element.textContent = text;

    if (className) {
        element.className = className;
    }

    parent.appendChild(element);
    return element;
}

function renderBreakdown(records) {
    const container = document.getElementById("activityBreakdown");
    container.replaceChildren();

    Object.keys(activityNames).forEach(activity => {
        const completed = records.filter(
            record =>
                record.activity === activity &&
                record.outcome === "completed"
        ).length;

        const row = document.createElement("div");
        row.className = "activity-row";

        const heading = document.createElement("div");
        heading.className = "row-heading";

        addText(heading, "span", activityNames[activity]);
        addText(heading, "strong", `${completed} completed`);

        const bar = document.createElement("div");
        bar.className = "bar";

        const fill = document.createElement("div");
        fill.className = "bar-fill";

        fill.style.width = `${Math.min(completed * 10, 100)}%`;

        bar.appendChild(fill);
        row.append(heading, bar);
        container.appendChild(row);
    });
}

function renderWeeklyChart(records) {
    const container = document.getElementById("weeklyChart");
    container.replaceChildren();

    for (let offset = 6; offset >= 0; offset--) {
        const date = new Date();
        date.setDate(date.getDate() - offset);

        const key = localDateKey(date.getTime());

        const completed = records.filter(
            record =>
                localDateKey(record.timestamp) === key &&
                record.outcome === "completed"
        ).length;

        const row = document.createElement("div");
        row.className = "day-row";

        const heading = document.createElement("div");
        heading.className = "row-heading";

        addText(
            heading,
            "span",
            date.toLocaleDateString(undefined, {
                weekday: "short",
                day: "numeric"
            })
        );

        addText(heading, "strong", `${completed} completed`);

        const bar = document.createElement("div");
        bar.className = "bar";

        const fill = document.createElement("div");
        fill.className = "bar-fill";
        fill.style.width = `${Math.min(completed * 10, 100)}%`;

        bar.appendChild(fill);
        row.append(heading, bar);
        container.appendChild(row);
    }
}

function renderHistory(records) {
    const table = document.getElementById("historyTable");
    const emptyMessage = document.getElementById("emptyMessage");

    table.replaceChildren();

    const recent = [...records].reverse().slice(0, 15);

    emptyMessage.hidden = recent.length > 0;

    recent.forEach(record => {
        const row = document.createElement("tr");

        addText(
            row,
            "td",
            activityNames[record.activity] ?? record.activity
        );

        addText(
            row,
            "td",
            record.outcome,
            record.outcome
        );

        addText(
            row,
            "td",
            `${record.durationSeconds}s`
        );

        addText(
            row,
            "td",
            new Date(record.timestamp).toLocaleString()
        );

        table.appendChild(row);
    });
}

async function loadDashboard() {
    console.log("Loading Dashboard!");
    const { activityHistory = [] } =
        await chrome.storage.local.get("activityHistory");

    const today = localDateKey(Date.now());

    const todayRecords = activityHistory.filter(
        record => localDateKey(record.timestamp) === today
    );

    const completed = todayRecords.filter(
        record => record.outcome === "completed"
    );

    const skipped = todayRecords.filter(
        record => record.outcome === "skipped"
    );

    const total = completed.length + skipped.length;

    const rate = total === 0
        ? 0
        : Math.round((completed.length / total) * 100);

   const activeWorkMs = todayRecords.reduce(
    (sum, record) => sum + (record.workSessionMs ?? 0),
    0
);

    document.getElementById("completedToday").textContent =
        completed.length;

    document.getElementById("skippedToday").textContent =
        skipped.length;

    document.getElementById("completionRate").textContent =
        `${rate}%`;

    document.getElementById("activeWork").textContent =
        formatWorkTime(activeWorkMs);

    renderBreakdown(todayRecords);
    renderWeeklyChart(activityHistory);
    renderHistory(activityHistory);
}

document.getElementById("refreshButton")
    .addEventListener("click", loadDashboard);

chrome.storage.onChanged.addListener((changes, area) => {
    if (area === "local" && changes.activityHistory) {
        loadDashboard();
    }
});

loadDashboard();


// --------------------------------------------------
// USER SETTINGS
// --------------------------------------------------

const DEFAULT_SETTINGS = {
    reminderIntervalMinutes: 30,

    activities: {
        EYE: true,
        WATER: true,
        MOVE: true
    },

    desktopNotifications: true
};

// Load saved settings.
async function loadSettings() {
    const saved = await chrome.storage.local.get("userSettings");

    const settings = {
        ...DEFAULT_SETTINGS,
        ...saved.userSettings,
        activities: {
            ...DEFAULT_SETTINGS.activities,
            ...(saved.userSettings?.activities ?? {})
        }
    };

    document.getElementById("reminderInterval").value =
        settings.reminderIntervalMinutes;

    document.getElementById("enableEye").checked =
        settings.activities.EYE;

    document.getElementById("enableWater").checked =
        settings.activities.WATER;

    document.getElementById("enableMove").checked =
        settings.activities.MOVE;

    document.getElementById("enableNotifications").checked =
        settings.desktopNotifications;
}

// Save settings.
async function saveSettings() {
    const interval = Number(
        document.getElementById("reminderInterval").value
    );

    const activities = {
        EYE: document.getElementById("enableEye").checked,
        WATER: document.getElementById("enableWater").checked,
        MOVE: document.getElementById("enableMove").checked
    };

    const notifications =
        document.getElementById("enableNotifications").checked;

    if (!Number.isInteger(interval) || interval < 5 || interval > 120) {
        alert("Reminder interval must be between 5 and 120 minutes.");
        return;
    }

    if (!Object.values(activities).some(Boolean)) {
        alert("Please enable at least one wellness activity.");
        return;
    }

    const userSettings = {
        reminderIntervalMinutes: interval,
        activities,
        desktopNotifications: notifications
    };

    await chrome.storage.local.set({ userSettings });

    document.getElementById("settingsStatus").textContent =
        "Settings saved successfully!";

    console.log("User settings saved:", userSettings);
}

document.getElementById("saveSettingsButton")
    .addEventListener("click", saveSettings);

loadSettings();

