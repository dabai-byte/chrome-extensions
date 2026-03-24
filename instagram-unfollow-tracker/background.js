// background.js - Service Worker

chrome.runtime.onInstalled.addListener(() => {
  console.log('Instagram Unfollow Tracker installed');
  
  // 创建右键菜单
  chrome.contextMenus.create({
    id: 'openProfile',
    title: 'Open my Instagram Profile',
    contexts: ['action']
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'openProfile') {
    chrome.tabs.create({ url: 'https://www.instagram.com/' });
  }
});

// 监听来自content script的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'INSTAGRAM_PAGE_LOADED') {
    console.log('Instagram page loaded:', request.url);
  }
  return true;
});

// 定期提醒用户扫描（可选）
chrome.alarms.create('scanReminder', { periodInMinutes: 60 * 24 }); // 每天提醒一次

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'scanReminder') {
    chrome.storage.local.get(['lastSync'], (data) => {
      const lastSync = data.lastSync || 0;
      const hoursSinceSync = (Date.now() - lastSync) / (1000 * 60 * 60);
      
      if (hoursSinceSync > 24) {
        chrome.action.setBadgeText({ text: '!' });
        chrome.action.setBadgeBackgroundColor({ color: '#e74c3c' });
      }
    });
  }
});