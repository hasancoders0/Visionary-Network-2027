const APP_BASE_URL = "https://vnet-it.com";
const loginView = document.getElementById("loginView");
const trackerView = document.getElementById("trackerView");
const accountHeader = document.getElementById("accountHeader");
const loginForm = document.getElementById("loginForm");
const identityInput = document.getElementById("identity");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginButton");
const signOutButton = document.getElementById("signOutButton");
const userName = document.getElementById("userName");
const userTitle = document.getElementById("userTitle");
const userInitials = document.getElementById("userInitials");
const projectListView = document.getElementById("projectListView");
const projectDetailView = document.getElementById("projectDetailView");
const projectRows = document.getElementById("projectRows");
const noProjects = document.getElementById("noProjects");
const detailProjectName = document.getElementById("detailProjectName");
const backProjects = document.getElementById("backProjects");
const trackingToggle = document.getElementById("trackingToggle");
const onlineStatus = document.getElementById("onlineStatus");
const currentSession = document.getElementById("currentSession");
const todayTotal = document.getElementById("todayTotal");
const weekTotal = document.getElementById("weekTotal");
const workNote = document.getElementById("workNote");
const latestCapture = document.getElementById("latestCapture");
const captureEmpty = document.getElementById("captureEmpty");
const captureTime = document.getElementById("captureTime");
const viewDiaryButton = document.getElementById("viewDiaryButton");
const message = document.getElementById("message");
const syncAlert = document.getElementById("syncAlert");
const captureSource = document.getElementById("captureSource");
let projects = [];
let currentUser = null;
let selectedProject = null;
let tracking = false;
let startedAt = null;
let trackingProject = null;
let databaseTotals = { projectId: null, todaySeconds: 0, weekSeconds: 0 };
let ticker;
let noteSaveTimer;
let pendingNote = null;
let noteSaveQueue = Promise.resolve();

function flushWorkNote() {
  clearTimeout(noteSaveTimer);
  if (!pendingNote) return noteSaveQueue;
  const { projectId, value } = pendingNote;
  pendingNote = null;
  noteSaveQueue = noteSaveQueue.catch(() => {}).then(async () => {
    const { workNotes = {} } = await chrome.storage.local.get("workNotes");
    workNotes[projectId] = value;
    await chrome.storage.local.set({ workNotes });
  });
  return noteSaveQueue;
}
let latestImageUrl = null;
let captureAudioContext = null;
let preparedCaptureTab = null;
let preparedCaptureTabId = null;
let captureTabPreparation = null;

function prepareCaptureSound() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    captureAudioContext ??= new AudioContextClass();
    if (captureAudioContext.state === "suspended") void captureAudioContext.resume();
  } catch {}
}

function playCaptureSound() {
  try {
    prepareCaptureSound();
    if (!captureAudioContext) return;
    const oscillator = captureAudioContext.createOscillator();
    const gain = captureAudioContext.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, captureAudioContext.currentTime);
    gain.gain.setValueAtTime(0.0001, captureAudioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.16, captureAudioContext.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, captureAudioContext.currentTime + 0.2);
    oscillator.connect(gain);
    gain.connect(captureAudioContext.destination);
    oscillator.start();
    oscillator.stop(captureAudioContext.currentTime + 0.21);
  } catch {}
}

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
  if (text) setTimeout(() => { if (message.textContent === text) message.textContent = ""; }, isError ? 15000 : 5000);
}

async function refreshSyncAlert() {
  const state = await chrome.storage.local.get(["lastSessionSyncError", "lastScreenshotSyncError", "lastCaptureError"]);
  const errors = [...new Set([state.lastSessionSyncError, state.lastScreenshotSyncError, state.lastCaptureError].filter(Boolean))];
  syncAlert.textContent = errors.join(" ");
  syncAlert.hidden = !errors.length;
}

function send(action, data = {}) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action, ...data }, (response) => {
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
      if (!response?.ok) return reject(new Error(response?.error || "Action failed."));
      resolve(response.result);
    });
  });
}

