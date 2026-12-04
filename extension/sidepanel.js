const loginView = document.getElementById("loginView");
const trackerView = document.getElementById("trackerView");
const accountHeader = document.getElementById("accountHeader");
const loginForm = document.getElementById("loginForm");
const apiUrlInput = document.getElementById("apiUrl");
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
const captureSource = document.getElementById("captureSource");
const CAPTURE_INTERVAL_MS = 60 * 1000;
let projects = [];
let currentUser = null;
let selectedProject = null;
let tracking = false;
let startedAt = null;
let trackingProject = null;
let databaseTotals = { projectId: null, todaySeconds: 0, weekSeconds: 0 };
let ticker;
let noteSaveTimer;
let latestImageUrl = null;
let fullScreenStream = null;
let fullScreenVideo = null;
let fullScreenCaptureTimer = null;
let fullScreenCaptureBusy = false;

function showMessage(text, isError = false) {
  message.textContent = text;
  message.classList.toggle("error", isError);
  if (text) setTimeout(() => { if (message.textContent === text) message.textContent = ""; }, 5000);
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
  return new Promise((resolve, reject) => {
    chrome.desktopCapture.chooseDesktopMedia(["screen"], (streamId) => {
      if (!streamId) return reject(new Error("Full-screen permission was cancelled."));
      navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { mandatory: { chromeMediaSource: "desktop", chromeMediaSourceId: streamId } }
      }).then(async (stream) => {
        fullScreenStream = stream;
        fullScreenVideo = document.createElement("video");
        fullScreenVideo.autoplay = true;
        fullScreenVideo.muted = true;
        fullScreenVideo.playsInline = true;
        fullScreenVideo.srcObject = stream;
        await fullScreenVideo.play();
        await new Promise((ready, fail) => {
          if (fullScreenVideo.videoWidth && fullScreenVideo.videoHeight) return ready();
          const timeout = setTimeout(() => fail(new Error("The selected screen did not become available.")), 5000);
          fullScreenVideo.addEventListener("loadedmetadata", () => { clearTimeout(timeout); ready(); }, { once: true });
        });
        for (const track of stream.getTracks()) track.addEventListener("ended", () => {
          if (fullScreenStream !== stream) return;
          releaseFullScreenStream();
          send("stop").catch(() => {});
          showMessage("Full-screen permission ended. Start tracking again to choose a screen.", true);
        }, { once: true });
        resolve(true);
      }).catch((error) => reject(new Error(error.message || "Chrome could not start full-screen capture.")));
    });
  });
}

function releaseFullScreenStream() {
  if (fullScreenCaptureTimer) clearInterval(fullScreenCaptureTimer);
  fullScreenCaptureTimer = null;
  const stream = fullScreenStream;
  fullScreenStream = null;
  if (stream) for (const track of stream.getTracks()) track.stop();
  if (fullScreenVideo) fullScreenVideo.srcObject = null;
  fullScreenVideo = null;
}

