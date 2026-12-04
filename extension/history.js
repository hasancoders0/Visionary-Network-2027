const DB_NAME = "visionary-work-tracker";
const STORE = "screenshots";
const gallery = document.getElementById("gallery");
const countLabel = document.getElementById("count");
const empty = document.getElementById("empty");

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getAll() {
  const db = await openDb();
  const records = await new Promise((resolve, reject) => {
    const request = db.transaction(STORE, "readonly").objectStore(STORE).getAll();
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
  db.close();
  return records.sort((a, b) => b.capturedAt.localeCompare(a.capturedAt));
}

async function render() {
  const records = await getAll();
  gallery.replaceChildren();
  countLabel.textContent = `${records.length} screenshot${records.length === 1 ? "" : "s"}`;
  empty.style.display = records.length ? "none" : "block";
  for (const item of records) {
    const card = document.createElement("article");
    card.className = "shot";
    const image = document.createElement("img");
    const imageUrl = URL.createObjectURL(item.image);
    image.src = imageUrl;
    image.alt = `Screenshot at ${new Date(item.capturedAt).toLocaleString()}`;
    const info = document.createElement("div");
    info.className = "shot-info";
    const title = document.createElement("strong");
    title.textContent = `#${item.projectNumber || "—"} · ${item.project || "Project"}`;
    const page = document.createElement("span");
    page.textContent = `${new Date(item.capturedAt).toLocaleString()} · ${item.pageTitle}`;
    const url = document.createElement("a");
    url.href = item.pageUrl;
    url.target = "_blank";
    url.rel = "noreferrer";
    url.textContent = item.pageUrl;
    info.append(title, page, url);
    card.append(image, info);
    gallery.append(card);
  }
}

document.getElementById("clearButton").addEventListener("click", async () => {
  const db = await openDb();
  const records = await getAll();
  const pendingCount = records.filter((item) => item.sessionId && !item.uploadedAt).length;
  const prompt = pendingCount
    ? `Clear local screenshots? ${pendingCount} screenshot(s) are waiting to upload and will be lost from this device. Copies already uploaded to Backblaze B2 will remain. This cannot be undone.`
    : "Clear local screenshots? Copies already uploaded to Backblaze B2 will remain.";
  if (!confirm(prompt)) { db.close(); return; }
  await new Promise((resolve, reject) => {
    const transaction = db.transaction(STORE, "readwrite");
    transaction.objectStore(STORE).clear();
    transaction.oncomplete = resolve;
    transaction.onerror = () => reject(transaction.error);
  });
  db.close();
  await chrome.storage.local.set({ screenshotCount: 0, lastCaptureAt: null });
  render();
});

render();
