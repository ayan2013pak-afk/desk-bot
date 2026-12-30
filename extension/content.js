document.documentElement.dataset.ext = "1";
window.addEventListener("message", e => {
  if (e.source === window && e.data && e.data.deskbot) chrome.runtime.sendMessage(e.data);
});
