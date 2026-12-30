document.getElementById("who").textContent = "Closing " + new URLSearchParams(location.search).get("host") + " in";
let n = 5;
setInterval(() => { if (n) document.getElementById("n").textContent = --n; }, 1000);
document.getElementById("study").onclick = () => chrome.runtime.sendMessage({ action: "allow" });
