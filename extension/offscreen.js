let stream = null;
let video = null;

function stopStream() {
  if (stream) for (const track of stream.getTracks()) track.stop();
  stream = null;
  if (video) video.srcObject = null;
}

async function startStream(streamId) {
  stopStream();
  video = document.getElementById("screen");
  stream = await navigator.mediaDevices.getUserMedia({
    audio: false,
    video: {
      mandatory: {
        chromeMediaSource: "desktop",
        chromeMediaSourceId: streamId,
        maxWidth: 2560,
        maxHeight: 1440,
        maxFrameRate: 1
      }
    }
  });
  for (const track of stream.getTracks()) {
    track.addEventListener("ended", () => chrome.runtime.sendMessage({ target: "background", action: "screen-ended" }).catch(() => {}), { once: true });
  }
  video.srcObject = stream;
  await video.play();
  await new Promise((resolve, reject) => {
    if (video.videoWidth && video.videoHeight) return resolve();
    const timeout = setTimeout(() => reject(new Error("The selected screen did not become available.")), 5000);
    video.addEventListener("loadedmetadata", () => { clearTimeout(timeout); resolve(); }, { once: true });
  });
}

async function captureFrame() {
  if (!stream || !video?.videoWidth || !video?.videoHeight) throw new Error("Full-screen permission is not active.");
  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;
  canvas.getContext("2d").drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.55);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.target !== "offscreen") return false;
  const operation = message.action === "start-screen"
    ? startStream(message.streamId)
    : message.action === "capture-screen"
      ? captureFrame()
      : message.action === "screen-ready"
        ? Promise.resolve(Boolean(stream && video?.videoWidth && video?.videoHeight))
      : message.action === "stop-screen"
        ? Promise.resolve().then(stopStream)
        : Promise.reject(new Error("Unknown capture action."));
  operation.then((result) => sendResponse({ ok: true, data: result, dataUrl: typeof result === "string" ? result : undefined }))
    .catch((error) => sendResponse({ ok: false, error: error.message || "Screen capture failed." }));
  return true;
});
