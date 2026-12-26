importScripts("screenshot-compression.js");

const DB_NAME = "visionary-work-tracker";
const DB_VERSION = 1;
const SCREENSHOTS = "screenshots";
const CAPTURE_ALARM = "visionary-capture";
const SESSION_ALARM = "visionary-session-save";
const LIMIT_ALARM = "visionary-continuous-limit";
const SYNC_RETRY_ALARM = "visionary-session-retry";
const SCREENSHOT_SYNC_RETRY_ALARM = "visionary-screenshot-retry";
const MIN_SCREENSHOT_INTERVAL_MINUTES = 10;
const MAX_SCREENSHOT_INTERVAL_MINUTES = 20;
const SESSION_INTERVAL_MINUTES = 60;
const SESSION_INTERVAL_MS = SESSION_INTERVAL_MINUTES * 60 * 1000;
chrome.idle.setDetectionInterval(30 * 60);
const MAX_SCREENSHOTS = 200;
const ACTION_ICONS = { 16: "icons/icon-16.png", 32: "icons/icon-32.png", 48: "icons/icon-48.png" };
let sessionQueue = Promise.resolve();
let sessionSyncQueue = Promise.resolve();
let screenshotSyncQueue = Promise.resolve();
let activeActionIconData;
let offscreenCreation;

async function ensureOffscreenDocument() {
  if (!chrome.offscreen) throw new Error("Offscreen capture is not available in this Chrome version.");
  if (!offscreenCreation) {
    offscreenCreation = (async () => {
      const url = chrome.runtime.getURL("offscreen.html");
      const contexts = chrome.runtime.getContexts
        ? await chrome.runtime.getContexts({ contextTypes: ["OFFSCREEN_DOCUMENT"], documentUrls: [url] })
        : await clients.matchAll().then((items) => items.filter((item) => item.url === url));
      if (contexts.length) return;
      await chrome.offscreen.createDocument({
        url: "offscreen.html",
        reasons: ["AUDIO_PLAYBACK"],
        justification: "Play a short sound after a work screenshot is captured.",
      });
    })();
  }
  try { await offscreenCreation; }
  finally { offscreenCreation = null; }
}

async function startFullScreenCapture(captureTabId) {
  const state = await chrome.storage.local.get(["tracking", "trackingProject", "extensionUser", "extensionExpiresAt"]);
  if (!state.tracking || !state.trackingProject?.id || !state.extensionUser?.id || !state.extensionExpiresAt || state.extensionExpiresAt <= Date.now()) {
    throw new Error("Start a valid tracking session before capturing the screen.");
  }
  if (!Number.isInteger(captureTabId)) throw new Error("The screen capture page is missing. Start tracking again.");
  const tab = await chrome.tabs.get(captureTabId);
  if (tab.url !== chrome.runtime.getURL("capture.html")) throw new Error("The screen capture page is no longer available.");
  await chrome.storage.local.set({ captureTabId });
  return true;
}

async function stopFullScreenCapture() {
  const { captureTabId } = await chrome.storage.local.get("captureTabId");
  await chrome.storage.local.remove("captureTabId");
  if (Number.isInteger(captureTabId)) {
    await chrome.runtime.sendMessage({ target: "capture", captureTabId, action: "stop-fullscreen-capture" }).catch(() => {});
    await chrome.tabs.remove(captureTabId).catch(() => {});
  }
}

async function scheduleNextScreenshot() {
  const delayInMinutes = MIN_SCREENSHOT_INTERVAL_MINUTES + Math.random() * (MAX_SCREENSHOT_INTERVAL_MINUTES - MIN_SCREENSHOT_INTERVAL_MINUTES);
  await chrome.alarms.create(CAPTURE_ALARM, { delayInMinutes });
}

async function playScreenshotAlert() {
  try {
    await ensureOffscreenDocument();
    const response = await chrome.runtime.sendMessage({ action: "play-screenshot-sound" });
    if (!response?.played) throw new Error("Could not play the screenshot alert.");
  } catch {
    offscreenCreation = null;
    await chrome.runtime.sendMessage({ action: "play-screenshot-sound-fallback" }).catch(() => {});
  }
}

