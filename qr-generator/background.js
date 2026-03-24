// Background service worker
// 可以添加右键菜单等功能

chrome.runtime.onInstalled.addListener(() => {
  // 安装时创建右键菜单
  chrome.contextMenus.create({
    id: 'generateQR',
    title: 'Generate QR Code for this page',
    contexts: ['page']
  });
  
  chrome.contextMenus.create({
    id: 'generateQRSelection',
    title: 'Generate QR Code for selected text',
    contexts: ['selection']
  });
});

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'generateQR') {
    // 打开popup显示当前页面QR
    chrome.action.openPopup();
  } else if (info.menuItemId === 'generateQRSelection') {
    // 存储选中文本，popup中显示
    chrome.storage.local.set({selectedText: info.selectionText});
    chrome.action.openPopup();
  }
});