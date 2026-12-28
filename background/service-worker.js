const INACTIVITY_THRESHOLD = 60;
const CHECK_INTERVAL_MINUTES = 1;

const BREAK_RECOVERY_TIMEOUT_MS = 2 * 60 * 1000;
const CHECKPOINT_LIMIT_MS = 65 * 1000;
const ALL_ACTIVITIES = ["EYE", "WATER", "MOVE"];

const DEFAULT_USER_SETTINGS = {
  reminderIntervalMinutes: 30,
  activities: {
    EYE: true,
    WATER: true,
    MOVE: true,
  },
  desktopNotifications: true,
};

// --------------------------------------------------
// USER SETTINGS HELPERS
// --------------------------------------------------

function getEnabledActivities(userSettings = {}) {
  const activities = {
    ...DEFAULT_USER_SETTINGS.activities,
    ...(userSettings.activities ?? {}),
  };

  return ALL_ACTIVITIES.filter((activity) => activities[activity]);
}

function getNextActivityIndex(currentActivity, userSettings = {}) {
  const enabledActivities = getEnabledActivities(userSettings);

  if (enabledActivities.length === 0) {
    return 0;
  }

  const currentIndex = enabledActivities.indexOf(currentActivity);

  if (currentIndex === -1) {
    return 0;
  }

  return (currentIndex + 1) % enabledActivities.length;
}

function getReminderIntervalMs(userSettings = {}) {
  const minutes = Number(userSettings.reminderIntervalMinutes);

  const validMinutes =
    Number.isInteger(minutes) && minutes >= 5 && minutes <= 120
      ? minutes
      : DEFAULT_USER_SETTINGS.reminderIntervalMinutes;

  return validMinutes * 60 * 1000;
}

const ALARM_NAME = "digiwellness-active-time-check";

// --------------------------------------------------
// INITIALIZE SCHEDULER
// --------------------------------------------------

async function initializeScheduler() {
  const now = Date.now();

  const currentState = await chrome.idle.queryState(INACTIVITY_THRESHOLD);

  const saved = await chrome.storage.local.get([
    "activeMs",
    "nextActivityIndex",
    "isBreakActive",
  ]);

  await chrome.storage.local.set({
    activeMs: saved.activeMs ?? 0,
    nextActivityIndex: saved.nextActivityIndex ?? 0,
    isBreakActive: saved.isBreakActive ?? false,
    isActive: currentState === "active",
    lastCheckpoint: now,
  });

  await chrome.alarms.create(ALARM_NAME, {
    periodInMinutes: CHECK_INTERVAL_MINUTES,
  });

  console.log("DigiWellness scheduler initialized:", currentState);
}

// --------------------------------------------------
// INSTALLATION AND STARTUP
// --------------------------------------------------

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === "install") {
    await chrome.storage.local.set({
      activeMs: 0,
      nextActivityIndex: 0,
      isBreakActive: false,
      breakStartedAt: null,
      pendingActivity: null,
      workSessionMs: 0,
      activityHistory: [],
    });
  }

  await initializeScheduler();
});

chrome.runtime.onStartup.addListener(() => {
  initializeScheduler().catch((error) => {
    console.error("Scheduler startup failed:", error);
  });
});

// --------------------------------------------------
// COMPUTER IDLE / ACTIVE STATE
// --------------------------------------------------

chrome.idle.onStateChanged.addListener(async (newState) => {
  const now = Date.now();

  const saved = await chrome.storage.local.get([
    "activeMs",
    "isActive",
    "isBreakActive",
    "lastCheckpoint",
  ]);

  let activeMs = saved.activeMs ?? 0;

  if (saved.isActive && !saved.isBreakActive && newState !== "active") {
    let elapsed = now - (saved.lastCheckpoint ?? now);

    if (newState === "idle") {
      elapsed -= INACTIVITY_THRESHOLD * 1000;
    }

    activeMs += Math.max(0, Math.min(elapsed, CHECKPOINT_LIMIT_MS));
  }

  await chrome.storage.local.set({
    activeMs,
    isActive: newState === "active",
    lastCheckpoint: now,
  });

  console.log("Computer state:", newState);
});

// --------------------------------------------------
// FIND ACTIVE WEBPAGE
// --------------------------------------------------

async function getReminderTab() {
  const windows = await chrome.windows.getAll({
    populate: true,
  });

  const focusedWindow = windows.find((win) => win.focused);

  const isUsableTab = (tab) =>
    tab.id !== undefined && /^https?:\/\//i.test(tab.url || "");

  let tab = focusedWindow?.tabs?.find(
    (candidate) => candidate.active && isUsableTab(candidate),
  );

  if (!tab) {
    for (const win of windows) {
      tab = win.tabs?.find(
        (candidate) => candidate.active && isUsableTab(candidate),
      );

      if (tab) break;
    }
  }

  return tab;
}

// --------------------------------------------------
// DISPATCH REMINDER
// --------------------------------------------------

