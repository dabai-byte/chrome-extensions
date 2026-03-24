// popup.js - Price Watcher

document.addEventListener('DOMContentLoaded', function() {
  loadProducts();
  
  document.getElementById('add-btn').addEventListener('click', addCurrentProduct);
  document.getElementById('check-btn').addEventListener('click', checkAllPrices);
});

async function loadProducts() {
  const data = await chrome.storage.local.get(['products']);
  const products = data.products || [];
  
  const list = document.getElementById('product-list');
  document.getElementById('product-count').textContent = products.length + ' items';
  
  if (products.length === 0) {
    list.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <div>No products tracked yet</div>
        <div style="font-size:11px;margin-top:4px">Visit a product page to add</div>
      </div>
    `;
    return;
  }
  
  list.innerHTML = products.map((p, i) => `
    <div class="product-item">
      <img class="product-img" src="${p.image || ''}" alt="">
      <div class="product-info">
        <div class="product-name">${p.name}</div>
        <div class="product-price">¥${p.currentPrice || p.price}</div>
        <div class="product-change ${p.change < 0 ? 'down' : p.change > 0 ? 'up' : ''}">
          ${p.change ? (p.change < 0 ? '↓ ' : '↑ ') + Math.abs(p.change).toFixed(2) : 'No change'}
        </div>
      </div>
      <button class="btn-remove" onclick="removeProduct(${i})">✕</button>
    </div>
  `).join('');
  
  // 检查当前页面是否是商品页
  checkCurrentPage();
}

async function checkCurrentPage() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  const supportedSites = ['amazon', 'taobao', 'tmall', 'jd.com'];
  const isProductPage = supportedSites.some(site => tab.url.includes(site));
  
  if (isProductPage) {
    // 发消息给content script获取价格
    try {
      const results = await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        function: getProductInfo
      });
      
      if (results && results[0] && results[0].result) {
        const info = results[0].result;
        document.getElementById('current-price-card').style.display = 'block';
        document.getElementById('current-price').textContent = info.price || '--';
      }
    } catch (e) {
      console.log('Could not get product info:', e);
    }
  }
}

async function addCurrentProduct() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  try {
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: getProductInfo
    });
    
    if (!results || !results[0] || !results[0].result) {
      alert('Could not detect product on this page');
      return;
    }
    
    const info = results[0].result;
    const alertPrice = document.getElementById('alert-price').value;
    
    const product = {
      id: Date.now(),
      url: tab.url,
      name: info.name || 'Unknown Product',
      price: info.price,
      currentPrice: info.price,
      image: info.image,
      alertPrice: alertPrice ? parseFloat(alertPrice) : null,
      addedAt: Date.now(),
      change: 0
    };
    
    const data = await chrome.storage.local.get(['products']);
    const products = data.products || [];
    products.push(product);
    await chrome.storage.local.set({ products });
    
    loadProducts();
    alert('Product added!');
    
  } catch (e) {
    alert('Error: ' + e.message);
  }
}

function getProductInfo() {
  // Amazon
  let name, price, image;
  
  if (location.hostname.includes('amazon')) {
    name = document.querySelector('#productTitle')?.textContent?.trim();
    const priceEl = document.querySelector('.a-price-whole') || 
                    document.querySelector('#priceblock_ourprice') ||
                    document.querySelector('#priceblock_dealprice');
    price = priceEl?.textContent?.replace(/[^0-9.]/g, '');
    image = document.querySelector('#landingImage')?.src;
  }
  // Taobao
  else if (location.hostname.includes('taobao')) {
    name = document.querySelector('.tb-main-title')?.getAttribute('title') ||
           document.querySelector('h1')?.textContent;
    price = document.querySelector('.tb-rmb-num')?.textContent;
    image = document.querySelector('.tb-img img')?.src;
  }
  // Tmall
  else if (location.hostname.includes('tmall')) {
    name = document.querySelector('.tb-detail-hd h1')?.textContent?.trim();
    price = document.querySelector('.tm-price')?.textContent;
    image = document.querySelector('.tb-img img')?.src;
  }
  // JD
  else if (location.hostname.includes('jd')) {
    name = document.querySelector('.sku-name')?.textContent?.trim();
    price = document.querySelector('.price .p-price .price')?.textContent ||
            document.querySelector('.summary-price-wrap .p-price')?.textContent;
    image = document.querySelector('#spec-list img')?.src;
  }
  
  return { name, price, image };
}

async function checkAllPrices() {
  const btn = document.getElementById('check-btn');
  btn.textContent = '⏳ Checking...';
  
  // 触发background检查
  chrome.runtime.sendMessage({ type: 'CHECK_PRICES' });
  
  setTimeout(() => {
    btn.textContent = '🔄 Check All Prices Now';
    loadProducts();
  }, 2000);
}

window.removeProduct = async (index) => {
  const data = await chrome.storage.local.get(['products']);
  const products = data.products || [];
  products.splice(index, 1);
  await chrome.storage.local.set({ products });
  loadProducts();
};