function chooseFullScreen() {
  const tab = preparedCaptureTab;
  if (!tab) return Promise.reject(new Error("Screen capture is preparing. Try again in a moment."));
  return new Promise((resolve, reject) => {
    try {
      // Bind the permission result to the capture page that will consume the stream.
      // Open the picker directly from this click handler to preserve the user gesture.
      chrome.desktopCapture.chooseDesktopMedia(["screen"], tab, (streamId) => {
        const chromeError = chrome.runtime.lastError?.message;
        if (chromeError) return reject(new Error(chromeError));
        if (!streamId) return reject(new Error("Screen sharing was cancelled. Start again and choose a screen in Chrome's permission window."));
        chrome.runtime.sendMessage({ target: "capture", captureTabId: tab.id, action: "start-fullscreen-capture", streamId }, (response) => {
          if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
          if (!response?.ok) return reject(new Error(response?.error || "Chrome could not start screen capture."));
          preparedCaptureTab = null;
          preparedCaptureTabId = null;
          resolve(tab.id);
        });
      });
    } catch (error) {
      reject(error);
      return;
    }
    // Bring the permission page and its browser window forward while Chrome shows the picker.
    void chrome.windows.update(tab.windowId, { focused: true }).catch(() => {});
    void chrome.tabs.update(tab.id, { active: true }).catch(() => {});
  });
}

function prepareCaptureTab() {
  if (preparedCaptureTab) return Promise.resolve(preparedCaptureTab);
  if (captureTabPreparation) return captureTabPreparation;
  captureTabPreparation = (async () => {
    const url = chrome.runtime.getURL("capture.html");
    const existing = await chrome.tabs.query({ url });
    const tab = existing[0] || await chrome.tabs.create({ url, active: false });
    preparedCaptureTabId = tab.id;
    await waitForCaptureTab(tab.id);
    preparedCaptureTab = await chrome.tabs.get(tab.id);
    return preparedCaptureTab;
  })().finally(() => { captureTabPreparation = null; });
  return captureTabPreparation;
}

function waitForCaptureTab(tabId) {
  return new Promise((resolve, reject) => {
    const finish = (error) => {
      clearTimeout(timeout);
      chrome.tabs.onUpdated.removeListener(onUpdated);
      if (error) reject(error);
      else resolve();
    };
    const timeout = setTimeout(() => finish(new Error("The background capture page did not finish loading.")), 10000);
    function onUpdated(updatedTabId, changeInfo) {
      if (updatedTabId === tabId && changeInfo.status === "complete") finish();
    }
    chrome.tabs.onUpdated.addListener(onUpdated);
    chrome.tabs.get(tabId).then((tab) => {
      if (tab.status === "complete") finish();
    }).catch((error) => finish(error));
  });
}

chrome.tabs.onRemoved.addListener((tabId) => {
  if (tabId !== preparedCaptureTabId) return;
  preparedCaptureTab = null;
  preparedCaptureTabId = null;
});

async function requestApi(baseUrl, path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers, cache: "no-store" });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "The app server could not complete this request.");
  return body;
}

function isPreviousLocalAppUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname);
  } catch {
    return false;
  }
}

function avatarFor(user) {
  userName.textContent = user.name || user.email;
  userTitle.textContent = user.title || user.role.toLowerCase().replaceAll("_", " ");
  userInitials.textContent = (user.name || user.email || "U").split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
  userInitials.hidden = false;
}

function isActiveProject(project) {
  const status = `${project.status || ""} ${project.data?.status || ""}`.toUpperCase();
  return !status.includes("COMPLETED") && !status.includes("CANCELLED");
}