async function dispatchReminder(activity, workSessionMs) {
  console.log("Attempting to dispatch:", activity);

  try {
    const tab = await getReminderTab();

    if (!tab?.id) {
      console.warn("No suitable webpage found. Using notification.");

      try {
        await showFallbackNotification(activity);
      } finally {
        await finishFallbackReminder(activity);
      }

      return;
    }

    console.log("Selected reminder tab:", tab.id, tab.url);

    const now = Date.now();

    // Pause work-time accumulation during the break.
    await chrome.storage.local.set({
      isBreakActive: true,
      breakStartedAt: now,
      reminderTabId: tab.id,
      activeMs: 0,
      pendingActivity: activity,
      lastCheckpoint: now,
      workSessionMs,
    });

    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content/content.js"],
    });

    await chrome.tabs.sendMessage(tab.id, {
      type: "START_REMINDER",
      activity,
    });

    console.log("Reminder dispatched successfully:", activity);
  } catch (error) {
    console.error("Reminder dispatch failed:", error);

    const saved = await chrome.storage.local.get(["pendingActivity"]);

    try {
      await showFallbackNotification(saved.pendingActivity ?? activity);
    } finally {
      await finishFallbackReminder(activity);
    }
  }
}

// --------------------------------------------------
// FALLBACK NOTIFICATION
// --------------------------------------------------

async function showFallbackNotification(activity) {
  const { userSettings } = await chrome.storage.local.get("userSettings");

  if (userSettings?.desktopNotifications === false) {
    console.log("Desktop notifications disabled by user.");
    return;
  }
  const messages = {
    EYE: "Take a short eye break. Look at something in the distance.",
    WATER: "Time to hydrate! Take a few sips of water.",
    MOVE: "Stand up, stretch and move around for a little while.",
  };

  try {
    console.log("Attempting desktop notification...");

    const iconUrl = chrome.runtime.getURL("assets/icon.png");

    console.log("Notification icon URL:", iconUrl);

    const notificationId = await chrome.notifications.create({
        type: "basic",
        iconUrl,
        title: "DigiWellness break time!",
        message: messages[activity] ?? "Time for a wellness break!",
        priority: 2
    });

    console.log("Notification successfully created:", notificationId);

} catch (error) {
    console.error("Desktop notification creation failed:", error);
}

}

// --------------------------------------------------
// COMPLETE FALLBACK REMINDER
// --------------------------------------------------