async function updateTrackingIndicator(isTracking) {
  await chrome.action.setBadgeText({ text: "" });
  await chrome.action.setTitle({ title: isTracking ? "V-Net Time Tracker — Tracking active" : "V-Net Time Tracker" });
  if (!isTracking) {
    await chrome.action.setIcon({ path: ACTION_ICONS });
    return;
  }

  try {
    if (!activeActionIconData) {
      activeActionIconData = {};
      for (const size of [16, 32, 48]) {
        const response = await fetch(chrome.runtime.getURL(ACTION_ICONS[size]));
        if (!response.ok) throw new Error("Could not load the extension icon.");
        const icon = await createImageBitmap(await response.blob());
        const canvas = new OffscreenCanvas(size, size);
        const context = canvas.getContext("2d");
        if (!context) throw new Error("Could not draw the active icon.");
        context.drawImage(icon, 0, 0, size, size);

        const radius = size * 0.19;
        const center = size * 0.79;
        context.beginPath();
        context.arc(center, center, radius + size * 0.07, 0, Math.PI * 2);
        context.fillStyle = "#ffffff";
        context.shadowColor = "rgba(15, 23, 42, 0.38)";
        context.shadowBlur = size * 0.2;
        context.shadowOffsetY = size * 0.06;
        context.fill();
        context.beginPath();
        context.arc(center, center, radius, 0, Math.PI * 2);
        context.shadowColor = "transparent";
        context.fillStyle = "#16a34a";
        context.fill();
        activeActionIconData[size] = context.getImageData(0, 0, size, size);
        icon.close();
      }
    }
    await chrome.action.setIcon({ imageData: activeActionIconData });
  } catch {
    await chrome.action.setIcon({ path: ACTION_ICONS });
  }
}

