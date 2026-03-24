let currentTab = 'url';

// 获取当前页面URL
chrome.tabs.query({active: true, currentWindow: true}, function(tabs) {
  document.getElementById('url-input').value = tabs[0].url;
});

function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
  event.target.classList.add('active');
  
  document.getElementById('url-tab').style.display = tab === 'url' ? 'block' : 'none';
  document.getElementById('text-tab').style.display = tab === 'text' ? 'block' : 'none';
}

function generateQR() {
  const content = currentTab === 'url' 
    ? document.getElementById('url-input').value 
    : document.getElementById('text-input').value;
  
  if (!content) {
    alert('Please enter content');
    return;
  }
  
  const qrcodeDiv = document.getElementById('qrcode');
  qrcodeDiv.innerHTML = '';
  
  const canvas = document.createElement('canvas');
  QRCode.toCanvas(canvas, content, {
    width: 200,
    margin: 2,
    color: {
      dark: '#000000',
      light: '#ffffff'
    }
  });
  
  qrcodeDiv.appendChild(canvas);
}

function downloadQR() {
  const canvas = document.querySelector('#qrcode canvas');
  if (!canvas) {
    alert('Generate QR code first');
    return;
  }
  
  canvas.toBlob(function(blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'qrcode.png';
    a.click();
    URL.revokeObjectURL(url);
  });
}

// 自动生成
document.getElementById('text-input').addEventListener('input', generateQR);