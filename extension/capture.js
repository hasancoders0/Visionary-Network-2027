const DB_NAME = "visionary-work-tracker";
const DB_VERSION = 1;
const SCREENSHOTS = "screenshots";
const MIN_CAPTURE_INTERVAL_MS = 10 * 60 * 1000;
const MAX_CAPTURE_INTERVAL_MS = 20 * 60 * 1000;
const statusLabel = document.getElementById("status");
const errorLabel = document.getElementById("error");
const stopButton = document.getElementById("stop");
let screenStream = null;
let screenVideo = null;
let captureTimer = null;
let captureBusy = false;

function sendBackground(action, data = {}) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action, ...data }, (response) => {
      if (chrome.runtime.lastError) return reject(new Error(chrome.runtime.lastError.message));
      if (!response?.ok) return reject(new Error(response?.error || "The tracker could not complete this action."));
      resolve(response.result);
    });
  });
}

function openScreenshotDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(SCREENSHOTS)) request.result.createObjectStore(SCREENSHOTS, { keyPath: "id" });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

function showCaptureError(error) {
  errorLabel.textContent = error;
  errorLabel.hidden = false;
  void sendBackground("report-fullscreen-capture-error", { error });
}

function scheduleNextCapture() {
  if (!screenStream) return;
  clearTimeout(captureTimer);
  const delay = MIN_CAPTURE_INTERVAL_MS + Math.random() * (MAX_CAPTURE_INTERVAL_MS - MIN_CAPTURE_INTERVAL_MS);
  captureTimer = setTimeout(() => {
    captureTimer = null;
    captureScreen();
  }, delay);
}

async function captureScreen() {
  if (!screenStream) return;
  if (captureBusy || !screenVideo?.videoWidth || !screenVideo?.videoHeight) {
    scheduleNextCapture();
    return;
  }
  captureBusy = true;
  try {
    const context = await sendBackground("get-fullscreen-capture-context");
    const capturedAt = new Date().toISOString();
    const canvas = document.createElement("canvas");
    canvas.width = screenVideo.videoWidth;
    canvas.height = screenVideo.videoHeight;
    const canvasContext = canvas.getContext("2d");
    if (!canvasContext) throw new Error("Could not prepare the screen capture image.");
    canvasContext.drawImage(screenVideo, 0, 0, canvas.width, canvas.height);
    const sourceBlob = await new Promise((resolve, reject) => canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("Could not create the screen capture image.")), "image/jpeg", 0.9));
    const image = await compressScreenshotBlob(sourceBlob);
    const db = await openScreenshotDatabase();
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(SCREENSHOTS, "readwrite");
      transaction.objectStore(SCREENSHOTS).put({
        id: crypto.randomUUID(),
        capturedAt,
        projectId: context.project.id,
        project: context.project.title,
        projectNumber: context.project.projectNumber,
        userId: context.userId,
        sessionId: context.sessionId,
        pageTitle: "Full Screen",
        pageUrl: "",
        image,
        size: image.size,
      });
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
    db.close();
    await sendBackground("process-fullscreen-screenshot", { capturedAt });
  } catch (error) {
    showCaptureError(error.message || "Full-screen capture failed.");
  } finally {
    captureBusy = false;
    scheduleNextCapture();
  }
}

function stopScreenCapture() {
  if (captureTimer) clearTimeout(captureTimer);
  captureTimer = null;
  const stream = screenStream;
  screenStream = null;
  if (stream) for (const track of stream.getTracks()) track.stop();
  if (screenVideo) screenVideo.srcObject = null;
  screenVideo = null;
}

async function startScreenCapture(streamId) {
  if (!streamId) throw new Error("Chrome did not provide screen capture permission.");
  stopScreenCapture();
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { mandatory: { chromeMediaSource: "desktop", chromeMediaSourceId: streamId } },
  });
  screenStream = stream;
  screenVideo = document.createElement("video");
  screenVideo.autoplay = true;
  screenVideo.muted = true;
  screenVideo.playsInline = true;
  screenVideo.srcObject = stream;
  await screenVideo.play();
  await new Promise((resolve, reject) => {
    if (screenVideo.videoWidth && screenVideo.videoHeight) return resolve();
    const timeout = setTimeout(() => reject(new Error("The selected screen did not become available.")), 5000);
    screenVideo.addEventListener("loadedmetadata", () => { clearTimeout(timeout); resolve(); }, { once: true });
  });
  for (const track of stream.getTracks()) track.addEventListener("ended", () => {
    if (screenStream !== stream) return;
    stopScreenCapture();
    statusLabel.textContent = "Screen capture ended";
    showCaptureError("Screen sharing ended. The timer is still running; start screen sharing again to resume screenshots.");
  }, { once: true });
  errorLabel.hidden = true;
  statusLabel.textContent = "Screen capture is active";
  scheduleNextCapture();
  return true;
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.target !== "capture") return false;
  chrome.tabs.getCurrent((tab) => {
    if (!tab || tab.id !== message.captureTabId) return;
  if (message.action === "start-fullscreen-capture") {
    startScreenCapture(message.streamId).then((result) => sendResponse({ ok: true, result }))
      .catch((error) => sendResponse({ ok: false, error: error.message || "Could not start screen capture." }));
    return;
  }
  if (message.action === "stop-fullscreen-capture") {
    stopScreenCapture();
    sendResponse({ ok: true });
  }
  });
  return true;
});

stopButton.addEventListener("click", () => {
  sendBackground("stop").catch((error) => showCaptureError(error.message || "Could not stop tracking."));
});
