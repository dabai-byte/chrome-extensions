// popup.js - Color Picker Pro

let currentColor = { hex: '#667eea', rgb: 'rgb(102, 126, 234)', hsl: 'hsl(229, 76%, 66%)' };

document.addEventListener('DOMContentLoaded', function() {
  loadHistory();
  
  document.getElementById('pick-btn').addEventListener('click', startPicking);
  document.getElementById('picker-area').addEventListener('click', startPicking);
});

async function startPicking() {
  const btn = document.getElementById('pick-btn');
  btn.textContent = '🎯 Move cursor over page...';
  btn.disabled = true;
  
  try {
    // 注入取色脚本
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    // 注入 eyedropper 脚本
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: initEyedropper
    });
    
    btn.textContent = '🎯 Pick Color from Page';
    btn.disabled = false;
    
  } catch (e) {
    console.error(e);
    btn.textContent = '🎯 Pick Color from Page';
    btn.disabled = false;
  }
}

function initEyedropper() {
  if (!window.EyeDropper) {
    alert('EyeDropper API not supported in this browser');
    return;
  }
  
  const eyeDropper = new EyeDropper();
  
  eyeDropper.open()
    .then(result => {
      const hex = result.sRGBHex;
      
      // 发送颜色回扩展
      chrome.runtime.sendMessage({ 
        type: 'COLOR_PICKED', 
        color: hex 
      });
    })
    .catch(e => {
      console.log('Color picking cancelled');
    });
}

// 监听从 content script 发来的颜色
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.type === 'COLOR_PICKED') {
    updateColor(request.color);
    saveToHistory(request.color);
  }
});

function updateColor(hex) {
  currentColor.hex = hex.toUpperCase();
  currentColor.rgb = hexToRgb(hex);
  currentColor.hsl = hexToHsl(hex);
  
  document.getElementById('color-box').style.background = hex;
  document.getElementById('hex-input').value = currentColor.hex;
  document.getElementById('rgb-input').value = currentColor.rgb;
  document.getElementById('hsl-input').value = currentColor.hsl;
}

function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgb(${r}, ${g}, ${b})`;
}

function hexToHsl(hex) {
  let r = parseInt(hex.slice(1, 3), 16) / 255;
  let g = parseInt(hex.slice(3, 5), 16) / 255;
  let b = parseInt(hex.slice(5, 7), 16) / 255;
  
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;
  
  if (max === min) {
    h = s = 0;
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
    }
  }
  
  return `hsl(${Math.round(h * 360)}, ${Math.round(s * 100)}%, ${Math.round(l * 100)}%)`;
}

function copyCode(type) {
  const input = document.getElementById(type + '-input');
  navigator.clipboard.writeText(input.value);
  
  // 显示复制成功
  const btn = input.nextElementSibling;
  btn.textContent = '✓';
  btn.classList.add('copied');
  setTimeout(() => {
    btn.textContent = 'Copy';
    btn.classList.remove('copied');
  }, 1500);
}

window.copyCode = copyCode;

async function saveToHistory(hex) {
  const data = await chrome.storage.local.get(['colorHistory']);
  let history = data.colorHistory || [];
  
  // 避免重复
  history = history.filter(c => c !== hex);
  history.unshift(hex);
  history = history.slice(0, 12); // 最多保留12个
  
  await chrome.storage.local.set({ colorHistory: history });
  loadHistory();
}

async function loadHistory() {
  const data = await chrome.storage.local.get(['colorHistory']);
  const history = data.colorHistory || [];
  
  const container = document.getElementById('history-colors');
  container.innerHTML = history.map(hex => 
    `<div class="history-color" style="background: ${hex}" onclick="selectHistory('${hex}')"></div>`
  ).join('');
}

window.selectHistory = (hex) => {
  updateColor(hex);
};

window.clearHistory = async () => {
  await chrome.storage.local.set({ colorHistory: [] });
  loadHistory();
};