function saveFullScreenCapture() {
  if (fullScreenCaptureBusy || !fullScreenStream || !fullScreenVideo?.videoWidth || !selectedProject || !currentUser) return;
  fullScreenCaptureBusy = true;
  (async () => {
    const now = new Date();
    const canvas = document.createElement("canvas");
    canvas.width = fullScreenVideo.videoWidth;
    canvas.height = fullScreenVideo.videoHeight;
    canvas.getContext("2d").drawImage(fullScreenVideo, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((resolve, reject) => canvas.toBlob((value) => value ? resolve(value) : reject(new Error("Could not create the screen capture image.")), "image/jpeg", 0.55));
    const project = trackingProject || selectedProject;
    const saved = await chrome.storage.local.get(["activeWorkSessionId", "tracking"]);
    if (!saved.tracking || !saved.activeWorkSessionId) throw new Error("Start the timer before saving a screenshot to the work diary.");
    const id = crypto.randomUUID();
    const db = await openDatabase();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction("screenshots", "readwrite");
      transaction.objectStore("screenshots").put({ id, capturedAt: now.toISOString(), projectId: project.id, project: project.title, projectNumber: project.projectNumber, userId: currentUser.id, sessionId: saved.activeWorkSessionId, pageTitle: "Full Screen", pageUrl: "", image: blob, size: blob.size });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
    const screenshotCount = await send("prune");
    await chrome.storage.local.set({ screenshotCount, lastCaptureAt: now.toISOString(), lastCaptureError: "" });
    await send("sync-screenshots");
  })().catch((error) => showMessage(error.message || "Full-screen capture failed.", true))
    .finally(() => { fullScreenCaptureBusy = false; });
}

function beginFullScreenCaptureLoop() {
  if (fullScreenCaptureTimer) clearInterval(fullScreenCaptureTimer);
  saveFullScreenCapture();
  fullScreenCaptureTimer = setInterval(saveFullScreenCapture, CAPTURE_INTERVAL_MS);
}

function normalizeApiUrl(value) {
  const url = new URL(value.trim());
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) {
    throw new Error("Use HTTPS for the app address. HTTP is accepted only for localhost.");
  }
  return url.origin;
}

async function requestApi(baseUrl, path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {});
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${baseUrl}${path}`, { ...options, headers, cache: "no-store" });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || "The app server could not complete this request.");
  return body;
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
  else if (fullScreenStream) releaseFullScreenStream();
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
  const { workNotes = {} } = await chrome.storage.local.get("workNotes");
  workNote.value = workNotes[projectId] || "";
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
    const baseUrl = normalizeApiUrl(apiUrlInput.value);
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
  try {
    const shouldStart = trackingToggle.checked;
    const source = captureSource.value;
    const fullScreenPermission = shouldStart && source === "screen" ? chooseFullScreen() : null;
    if (fullScreenPermission) await fullScreenPermission;
    await send(shouldStart ? "start" : "stop");
    if (shouldStart && source === "screen") beginFullScreenCaptureLoop();
    else if (!shouldStart) releaseFullScreenStream();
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
    releaseFullScreenStream();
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
});

workNote.addEventListener("input", () => {
  if (!selectedProject) return;
  clearTimeout(noteSaveTimer);
  noteSaveTimer = setTimeout(async () => {
    const { workNotes = {} } = await chrome.storage.local.get("workNotes");
    workNotes[selectedProject.id] = workNote.value;
    await chrome.storage.local.set({ workNotes });
  }, 300);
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
  refreshState();
  if (changes.lastCaptureAt && selectedProject) refreshLatestCapture(selectedProject.id);
  if (changes.lastScreenshotSyncError?.newValue) showMessage(changes.lastScreenshotSyncError.newValue, true);
  if (changes.lastSessionSyncedAt && selectedProject) refreshDatabaseTotals(selectedProject.id).catch((error) => showMessage(error.message, true));
});

async function initialize() {
  const saved = await chrome.storage.local.get(["apiBaseUrl", "extensionToken", "extensionExpiresAt", "extensionUser", "selectedProject"]);
  apiUrlInput.value = saved.apiBaseUrl || "http://localhost:3000";
  if (!saved.extensionToken || !saved.apiBaseUrl) {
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
    if (tracking && captureSource.value === "screen") {
      await send("stop");
      showMessage("Full-screen tracking stopped because the panel was reopened. Start again to choose a screen.", true);
    }
  } catch (error) {
    if (/session has expired/i.test(error.message)) await clearLocalSession();
    loginView.hidden = false;
    trackerView.hidden = true;
    showMessage(error.message, true);
  }
}

initialize().catch((error) => showMessage(error.message, true));

window.addEventListener("pagehide", () => {
  if (!tracking || captureSource.value !== "screen") return;
  releaseFullScreenStream();
  chrome.runtime.sendMessage({ action: "stop" });
});
