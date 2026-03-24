// content.js - Price Watcher

// 获取商品信息
function getProductInfo() {
  let name, price, image;
  
  const url = location.href;
  
  // Amazon
  if (location.hostname.includes('amazon')) {
    name = document.querySelector('#productTitle')?.textContent?.trim() ||
           document.querySelector('#title')?.textContent?.trim();
    
    const priceEl = document.querySelector('.a-price-whole') || 
                    document.querySelector('#priceblock_ourprice') ||
                    document.querySelector('#priceblock_dealprice') ||
                    document.querySelector('.a-offscreen');
    price = priceEl?.textContent?.replace(/[^0-9.,]/g, '').replace(',', '');
    
    image = document.querySelector('#landingImage')?.src ||
            document.querySelector('#imgTagWrapperId img')?.src;
  }
  // Taobao
  else if (location.hostname.includes('taobao')) {
    name = document.querySelector('.tb-main-title')?.getAttribute('title') ||
           document.querySelector('h1[data-title]')?.textContent;
    
    price = document.querySelector('.tb-rmb-num')?.textContent ||
            document.querySelector('.tb-price-contain .tb-rmb-num')?.textContent;
    
    image = document.querySelector('.tb-img img')?.src ||
            document.querySelector('#J_ImgBooth')?.src;
  }
  // Tmall  
  else if (location.hostname.includes('tmall')) {
    name = document.querySelector('.tb-detail-hd h1')?.textContent?.trim() ||
           document.querySelector('[class*="ItemHeader"]')?.textContent;
    
    price = document.querySelector('.tm-price')?.textContent ||
            document.querySelector('[class*="Price"]')?.textContent;
    
    image = document.querySelector('.tb-img img')?.src;
  }
  // JD
  else if (location.hostname.includes('jd.com') || location.hostname.includes('jd.hk')) {
    name = document.querySelector('.sku-name')?.textContent?.trim() ||
           document.querySelector('.itemInfo-wrap .item-name')?.textContent;
    
    const priceEl = document.querySelector('.summary-price-wrap .p-price .price') ||
                    document.querySelector('.price J-p-' + location.pathname.match(/\d+/)?.[0]) ||
                    document.querySelector('.current-price');
    price = priceEl?.textContent?.replace(/[^0-9.]/g, '');
    
    image = document.querySelector('#spec-list img')?.src ||
            document.querySelector('.preview-wrap img')?.src;
  }
  
  // 清理价格
  if (price) {
    price = parseFloat(price.replace(/[^\d.]/g, ''));
  }
  
  return { name, price, image, url };
}

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'GET_PRODUCT_INFO') {
    const info = getProductInfo();
    sendResponse(info);
  }
  return true;
});

// 页面加载完成时通知
if (document.readyState === 'complete') {
  const info = getProductInfo();
  chrome.runtime.sendMessage({ 
    type: 'PAGE_LOADED', 
    url: location.href,
    productInfo: info
  });
} else {
  window.addEventListener('load', () => {
    const info = getProductInfo();
    chrome.runtime.sendMessage({ 
      type: 'PAGE_LOADED', 
      url: location.href,
      productInfo: info
    });
  });
}