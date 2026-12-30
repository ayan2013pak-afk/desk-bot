document.getElementById("stop").onclick = async () => {
  await chrome.storage.local.set({ until: 0 });
  document.getElementById("msg").textContent = "Stopped. You can open any site.";
};