function renderProjects() {
  projectRows.replaceChildren();
  const activeProjects = projects.filter(isActiveProject);
  noProjects.hidden = activeProjects.length > 0;
  for (const project of activeProjects) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "project-row";
    const copy = document.createElement("span");
    copy.className = "project-row-copy";
    const number = document.createElement("span");
    number.className = "project-number";
    number.textContent = `#${project.data?.projectNumber || "—"}`;
    const name = document.createElement("strong");
    name.textContent = project.title;
    copy.append(number, name);
    const badge = document.createElement("span");
    badge.className = "project-status";
    badge.textContent = project.data?.status || project.status || "Active";
    const arrow = document.createElement("span");
    arrow.className = "row-arrow";
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "›";
    button.append(copy, badge, arrow);
    button.disabled = tracking && project.id !== trackingProject?.id;
    button.addEventListener("click", () => openProject(project));
    projectRows.append(button);
  }
}

function setView(view) {
  projectListView.hidden = view !== "list";
  projectDetailView.hidden = view !== "detail";
}

function openProject(project) {
  if (tracking && project.id !== trackingProject?.id) {
    showMessage("Stop the current session before switching projects.", true);
    return;
  }
  void flushWorkNote().catch((error) => showMessage(error.message, true));
  selectedProject = project;
  databaseTotals = { projectId: project.id, todaySeconds: 0, weekSeconds: 0 };
  const compactProject = { id: project.id, title: project.title, projectNumber: project.data?.projectNumber, projectSlug: project.data?.projectSlug };
  chrome.storage.local.set({ selectedProject: compactProject });
  detailProjectName.textContent = project.title;
  setView("detail");
  loadWorkNote(project.id);
  refreshLatestCapture(project.id);
  refreshState();
  refreshDatabaseTotals(project.id).catch((error) => showMessage(error.message, true));
  chrome.storage.local.get("tracking").then((state) => {
    if (!state.tracking && captureSource.value === "screen") prepareCaptureTab().catch((error) => showMessage(error.message, true));
  });
}

function formatDuration(totalSeconds) {
  const totalMinutes = Math.max(0, Math.floor(totalSeconds / 60));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  return `${hours}h ${String(minutes).padStart(2, "0")}m`;
}

async function refreshDatabaseTotals(projectId) {
  const { apiBaseUrl, extensionToken } = await chrome.storage.local.get(["apiBaseUrl", "extensionToken"]);
  if (!apiBaseUrl || !extensionToken) throw new Error("Sign in to load work-time totals.");
  const query = new URLSearchParams({ projectId });
  const totals = await requestApi(apiBaseUrl, `/api/work-diary/sessions?${query}`, { token: extensionToken });
  if (selectedProject?.id !== projectId) return;
  databaseTotals = { projectId, todaySeconds: totals.todaySeconds || 0, weekSeconds: totals.weekSeconds || 0 };
  renderSessionStats();
}

function renderSessionStats() {
  const now = new Date();
  const projectId = selectedProject?.id;
  const elapsed = tracking && trackingProject?.id === projectId && startedAt
    ? (now.getTime() - new Date(startedAt).getTime()) / 1000
    : 0;
  currentSession.textContent = formatDuration(elapsed);
  onlineStatus.textContent = tracking && trackingProject?.id === projectId ? "Online" : "Offline";
  trackingToggle.checked = tracking && trackingProject?.id === projectId;
  if (projectId) {
    const totals = databaseTotals.projectId === projectId ? databaseTotals : { todaySeconds: 0, weekSeconds: 0 };
    todayTotal.textContent = formatDuration(totals.todaySeconds);
    weekTotal.textContent = formatDuration(totals.weekSeconds);
  } else {
    todayTotal.textContent = "0h 00m";
    weekTotal.textContent = "0h 00m";
  }
  backProjects.disabled = tracking;
  backProjects.title = tracking ? "Stop tracking before changing projects" : "Back to active projects";
  captureSource.disabled = tracking;
  renderProjects();
}

