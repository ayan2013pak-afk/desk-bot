const HOME = "https://desktopasistant.netlify.app/";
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

chrome.runtime.onMessage.addListener((m, sender) => {
  if (m.action === "stop") return void stop();
  if (m.action === "focus") chrome.storage.local.set({ until: m.until, sites: m.sites });
  sweep(m.sites, sender.tab.id);
});

chrome.tabs.onUpdated.addListener(async (id, change, tab) => {
  // Reloading DeskBot resets its timer, so stop blocking too
  if (change.status === "loading" && isHome(tab.url)) return void stop();
  if (!change.url) return;
  const { until = 0, sites = [] } = await chrome.storage.local.get(["until", "sites"]);
  if (Date.now() >= until || !blocked(change.url, sites)) return;
  if (await botOpen()) chrome.tabs.remove(id);
  else stop();                                 // DeskBot is closed: stop blocking
});
