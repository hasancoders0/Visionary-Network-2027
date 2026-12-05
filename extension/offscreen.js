let audioContext;

function playScreenshotSound() {
  audioContext ??= new AudioContext();
  if (audioContext.state === "suspended") void audioContext.resume();

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  const startAt = audioContext.currentTime;
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(880, startAt);
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.exponentialRampToValueAtTime(0.16, startAt + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.2);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start(startAt);
  oscillator.stop(startAt + 0.21);
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.action !== "play-screenshot-sound") return false;
  try {
    playScreenshotSound();
    sendResponse({ played: true });
  } catch {
    sendResponse({ played: false });
  }
  return true;
});
