chrome.action.onClicked.addListener((tab) => {
  if (typeof tab.id !== 'number') return
  chrome.tabs.create({
    url: chrome.runtime.getURL('index.html') + '#tab=' + tab.id,
    openerTabId: tab.id,
    windowId: tab.windowId,
  })
})