function serializeSessionOperation(operation) {
  const next = sessionQueue.then(operation, operation);
  sessionQueue = next.catch(() => {});
  return next;
}
function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(SCREENSHOTS)) {
        db.createObjectStore(SCREENSHOTS, { keyPath: "id" });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function saveScreenshot(record) {
  const db = await openDatabase();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(SCREENSHOTS, "readwrite");
    transaction.objectStore(SCREENSHOTS).put(record);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
  db.close();
}

async function getSavedScreenshots() {
  const db = await openDatabase();
  const records = await new Promise((resolve, reject) => {
    const request = db.transaction(SCREENSHOTS, "readonly").objectStore(SCREENSHOTS).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return records;
}

async function markScreenshotSynced(id) {
  const db = await openDatabase();
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(SCREENSHOTS, "readwrite");
    const store = transaction.objectStore(SCREENSHOTS);
    const request = store.get(id);
    request.onsuccess = () => {
      if (request.result) store.put({ ...request.result, uploadedAt: new Date().toISOString() });
    };
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
  db.close();
}

function syncPendingScreenshots() {
  const next = screenshotSyncQueue.then(async () => {
    const state = await chrome.storage.local.get(["apiBaseUrl", "extensionToken", "extensionExpiresAt", "extensionUser"]);
    if (!state.apiBaseUrl || !state.extensionToken || !state.extensionExpiresAt || state.extensionExpiresAt <= Date.now()) return 0;
    const pending = (await getSavedScreenshots())
      .filter((record) => record.userId === state.extensionUser?.id && record.sessionId && !record.uploadedAt && record.image instanceof Blob)
      .sort((a, b) => a.capturedAt.localeCompare(b.capturedAt));
    for (const record of pending) {
      const form = new FormData();
      form.set("screenshotId", record.id);
      form.set("projectId", record.projectId);
      form.set("workSessionId", record.sessionId);
      form.set("capturedAt", record.capturedAt);
      form.set("image", record.image, `${record.id}.jpg`);
      try {
        const response = await fetch(`${state.apiBaseUrl}/api/work-diary/screenshots`, {
          method: "POST",
          headers: { "Authorization": `Bearer ${state.extensionToken}` },
          body: form,
          signal: AbortSignal.timeout(45000),
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(result.error || "Screenshot upload failed.");
        await markScreenshotSynced(record.id);
        await chrome.storage.local.set({ lastScreenshotSyncedAt: new Date().toISOString(), lastScreenshotSyncError: "" });
      } catch (error) {
        const message = error.message || "Screenshots are saved on this device and will retry when the connection is available.";
        await chrome.storage.local.set({ lastScreenshotSyncError: message });
        await chrome.alarms.create(SCREENSHOT_SYNC_RETRY_ALARM, { periodInMinutes: 5 });
        return 0;
      }
    }
    const remaining = (await getSavedScreenshots()).some((record) => record.userId === state.extensionUser?.id && record.sessionId && !record.uploadedAt);
    if (remaining) await chrome.alarms.create(SCREENSHOT_SYNC_RETRY_ALARM, { periodInMinutes: 5 });
    else {
      await chrome.alarms.clear(SCREENSHOT_SYNC_RETRY_ALARM);
      await chrome.storage.local.set({ lastScreenshotSyncError: "" });
    }
    return pending.length;
  });
  screenshotSyncQueue = next.catch(() => {});
  return next;
}

async function pruneScreenshots() {
  const db = await openDatabase();
  const records = await new Promise((resolve, reject) => {
    const request = db.transaction(SCREENSHOTS, "readonly").objectStore(SCREENSHOTS).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  const cutoff = new Date();
  cutoff.setDate(1);
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setMonth(cutoff.getMonth() - 2);
  const pending = records.filter((item) => item.sessionId && !item.uploadedAt);
  const pendingIds = new Set(pending.map((item) => item.id));
  const recent = records
    .filter((item) => !pendingIds.has(item.id) && new Date(item.capturedAt) >= cutoff)
    .sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))
    .slice(0, MAX_SCREENSHOTS);
  const keep = [...pending, ...recent];
  const keepIds = new Set(keep.map((item) => item.id));
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(SCREENSHOTS, "readwrite");
    const store = transaction.objectStore(SCREENSHOTS);
    for (const item of records) if (!keepIds.has(item.id)) store.delete(item.id);
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
  db.close();
  return keep.length;
}

async function captureCurrentTab() {
  const saved = await chrome.storage.local.get(["extensionToken", "extensionExpiresAt", "extensionUser", "selectedProject", "tracking", "trackingProject", "activeWorkSessionId", "captureSource"]);
  const project = saved.tracking && saved.trackingProject ? saved.trackingProject : saved.selectedProject;
  if (!saved.extensionToken || !saved.extensionExpiresAt || saved.extensionExpiresAt <= Date.now() || !saved.extensionUser || !project?.id) {
    throw new Error("Sign in and select an assigned project before capturing screenshots.");
  }
  if (!saved.tracking || !saved.activeWorkSessionId) throw new Error("Start the timer before saving a screenshot to the work diary.");
  const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
  if (saved.captureSource === "screen") throw new Error("Full-screen screenshots are captured by the open tracker panel.");
  if (!tab?.id || !tab.windowId) throw new Error("No active browser tab is available.");
  const now = new Date();
  const imageUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: "jpeg", quality: 90 });
  const sourceBlob = await (await fetch(imageUrl)).blob();
  const blob = await compressScreenshotBlob(sourceBlob);
  const record = {
    id: crypto.randomUUID(),
    capturedAt: now.toISOString(),
    projectId: project.id,
    project: project.title,
    projectNumber: project.projectNumber,
    userId: saved.extensionUser.id,
    sessionId: saved.activeWorkSessionId,
    pageTitle: tab.title || "Active tab",
    pageUrl: tab.url || "",
    image: blob,
    size: blob.size
  };
  await saveScreenshot(record);
  const screenshotCount = await pruneScreenshots();
  await chrome.storage.local.set({ screenshotCount, lastCaptureAt: now.toISOString() });
  await playScreenshotAlert();
  await syncPendingScreenshots();
  return record;
}

function startTracking() {
  return serializeSessionOperation(async () => {
  const state = await chrome.storage.local.get(["tracking", "startedAt", "extensionToken", "extensionExpiresAt", "extensionUser", "selectedProject", "captureSource", "pendingWorkSessions", "workNotes"]);
  if (!state.extensionToken || !state.extensionExpiresAt || state.extensionExpiresAt <= Date.now() || !state.selectedProject?.id) {
    throw new Error("Sign in and select an assigned project before starting the timer.");
  }
  if (state.tracking) return state;
  await syncPendingSessions();
  const pending = (await chrome.storage.local.get("pendingWorkSessions")).pendingWorkSessions || [];
  if (pending.some(item => !item.ownerId || item.ownerId === state.extensionUser?.id)) throw new Error("Sync your pending work time before starting a new session.");
  // Verify the current browser session before starting a new tracking run.
  const { apiBaseUrl } = await chrome.storage.local.get("apiBaseUrl");
  let limit;
  try {
    const response = await fetch(`${apiBaseUrl}/api/auth/extension-session`, {
      headers: { Authorization: `Bearer ${state.extensionToken}` }, signal: AbortSignal.timeout(15000),
    });
    if (response.status === 401) throw new Error("Your extension session was replaced. Sign in again.");
    if (!response.ok) throw new Error("Could not verify your extension session.");
    limit = (await response.json()).continuousLimitSeconds;
  } catch (error) {
    throw new Error(error.message || "Connect to the internet to start tracking.");
  }
  if (!Number.isFinite(limit) || limit <= 0) {
    throw new Error("Could not verify the tracking limit.");
  }
  const startedAt = new Date().toISOString();
  const deadline = new Date(startedAt).getTime() + limit * 1000;
  const session = { action: "start", id: crypto.randomUUID(), ownerId: state.extensionUser?.id, projectId: state.selectedProject.id, startedAt, note: state.workNotes?.[state.selectedProject.id] || "" };
  const pendingWorkSessions = Array.isArray(pending) ? pending : [];
  await chrome.storage.local.set({ tracking: true, startedAt, trackingDeadline: deadline, segmentStartedAt: startedAt, activeWorkSessionId: session.id, trackingProject: state.selectedProject, pendingWorkSessions: [...pendingWorkSessions, session].slice(-1000) });
  await chrome.alarms.create(LIMIT_ALARM, { when: deadline });
  chrome.idle.setDetectionInterval(30 * 60);
  await updateTrackingIndicator(true);
  await scheduleNextScreenshot();
  await chrome.alarms.create(SESSION_ALARM, { periodInMinutes: SESSION_INTERVAL_MINUTES });
  await syncPendingSessions();
  return { tracking: true, startedAt };
  });
}

function syncPendingSessions() {
  const next = sessionSyncQueue.then(syncPendingSessionsOnce, syncPendingSessionsOnce);
  sessionSyncQueue = next.catch(() => {});
  return next;
}

async function syncPendingSessionsOnce() {
  const state = await chrome.storage.local.get(["apiBaseUrl", "extensionToken", "extensionExpiresAt", "extensionUser", "pendingWorkSessions"]);
  if (!state.apiBaseUrl || !state.extensionToken || !state.extensionExpiresAt || state.extensionExpiresAt <= Date.now()) return;
  const pending = Array.isArray(state.pendingWorkSessions) ? state.pendingWorkSessions : [];
  if (!pending.length) {
    await chrome.alarms.clear(SYNC_RETRY_ALARM);
    return;
  }
  for (const session of pending) {
    if (session.ownerId && session.ownerId !== state.extensionUser?.id) continue;
    try {
      const response = await fetch(`${state.apiBaseUrl}/api/work-diary/sessions`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${state.extensionToken}`, "Content-Type": "application/json" },
        body: JSON.stringify(session),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) {
        if (response.status === 401) {
          await invalidateExtensionSession();
          return;
        }
        await chrome.storage.local.set({ lastSessionSyncError: response.status === 401 ? "Sign in again to sync saved work time." : "Work hours could not sync yet. They will retry later." });
        if (response.status === 408 || response.status === 429 || response.status >= 500) await chrome.alarms.create(SYNC_RETRY_ALARM, { periodInMinutes: 5 });
        break;
      }
      const remaining = (await chrome.storage.local.get("pendingWorkSessions")).pendingWorkSessions || [];
      await chrome.storage.local.set({ pendingWorkSessions: remaining.filter((item) => item.id !== session.id || item.action !== session.action), lastSessionSyncError: "", lastSessionSyncedAt: new Date().toISOString() });
    } catch {
      await chrome.storage.local.set({ lastSessionSyncError: "Work hours will sync when the connection is available." });
      await chrome.alarms.create(SYNC_RETRY_ALARM, { periodInMinutes: 5 });
      break;
    }
  }
  const { pendingWorkSessions: remaining = [] } = await chrome.storage.local.get("pendingWorkSessions");
  if (!remaining.length) await chrome.alarms.clear(SYNC_RETRY_ALARM);
  await syncPendingScreenshots();
}

// Revocation is immediate on the server. This browser signs out at its next
// existing sync/check, without sending its queued data under another account.
async function invalidateExtensionSession() {
  const state = await chrome.storage.local.get(["captureSource", "pendingWorkSessions"]);
  if (state.captureSource === "screen") await stopFullScreenCapture().catch(() => {});
  await Promise.all([CAPTURE_ALARM, SESSION_ALARM, LIMIT_ALARM, SYNC_RETRY_ALARM, SCREENSHOT_SYNC_RETRY_ALARM].map(name => chrome.alarms.clear(name)));
  await chrome.storage.local.set({
    revokedPendingWorkSessions: state.pendingWorkSessions || [],
    pendingWorkSessions: [], tracking: false, startedAt: null, segmentStartedAt: null,
    trackingDeadline: null, activeWorkSessionId: null, trackingProject: null,
    lastCaptureError: "This account signed in on another browser. Sign in again to track.",
  });
  await chrome.storage.local.remove(["extensionToken", "extensionExpiresAt", "extensionUser", "selectedProject"]);
  await updateTrackingIndicator(false);
}

async function verifyTrackingSession() {
  const state = await chrome.storage.local.get(["apiBaseUrl", "extensionToken", "tracking", "trackingDeadline"]);
  if (!state.tracking) return false;
  if (state.trackingDeadline && Date.now() >= state.trackingDeadline) {
    await stopTracking(state.trackingDeadline);
    await chrome.storage.local.set({ lastCaptureError: "12-hour tracking run ended. Start manually to continue." });
    return false;
  }
  if (!state.apiBaseUrl || !state.extensionToken) return false;
  try {
    const response = await fetch(`${state.apiBaseUrl}/api/auth/extension-session?check=1`, {
      headers: { Authorization: `Bearer ${state.extensionToken}` }, signal: AbortSignal.timeout(15000),
    });
    if (response.status === 401) { await invalidateExtensionSession(); return false; }
  } catch { /* Keep local tracking during a connection outage. */ }
  return true;
}

chrome.idle.onStateChanged.addListener(async state => {
  if (state !== "idle" && state !== "locked") return;
  const { tracking } = await chrome.storage.local.get("tracking");
  if (!tracking) return;
  await stopTracking();
  await chrome.storage.local.set({ lastCaptureError: "Tracking stopped due to inactivity or screen lock. Start manually to continue." });
});

async function saveFinalSession(state, endedAt) {
  const segmentStartedAt = state.segmentStartedAt || state.startedAt;
  if (!state.tracking || !state.startedAt || !segmentStartedAt || !state.trackingProject?.id || !state.extensionUser?.id) return 0;
  const startedMs = new Date(segmentStartedAt).getTime();
  const endedMs = new Date(endedAt).getTime();
  if (!Number.isFinite(startedMs) || !Number.isFinite(endedMs) || endedMs < startedMs) return 0;
  const pendingWorkSessions = Array.isArray(state.pendingWorkSessions) ? state.pendingWorkSessions : [];
  const session = {
    action: state.activeWorkSessionId ? "stop" : "complete",
    ownerId: state.extensionUser.id,
    id: state.activeWorkSessionId || crypto.randomUUID(),
    projectId: state.trackingProject.id,
    startedAt: new Date(startedMs).toISOString(),
    endedAt: new Date(endedMs).toISOString(),
    durationSeconds: Math.floor((endedMs - startedMs) / 1000),
    note: state.workNotes?.[state.trackingProject.id] || "",
  };
  await chrome.storage.local.set({
    segmentStartedAt: null,
    pendingWorkSessions: [...pendingWorkSessions, session].slice(-1000),
  });
  return 1;
}

function saveCompletedSegments() {
  return serializeSessionOperation(async () => {
    const state = await chrome.storage.local.get(["tracking", "startedAt", "segmentStartedAt", "activeWorkSessionId", "trackingProject", "extensionUser", "pendingWorkSessions", "workNotes"]);
    const segmentStartedAt = state.segmentStartedAt || state.startedAt;
    if (!state.tracking || !state.startedAt || !segmentStartedAt || !state.trackingProject?.id || !state.extensionUser?.id) return 0;
    const now = Date.now();
    let cursor = new Date(segmentStartedAt).getTime();
    if (!Number.isFinite(cursor)) return 0;
    let activeWorkSessionId = state.activeWorkSessionId || null;
    const added = [];
    while (now - cursor >= SESSION_INTERVAL_MS) {
      const endedAt = new Date(cursor + SESSION_INTERVAL_MS).toISOString();
      const nextSessionId = crypto.randomUUID();
      const note = state.workNotes?.[state.trackingProject.id] || "";
      if (activeWorkSessionId) {
        added.push({ action: "rollover", id: activeWorkSessionId, nextSessionId, projectId: state.trackingProject.id, startedAt: new Date(cursor).toISOString(), endedAt, note });
      } else {
        added.push({ action: "complete", id: crypto.randomUUID(), projectId: state.trackingProject.id, startedAt: new Date(cursor).toISOString(), endedAt, note });
        added.push({ action: "start", id: nextSessionId, projectId: state.trackingProject.id, startedAt: endedAt, note });
      }
      activeWorkSessionId = nextSessionId;
      cursor += SESSION_INTERVAL_MS;
    }
    if (!added.length) return 0;
    const pendingWorkSessions = Array.isArray(state.pendingWorkSessions) ? state.pendingWorkSessions : [];
    await chrome.storage.local.set({ segmentStartedAt: new Date(cursor).toISOString(), activeWorkSessionId, pendingWorkSessions: [...pendingWorkSessions, ...added.map(item => ({ ...item, ownerId: state.extensionUser.id }))].slice(-1000) });
    await syncPendingSessions();
    return added.length;
  });
}

function stopTracking(endTime = Date.now()) {
  return serializeSessionOperation(async () => {
  const state = await chrome.storage.local.get(["tracking", "startedAt", "trackingDeadline", "segmentStartedAt", "activeWorkSessionId", "trackingProject", "extensionUser", "pendingWorkSessions", "workNotes", "captureSource"]);
  if (state.captureSource === "screen") await stopFullScreenCapture();
  await chrome.alarms.clear(CAPTURE_ALARM);
  await chrome.alarms.clear(SESSION_ALARM);
  await chrome.alarms.clear(LIMIT_ALARM);
  const cutoff = Math.min(typeof endTime === "number" ? endTime : Date.now(), state.trackingDeadline || Infinity);
  await saveFinalSession(state, new Date(cutoff).toISOString());
  await chrome.storage.local.set({ tracking: false, startedAt: null, trackingDeadline: null, segmentStartedAt: null, activeWorkSessionId: null, trackingProject: null });
  await updateTrackingIndicator(false);
  await syncPendingSessions();
  await syncPendingScreenshots();
  return { tracking: false };
  });
}

chrome.runtime.onInstalled.addListener(async () => {
  await chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  await chrome.alarms.clear("visionary-session-sync");
  await chrome.storage.local.remove("workSessions");
  let state = await chrome.storage.local.get(["tracking", "captureSource", "trackingDeadline", "segmentStartedAt", "startedAt"]);
  if (state.tracking && !state.trackingDeadline) {
    const checkpoint = new Date(state.segmentStartedAt || state.startedAt).getTime();
    await stopTracking(Number.isFinite(checkpoint) ? checkpoint : Date.now());
    state = { ...state, tracking: false };
  }
  await updateTrackingIndicator(Boolean(state.tracking));
  if (state.tracking) {
    if (state.captureSource !== "screen") await scheduleNextScreenshot();
    await chrome.alarms.create(SESSION_ALARM, { periodInMinutes: SESSION_INTERVAL_MINUTES });
  }
  await syncPendingScreenshots();
});

chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

chrome.tabs.onRemoved.addListener(async (tabId) => {
  const state = await chrome.storage.local.get(["captureTabId", "tracking"]);
  if (state.captureTabId !== tabId) return;
  await chrome.storage.local.remove("captureTabId");
  if (state.tracking) {
    await chrome.storage.local.set({ lastCaptureError: "The screen capture tab was closed. The timer is still running, but screenshots have paused." });
  }
});

chrome.runtime.onStartup.addListener(async () => {
  await chrome.alarms.clear("visionary-session-sync");
  const state = await chrome.storage.local.get(["tracking", "captureSource"]);
  await updateTrackingIndicator(Boolean(state.tracking));
  if (state.tracking) {
    const saved = await chrome.storage.local.get(["segmentStartedAt", "startedAt"]);
    const lastCheckpoint = new Date(saved.segmentStartedAt || saved.startedAt).getTime();
    await stopTracking(Number.isFinite(lastCheckpoint) ? lastCheckpoint : Date.now());
    await chrome.storage.local.set({ lastCaptureError: "Tracking stopped when Chrome restarted. Start manually to continue." });
  }
  await syncPendingSessions();
  await syncPendingScreenshots();
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === LIMIT_ALARM) {
    const { tracking, trackingDeadline } = await chrome.storage.local.get(["tracking", "trackingDeadline"]);
    if (tracking) {
      await stopTracking(trackingDeadline || Date.now());
      await chrome.storage.local.set({ lastCaptureError: "12-hour tracking run ended. Start manually to continue." });
    }
    return;
  }
  if (alarm.name === SCREENSHOT_SYNC_RETRY_ALARM) {
    await syncPendingScreenshots();
    return;
  }
  if (alarm.name === SYNC_RETRY_ALARM) {
    await syncPendingSessions();
    return;
  }
  if (alarm.name === SESSION_ALARM) {
    const { tracking, extensionExpiresAt } = await chrome.storage.local.get(["tracking", "extensionExpiresAt"]);
    if (!tracking) return;
    if (!extensionExpiresAt || extensionExpiresAt <= Date.now()) {
      await stopTracking();
      await chrome.storage.local.set({ lastCaptureError: "Your extension session expired. Sign in again to continue tracking." });
      return;
    }
    if (await verifyTrackingSession()) await saveCompletedSegments();
    return;
  }
  if (alarm.name !== CAPTURE_ALARM) return;
  if (!(await verifyTrackingSession())) return;
  const { tracking, extensionExpiresAt, captureSource } = await chrome.storage.local.get(["tracking", "extensionExpiresAt", "captureSource"]);
  if (!tracking) return;
  if (captureSource === "screen") return;
  if (!extensionExpiresAt || extensionExpiresAt <= Date.now()) {
    await stopTracking();
    await chrome.storage.local.set({ lastCaptureError: "Your extension session expired. Sign in again to continue tracking." });
    return;
  }
  try {
    await captureCurrentTab();
    await chrome.storage.local.set({ lastCaptureError: "" });
  } catch (error) {
    await chrome.storage.local.set({ lastCaptureError: error.message || "Screenshot capture failed." });
  } finally {
    const state = await chrome.storage.local.get(["tracking", "captureSource"]);
    if (state.tracking && state.captureSource !== "screen") await scheduleNextScreenshot();
  }
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.target === "offscreen" || message?.target === "capture") return false;
  if (message?.action === "play-screenshot-sound" && sender.url === chrome.runtime.getURL("offscreen.html")) return false;
  const action = message?.action;
  if (action === "get-fullscreen-capture-context") {
    chrome.storage.local.get(["tracking", "trackingProject", "extensionUser", "activeWorkSessionId"]).then((state) => {
      if (!state.tracking || !state.trackingProject?.id || !state.extensionUser?.id || !state.activeWorkSessionId) {
        sendResponse({ ok: false, error: "There is no active work session for this screen capture." });
        return;
      }
      sendResponse({ ok: true, result: {
        project: state.trackingProject,
        userId: state.extensionUser.id,
        sessionId: state.activeWorkSessionId,
      } });
    }).catch((error) => sendResponse({ ok: false, error: error.message || "Could not read the active work session." }));
    return true;
  }
  if (action === "process-fullscreen-screenshot") {
    (async () => {
      if (!(await verifyTrackingSession())) return { screenshotCount: 0 };
      const screenshotCount = await pruneScreenshots();
      await chrome.storage.local.set({ screenshotCount, lastCaptureAt: message.capturedAt, lastCaptureError: "" });
      await playScreenshotAlert();
      await syncPendingScreenshots();
      return { screenshotCount };
    })().then((result) => sendResponse({ ok: true, result }))
      .catch((error) => sendResponse({ ok: false, error: error.message || "Could not finish saving this screenshot." }));
    return true;
  }
  if (action === "report-fullscreen-capture-error") {
    chrome.storage.local.set({ lastCaptureError: message.error || "Full-screen capture failed." })
      .then(() => sendResponse({ ok: true }))
      .catch(() => sendResponse({ ok: false }));
    return true;
  }
  const operation = action === "start" ? startTracking()
    : action === "stop" ? stopTracking()
      : action === "capture" ? captureCurrentTab()
        : action === "start-fullscreen-capture" ? startFullScreenCapture(message.captureTabId)
          : action === "stop-fullscreen-capture" ? stopFullScreenCapture()
        : action === "sync-screenshots" ? syncPendingScreenshots()
        : action === "request-screenshot-sound" ? playScreenshotAlert()
        : action === "prune" ? pruneScreenshots()
          : action === "sync" ? syncPendingSessions()
        : Promise.reject(new Error("Unknown action."));
  operation.then((result) => sendResponse({ ok: true, result }))
    .catch((error) => sendResponse({ ok: false, error: error.message || "Something went wrong." }));
  return true;
});
