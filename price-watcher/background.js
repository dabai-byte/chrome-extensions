// background.js - Price Watcher Service Worker

// 创建定时检查任务
chrome.alarms.create('checkPrices', { periodInMinutes: 60 }); // 每小时检查一次

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'checkPrices') {
    await checkAllProductPrices();
  }
});

// 监听消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'CHECK_PRICES') {
    checkAllProductPrices();
  } else if (request.type === 'PAGE_LOADED') {
    // 页面加载时可以做一些处理
    console.log('Product page loaded:', request.url);
  }
  return true;
});

async function checkAllProductPrices() {
  const data = await chrome.storage.local.get(['products']);
  const products = data.products || [];
  
  if (products.length === 0) return;
  
  // 模拟检查（实际需要服务器端或更复杂的实现）
  for (const product of products) {
    // 这里可以调用价格检查API
    // 暂时只模拟随机价格变化
    const change = (Math.random() - 0.5) * 10;
    product.change = change;
    
    if (product.currentPrice) {
      product.currentPrice = parseFloat(product.price) + change;
    }
    
    // 检查是否达到预警价格
    if (product.alertPrice && product.currentPrice <= product.alertPrice) {
      showNotification(product);
    }
  }
  
  await chrome.storage.local.set({ products });
}

function showNotification(product) {
  chrome.notifications.create({
    type: 'basic',
    iconUrl: product.image || 'icons/icon48.png',
    title: '💰 Price Drop Alert!',
    message: `${product.name} is now ¥${product.currentPrice.toFixed(2)}!`,
    priority: 2
  });
}

// 安装时
chrome.runtime.onInstalled.addListener(() => {
  console.log('Price Watcher installed');
});