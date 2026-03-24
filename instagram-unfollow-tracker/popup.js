// popup.js - Instagram Unfollow Tracker

document.addEventListener('DOMContentLoaded', function() {
  loadData();
  
  document.getElementById('scan-btn').addEventListener('click', scanFollowers);
  document.getElementById('export-btn').addEventListener('click', exportData);
  document.getElementById('clear-btn').addEventListener('click', clearData);
});

async function loadData() {
  const data = await chrome.storage.local.get(['followers', 'unfollowers', 'newFollowers', 'lastSync']);
  
  const followers = data.followers || [];
  const unfollowers = data.unfollowers || [];
  const newFollowers = data.newFollowers || [];
  
  document.getElementById('total-count').textContent = followers.length;
  document.getElementById('unfollow-count').textContent = unfollowers.length;
  document.getElementById('new-count').textContent = newFollowers.length;
  
  renderUserList('unfollowers-list', unfollowers);
  renderUserList('new-list', newFollowers);
  
  if (data.lastSync) {
    document.getElementById('last-sync').textContent = 
      'Last sync: ' + new Date(data.lastSync).toLocaleString();
  }
}

function renderUserList(containerId, users) {
  const container = document.getElementById(containerId);
  
  if (!users || users.length === 0) {
    if (containerId === 'unfollowers-list') {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">👋</div>
          <div>No unfollowers detected yet</div>
          <div style="font-size:11px;margin-top:4px">Click "Scan Followers" to start tracking</div>
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="empty-state">
          <div class="empty-state-icon">✨</div>
          <div>No new followers detected</div>
        </div>
      `;
    }
    return;
  }
  
  container.innerHTML = users.slice(0, 20).map(user => `
    <div class="user-item">
      <div class="user-avatar">${user.username ? user.username[0].toUpperCase() : '?'}</div>
      <div class="user-info">
        <div class="user-name">${user.username || 'Unknown'}</div>
        <div class="user-time">${user.detectedAt ? new Date(user.detectedAt).toLocaleDateString() : ''}</div>
      </div>
    </div>
  `).join('');
  
  if (users.length > 20) {
    container.innerHTML += `<div class="empty-state" style="padding:8px">+${users.length - 20} more...</div>`;
  }
}

async function scanFollowers() {
  const btn = document.getElementById('scan-btn');
  const warning = document.getElementById('warning');
  
  btn.textContent = '⏳ Scanning...';
  btn.disabled = true;
  
  // 检查当前标签页是否是Instagram
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  if (!tab.url || !tab.url.includes('instagram.com')) {
    warning.style.display = 'block';
    warning.textContent = '⚠️ Please open your Instagram profile page (instagram.com/your_username) first';
    btn.textContent = '🔄 Scan Followers Now';
    btn.disabled = false;
    return;
  }
  
  warning.style.display = 'none';
  
  try {
    // 注入脚本获取关注者
    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      function: getFollowersFromPage
    });
    
    const currentFollowers = results[0].result || [];
    
    if (currentFollowers.length === 0) {
      warning.style.display = 'block';
      warning.textContent = '⚠️ Could not find followers. Make sure you are on your profile page and followers list is visible.';
      btn.textContent = '🔄 Scan Followers Now';
      btn.disabled = false;
      return;
    }
    
    // 对比之前的关注者列表
    const data = await chrome.storage.local.get(['followers']);
    const previousFollowers = data.followers || [];
    
    const previousSet = new Set(previousFollowers.map(f => f.username));
    const currentSet = new Set(currentFollowers.map(f => f.username));
    
    // 找出取关的人
    const unfollowers = [];
    for (const prev of previousFollowers) {
      if (!currentSet.has(prev.username)) {
        unfollowers.push({
          ...prev,
          detectedAt: Date.now()
        });
      }
    }
    
    // 找出新关注的人
    const newFollowers = [];
    for (const curr of currentFollowers) {
      if (!previousSet.has(curr.username)) {
        newFollowers.push({
          ...curr,
          detectedAt: Date.now()
        });
      }
    }
    
    // 保存数据
    const existingUnfollowers = (await chrome.storage.local.get('unfollowers')).unfollowers || [];
    const existingNewFollowers = (await chrome.storage.local.get('newFollowers')).newFollowers || [];
    
    await chrome.storage.local.set({
      followers: currentFollowers,
      unfollowers: [...unfollowers, ...existingUnfollowers].slice(0, 100),
      newFollowers: [...newFollowers, ...existingNewFollowers].slice(0, 100),
      lastSync: Date.now()
    });
    
    loadData();
    
    btn.textContent = '✅ Scan Complete!';
    setTimeout(() => {
      btn.textContent = '🔄 Scan Followers Now';
      btn.disabled = false;
    }, 2000);
    
  } catch (error) {
    console.error(error);
    warning.style.display = 'block';
    warning.textContent = '⚠️ Error: ' + error.message;
    btn.textContent = '🔄 Scan Followers Now';
    btn.disabled = false;
  }
}

// 在页面中获取关注者列表
function getFollowersFromPage() {
  const followers = [];
  
  // 尝试多种方式获取关注者
  // 方式1: 从关注者弹窗中获取
  const followerItems = document.querySelectorAll('div[role="dialog"] a[href^="/"]');
  
  if (followerItems.length > 0) {
    followerItems.forEach(item => {
      const href = item.getAttribute('href');
      const username = href.replace('/', '').replace('/', '');
      if (username && !followers.find(f => f.username === username)) {
        followers.push({
          username: username,
          profileUrl: 'https://www.instagram.com' + href
        });
      }
    });
  }
  
  // 方式2: 从主页面获取（适用于自己的资料页）
  if (followers.length === 0) {
    // 获取粉丝数
    const followersLink = document.querySelector('a[href$="/followers/"]');
    if (followersLink) {
      // 点击打开关注者列表
      followersLink.click();
    }
  }
  
  return followers;
}

async function exportData() {
  const data = await chrome.storage.local.get(null);
  
  const exportObj = {
    exportDate: new Date().toISOString(),
    followers: data.followers || [],
    unfollowers: data.unfollowers || [],
    newFollowers: data.newFollowers || []
  };
  
  const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = `instagram-tracker-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  
  URL.revokeObjectURL(url);
}

async function clearData() {
  if (confirm('Are you sure you want to clear all data? This cannot be undone.')) {
    await chrome.storage.local.clear();
    loadData();
  }
}