async function finishFallbackReminder(activity) {
  const { userSettings } = await chrome.storage.local.get("userSettings");

  const nextIndex = getNextActivityIndex(activity, userSettings);

  const computerState = await chrome.idle.queryState(INACTIVITY_THRESHOLD);

  const now = Date.now();

  await chrome.storage.local.set({
    activeMs: 0,
    nextActivityIndex: nextIndex,
    isBreakActive: false,
    isActive: computerState === "active",
    lastCheckpoint: now,
    pendingActivity: null,
    breakStartedAt: null,
    workSessionMs: 0,
  });

  console.log("Fallback reminder completed.");
}
// --------------------------------------------------
// ALARM: ACTIVE TIME + BREAK RECOVERY
// --------------------------------------------------

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name !== ALARM_NAME) return;

  try {
    const computerState = await chrome.idle.queryState(INACTIVITY_THRESHOLD);

    const now = Date.now();

    const saved = await chrome.storage.local.get([
      "activeMs",
      "isActive",
      "isBreakActive",
      "lastCheckpoint",
      "nextActivityIndex",
      "breakStartedAt",
      "pendingActivity",
      "activityHistory",
      "workSessionMs",
      "reminderTabId",
      "userSettings",
    ]);

    // ==========================================
    // 1. CHECK FOR AN ACTIVE BREAK
    // ==========================================

    if (saved.isBreakActive) {
      const breakStartedAt = saved.breakStartedAt;

      // Handle breaks without a timestamp.
      if (!breakStartedAt) {
        await chrome.storage.local.set({
          breakStartedAt: now,
          isActive: computerState === "active",
          lastCheckpoint: now,
        });

        console.warn("Missing break timestamp. Recovery timer initialized.");

        return;
      }

      const breakElapsed = now - breakStartedAt;

      // ======================================
      // 2. AUTOMATIC BREAK RECOVERY
      // ======================================

      if (breakElapsed >= BREAK_RECOVERY_TIMEOUT_MS) {
        console.warn("Break timeout reached. Starting automatic recovery.");

        // Close the reminder overlay in its original tab.
        try {
          if (saved.reminderTabId) {
            await chrome.tabs.sendMessage(saved.reminderTabId, {
              type: "CLOSE_REMINDER",
            });

            console.log("Reminder overlay closed automatically.");
          }
        } catch (error) {
          console.warn("Could not close reminder overlay:", error);
        }

        // Record the abandoned reminder.
        const history = saved.activityHistory ?? [];

        const record = {
          id: crypto.randomUUID(),
          activity: saved.pendingActivity,
          outcome: "AUTO_RECOVERED",
          durationSeconds: Math.floor(breakElapsed / 1000),
          workSessionMs: saved.workSessionMs ?? 0,
          timestamp: now,
        };

        history.push(record);

        // Move to the next wellness activity.
        const nextIndex = getNextActivityIndex(
          saved.pendingActivity,
          saved.userSettings,
        );

        // Reset scheduler state.
        await chrome.storage.local.set({
          activityHistory: history.slice(-1000),
          activeMs: 0,
          nextActivityIndex: nextIndex,
          isBreakActive: false,
          isActive: computerState === "active",
          lastCheckpoint: now,
          pendingActivity: null,
          breakStartedAt: null,
          reminderTabId: null,
          workSessionMs: 0,
        });

        console.warn("Abandoned break recovered automatically:", record);

        return;
      }

      // Break has not expired. Keep tracking paused.
      await chrome.storage.local.set({
        isActive: computerState === "active",
        lastCheckpoint: now,
      });

      return;
    }

    // ==========================================
    // 3. NORMAL ACTIVE TIME CALCULATION
    // ==========================================

    let activeMs = saved.activeMs ?? 0;

    if (computerState === "active") {
      if (saved.isActive) {
        const elapsed = Math.min(
          now - (saved.lastCheckpoint ?? now),
          CHECKPOINT_LIMIT_MS,
        );

        activeMs += Math.max(0, elapsed);
      }
    } else if (saved.isActive) {
      let elapsed = now - (saved.lastCheckpoint ?? now);

      if (computerState === "idle") {
        elapsed -= INACTIVITY_THRESHOLD * 1000;
      }

      activeMs += Math.max(0, Math.min(elapsed, CHECKPOINT_LIMIT_MS));
    }

    await chrome.storage.local.set({
      activeMs,
      isActive: computerState === "active",
      lastCheckpoint: now,
    });

    console.log("Active usage:", Math.floor(activeMs / 60000), "minutes");

    // ==========================================
    // 4. DISPATCH NEXT REMINDER
    // ==========================================

    // ==========================================
    // 4. DISPATCH NEXT ENABLED REMINDER
    // ==========================================

    const userSettings = saved.userSettings ?? {};

    const enabledActivities = getEnabledActivities(userSettings);

    const reminderIntervalMs = getReminderIntervalMs(userSettings);

    if (enabledActivities.length > 0 && activeMs >= reminderIntervalMs) {
      const activityIndex =
        (saved.nextActivityIndex ?? 0) % enabledActivities.length;

      const activity = enabledActivities[activityIndex];

      await dispatchReminder(activity, activeMs);
    }
  } catch (error) {
    console.error("Alarm handler failed:", error);
  }
});

// --------------------------------------------------
// RECEIVE DONE / SKIP FROM CONTENT SCRIPT
// --------------------------------------------------

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== "DIGIWELLNESS_BREAK_RECORDED") {
    return;
  }

  (async () => {
    const saved = await chrome.storage.local.get([
      "nextActivityIndex",
      "activityHistory",
      "workSessionMs",
      "isBreakActive",
      "pendingActivity",
      "userSettings",
    ]);

    // Ignore late or duplicate completion messages.
    if (!saved.isBreakActive || message.activity !== saved.pendingActivity) {
      console.warn("Ignoring stale break completion:", message);

      sendResponse({ success: false });
      return;
    }

    const history = saved.activityHistory ?? [];

    const record = {
      id: crypto.randomUUID(),
      activity: message.activity,
      outcome: message.outcome,
      durationSeconds: message.durationSeconds,
      workSessionMs: saved.workSessionMs ?? 0,
      timestamp: Date.now(),
    };

    history.push(record);

    const nextIndex = getNextActivityIndex(
      message.activity,
      saved.userSettings,
    );
    const computerState = await chrome.idle.queryState(INACTIVITY_THRESHOLD);

    const now = Date.now();

    await chrome.storage.local.set({
      activityHistory: history.slice(-1000),
      activeMs: 0,
      nextActivityIndex: nextIndex,
      isBreakActive: false,
      isActive: computerState === "active",
      lastCheckpoint: now,
      pendingActivity: null,
      breakStartedAt: null,
      workSessionMs: 0,
    });

    console.log("Break recorded:", record);

    sendResponse({ success: true });
  })().catch((error) => {
    console.error("Failed to save break:", error);

    sendResponse({ success: false });
  });

  return true;
});

console.log("DigiWellness service worker script loaded.");

// async function testDesktopNotification() {
//     try {
//         console.log("Testing desktop notification...");

//         const notificationId = await chrome.notifications.create({
//             type: "basic",
//             iconUrl: chrome.runtime.getURL("assets/icon.png"),
//             title: "DigiWellness Test",
//             message: "Your desktop notifications are working!",
//             priority: 2
//         });

//         console.log("Notification created:", notificationId);

//     } catch (error) {
//         console.error("Notification test failed:", error);
//     }
// }
