const HOME = "https://deskbotaiassistant.netlify.app/";
const isHome = url => (url || "").startsWith(HOME);
const blocked = (url, sites) => {
  if (isHome(url)) return false;               // DeskBot never closes itself
  try {
    const host = new URL(url).hostname;
    return sites.some(s => host === s || host.endsWith("." + s));
  } catch { return false; }
};
const stop = () => chrome.storage.local.set({ until: 0 });
const botOpen = async () => (await chrome.tabs.query({})).some(t => isHome(t.url));

async function sweep(sites, keep) {
  for (const tab of await chrome.tabs.query({}))
    if (tab.id !== keep && blocked(tab.url, sites)) chrome.tabs.remove(tab.id);
}

let pending = null, timer, box = null;
async function showBox(host) {
  const w = await chrome.windows.create({ url: "count.html?host=" + encodeURIComponent(host), type: "popup", width: 320, height: 260, focused: true });
  box = w.id;
  if (!pending) closeBox();
}
function closeBox() {
  if (box !== null) chrome.windows.remove(box).catch(() => {});
  box = null;
}
const allowed = new Set();
async function tell(event, host) {
  for (const t of await chrome.tabs.query({}))
    if (isHome(t.url)) chrome.tabs.sendMessage(t.id, { fromBlocker: true, event, host });
}
function countdown(ms) {
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const p = pending; pending = null; closeBox();
    if (!p) return;
    const tab = (await chrome.tabs.query({})).find(t => t.id === p.id);
    if (tab && blocked(tab.url, p.sites)) { chrome.tabs.remove(p.id); tell("closed", p.host); }
  }, ms);
}

chrome.runtime.onMessage.addListener((m, sender) => {
  if (m.action === "stop") { pending = null; allowed.clear(); clearTimeout(timer); closeBox(); return void stop(); }
  if (m.action === "arm") return;           // countdown already started
  if (m.action === "allow") {
    if (!pending) return;
    clearTimeout(timer); closeBox(); allowed.add(pending.id); tell("allowed", pending.host); pending = null; return;
  }
  if (m.action === "focus") allowed.clear();
  if (m.action === "focus") chrome.storage.local.set({ until: m.until, sites: m.sites });
  sweep(m.sites, sender.tab.id);
});

chrome.tabs.onUpdated.addListener(async (id, change, tab) => {
  // Reloading DeskBot resets its timer, so stop blocking too
  if (change.status === "loading" && isHome(tab.url)) return void stop();
  if (!change.url) return;
  const { until = 0, sites = [] } = await chrome.storage.local.get(["until", "sites"]);
  if (Date.now() >= until || !blocked(change.url, sites) || allowed.has(id)) return;
  if (await botOpen()) {
    if (pending) return void (pending.id !== id && chrome.tabs.remove(id));
    pending = { id, host: new URL(change.url).hostname.replace("www.", ""), sites };
    tell("warn", pending.host);
    countdown(5000);
    showBox(pending.host);
  }
  else stop();                                 // DeskBot is closed: stop blocking
});