async function refreshState() {
  const state = await chrome.storage.local.get(["tracking", "startedAt", "trackingProject"]);
  tracking = Boolean(state.tracking);
  startedAt = state.startedAt || null;
  trackingProject = state.trackingProject || null;
  renderSessionStats();
  if (ticker) clearInterval(ticker);
  if (tracking) ticker = setInterval(renderSessionStats, 1000);
}

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("visionary-work-tracker", 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains("screenshots")) request.result.createObjectStore("screenshots", { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function refreshLatestCapture(projectId) {
  const db = await openDatabase();
  const records = await new Promise((resolve, reject) => {
    const request = db.transaction("screenshots", "readonly").objectStore("screenshots").getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  db.close();
  const latest = records.filter((record) => record.projectId === projectId).sort((a, b) => b.capturedAt.localeCompare(a.capturedAt))[0];
  if (latestImageUrl) URL.revokeObjectURL(latestImageUrl);
  if (!latest) {
    latestCapture.hidden = true;
    captureEmpty.hidden = false;
    captureTime.textContent = "";
    return;
  }
  latestImageUrl = URL.createObjectURL(latest.image);
  latestCapture.src = latestImageUrl;
  latestCapture.hidden = false;
  captureEmpty.hidden = true;
  captureTime.textContent = new Date(latest.capturedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

async function loadWorkNote(projectId) {
  await noteSaveQueue;
  const { workNotes = {} } = await chrome.storage.local.get("workNotes");
  if (selectedProject?.id === projectId && !pendingNote) workNote.value = workNotes[projectId] || "";
}

async function loadProjects(baseUrl, token, preferredProjectId, openSavedProject = false) {
  await send("sync").catch(() => {});
  await send("sync-screenshots").catch(() => {});
  const { records } = await requestApi(baseUrl, "/api/workspace-records/projects?forExtension=true", { token });
  projects = Array.isArray(records) ? records.filter(isActiveProject) : [];
  renderProjects();
  const state = await chrome.storage.local.get(["selectedProject", "trackingProject", "tracking"]);
  const targetId = state.tracking ? state.trackingProject?.id : preferredProjectId || state.selectedProject?.id;
  const target = projects.find((project) => project.id === targetId);
  if (target && (openSavedProject || state.tracking)) openProject(target);
  else setView("list");
  await refreshState();
}

async function clearLocalSession() {
  await flushWorkNote();
  const state = await chrome.storage.local.get(["tracking", "apiBaseUrl", "extensionToken"]);
  if (state.tracking) await send("stop").catch(() => {});
  if (state.apiBaseUrl && state.extensionToken) {
    await requestApi(state.apiBaseUrl, "/api/auth/extension-logout", { token: state.extensionToken, method: "POST" }).catch(() => {});
  }
  await chrome.storage.local.remove(["extensionToken", "extensionExpiresAt", "extensionUser", "selectedProject"]);
  projects = [];
  selectedProject = null;
  trackerView.hidden = true;
  loginView.hidden = false;
  accountHeader.hidden = true;
  projectRows.replaceChildren();
  projectDetailView.hidden = true;
  projectListView.hidden = false;
}

async function loadCaptureSource() {
  const saved = await chrome.storage.local.get("captureSource");
  const savedSource = saved.captureSource || "screen";
  captureSource.value = savedSource === "tab" ? "tab" : "screen";
  if (!saved.captureSource) await chrome.storage.local.set({ captureSource: "screen" });
}

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  loginButton.disabled = true;
  try {
    const baseUrl = APP_BASE_URL;
    const { token, user, expiresAt } = await requestApi(baseUrl, "/api/auth/extension-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ identity: identityInput.value, password: passwordInput.value })
    });
    if (!token || !user) throw new Error("The server did not return a valid sign-in session.");
    passwordInput.value = "";
    currentUser = user;
    avatarFor(user);
    accountHeader.hidden = false;
    trackerView.hidden = false;
    loginView.hidden = true;
    await chrome.storage.local.set({ apiBaseUrl: baseUrl, extensionToken: token, extensionExpiresAt: expiresAt, extensionUser: user });
    await loadCaptureSource();
    await loadProjects(baseUrl, token, null);
    showMessage("Choose an active project.");
  } catch (error) { showMessage(error.message, true); }
  finally { loginButton.disabled = false; }
});

signOutButton.addEventListener("click", async () => {
  await clearLocalSession();
  currentUser = null;
  showMessage("Signed out on this device.");
});

backProjects.addEventListener("click", () => {
  if (tracking) return;
  setView("list");
});

trackingToggle.addEventListener("change", async () => {
  trackingToggle.disabled = true;
  let startCommitted = false;
  let captureTabId = null;
  try {
    await flushWorkNote();
    const shouldStart = trackingToggle.checked;
    if (shouldStart) prepareCaptureSound();
    const source = captureSource.value;
    if (shouldStart && source === "screen") {
      if (!preparedCaptureTab) {
        showMessage("Screen capture is preparing. Try again in a moment.", true);
        trackingToggle.checked = false;
        await refreshState();
        return;
      }
      captureTabId = await chooseFullScreen();
    }
    await send(shouldStart ? "start" : "stop");
    startCommitted = shouldStart;
    if (shouldStart && source === "screen") await send("start-fullscreen-capture", { captureTabId });
    await refreshState();
    if (shouldStart) {
      let totalsError = "";
      if (selectedProject) {
        try { await refreshDatabaseTotals(selectedProject.id); }
        catch (error) { totalsError = error.message; }
      }
      const syncState = await chrome.storage.local.get(["pendingWorkSessions", "lastSessionSyncError", "lastScreenshotSyncError"]);
      if (syncState.lastSessionSyncError) showMessage(syncState.lastSessionSyncError, true);
      else if (syncState.pendingWorkSessions?.length) showMessage("Tracking started. The session will sync when the connection is available.");
      else if (syncState.lastScreenshotSyncError) showMessage(syncState.lastScreenshotSyncError, true);
      else if (totalsError) showMessage(totalsError, true);
      else showMessage("Tracking session started and recorded in the database.");
    } else {
      let totalsUpdated = true;
      if (selectedProject) {
        try { await refreshDatabaseTotals(selectedProject.id); }
        catch (error) { totalsUpdated = false; showMessage(error.message, true); }
      }
      const syncState = await chrome.storage.local.get(["pendingWorkSessions", "lastSessionSyncError", "lastScreenshotSyncError"]);
      if (syncState.lastSessionSyncError) showMessage(syncState.lastSessionSyncError, true);
      else if (syncState.pendingWorkSessions?.length) showMessage("Time saved on this device and will sync when the connection is available.");
      else if (syncState.lastScreenshotSyncError) showMessage(syncState.lastScreenshotSyncError, true);
      else if (totalsUpdated) showMessage("Work time saved to the database.");
    }
  } catch (error) {
    if (startCommitted) await send("stop").catch(() => {});
    const abandonedCaptureTabId = captureTabId || (!tracking ? preparedCaptureTabId : null);
    if (abandonedCaptureTabId) {
      await chrome.runtime.sendMessage({ target: "capture", captureTabId: abandonedCaptureTabId, action: "stop-fullscreen-capture" }).catch(() => {});
      await chrome.tabs.remove(abandonedCaptureTabId).catch(() => {});
      preparedCaptureTabId = null;
    }
    showMessage(error.message, true);
    await refreshState();
  } finally { trackingToggle.disabled = false; }
});

captureSource.addEventListener("change", async () => {
  if (tracking) {
    const { captureSource: savedSource = "tab" } = await chrome.storage.local.get("captureSource");
    captureSource.value = savedSource;
    showMessage("Stop the current session before changing capture permission.", true);
    return;
  }
  await chrome.storage.local.set({ captureSource: captureSource.value });
  if (captureSource.value === "screen" && selectedProject) {
    prepareCaptureTab().catch((error) => showMessage(error.message, true));
  } else if (captureSource.value === "tab" && preparedCaptureTabId) {
    const tabId = preparedCaptureTabId;
    preparedCaptureTab = null;
    preparedCaptureTabId = null;
    await chrome.tabs.remove(tabId).catch(() => {});
  }
});

workNote.addEventListener("input", () => {
  if (!selectedProject) return;
  pendingNote = { projectId: selectedProject.id, value: workNote.value };
  clearTimeout(noteSaveTimer);
  noteSaveTimer = setTimeout(() => { void flushWorkNote().catch((error) => showMessage(error.message, true)); }, 300);
});

viewDiaryButton.addEventListener("click", async () => {
  if (!selectedProject) return;
  const { apiBaseUrl } = await chrome.storage.local.get("apiBaseUrl");
  const slug = selectedProject.data?.projectSlug;
  if (!apiBaseUrl || !slug) return showMessage("This project diary link is not available yet.", true);
  await chrome.tabs.create({ url: `${apiBaseUrl}/projects/${encodeURIComponent(slug)}` });
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== "local") return;
  if (changes.extensionToken && !changes.extensionToken.newValue) {
    currentUser = null;
    selectedProject = null;
    loginView.hidden = false;
    trackerView.hidden = true;
    accountHeader.hidden = true;
  }
  if (changes.lastSessionSyncError || changes.lastScreenshotSyncError || changes.lastCaptureError) void refreshSyncAlert();
  refreshState();
  if (changes.lastCaptureAt && selectedProject) refreshLatestCapture(selectedProject.id);
  if (changes.lastCaptureError?.newValue) showMessage(changes.lastCaptureError.newValue, true);
  if (changes.lastScreenshotSyncError?.newValue) showMessage(changes.lastScreenshotSyncError.newValue, true);
  if (changes.lastSessionSyncedAt && selectedProject) refreshDatabaseTotals(selectedProject.id).catch((error) => showMessage(error.message, true));
});

chrome.runtime.onMessage.addListener((incoming) => {
  if (incoming?.action === "play-screenshot-sound-fallback") playCaptureSound();
});

async function initialize() {
  await refreshSyncAlert();
  const saved = await chrome.storage.local.get(["apiBaseUrl", "extensionToken", "extensionExpiresAt", "extensionUser", "selectedProject", "tracking"]);
  if (!saved.tracking && saved.apiBaseUrl && saved.apiBaseUrl.replace(/\/$/, "") !== APP_BASE_URL) {
    // When upgrading from the old localhost default, release that server-side
    // lock before replacing the saved token. Only contact known local hosts.
    if (saved.extensionToken && isPreviousLocalAppUrl(saved.apiBaseUrl)) {
      await requestApi(saved.apiBaseUrl, "/api/auth/extension-logout", { token: saved.extensionToken, method: "POST" }).catch(() => {});
    }
    await chrome.storage.local.remove(["extensionToken", "extensionExpiresAt", "extensionUser", "selectedProject"]);
    await chrome.storage.local.set({ apiBaseUrl: APP_BASE_URL });
    loginView.hidden = false;
    trackerView.hidden = true;
    return;
  }
  if (!saved.extensionToken || !saved.apiBaseUrl) {
    await chrome.storage.local.set({ apiBaseUrl: APP_BASE_URL });
    loginView.hidden = false;
    trackerView.hidden = true;
    return;
  }
  try {
    const { user } = await requestApi(saved.apiBaseUrl, "/api/auth/extension-session", { token: saved.extensionToken });
    currentUser = user;
    avatarFor(user);
    await chrome.storage.local.set({ extensionUser: user, extensionExpiresAt: saved.extensionExpiresAt });
    await loadCaptureSource();
    accountHeader.hidden = false;
    trackerView.hidden = false;
    loginView.hidden = true;
    await loadProjects(saved.apiBaseUrl, saved.extensionToken, saved.selectedProject?.id, true);
  } catch (error) {
    if (/session has expired/i.test(error.message)) await clearLocalSession();
    loginView.hidden = false;
    trackerView.hidden = true;
    showMessage(error.message, true);
  }
}

initialize().catch((error) => showMessage(error.message, true));


