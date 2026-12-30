document.documentElement.dataset.ext = "1";
window.addEventListener("message", e => {
  if (e.source === window && e.data && e.data.deskbot) chrome.runtime.sendMessage(e.data);
});
chrome.runtime.onMessage.addListener(m => { if (m.fromBlocker) window.postMessage(m, location.origin); });
