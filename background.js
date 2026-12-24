chrome.action.onClicked.addListener(async (tab) => {
  if (!tab?.id || !tab.url?.includes("youtube.com")) return;
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "TOGGLE_SHORTS_ROTATE" });
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["content.js"]
    });
    await chrome.tabs.sendMessage(tab.id, { type: "TOGGLE_SHORTS_ROTATE" }).catch(() => {});
  }
});