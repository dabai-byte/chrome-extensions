// content.js - Instagram页面内容脚本

// 监听来自popup的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'getFollowers') {
    const followers = extractFollowers();
    sendResponse({ followers: followers });
  } else if (request.action === 'clickFollowersTab') {
    clickFollowersTab();
    sendResponse({ success: true });
  }
  return true;
});

function extractFollowers() {
  const followers = [];
  
  // 方式1: 从关注者弹窗列表中提取
  const dialogItems = document.querySelectorAll('div[role="dialog"] li');
  
  dialogItems.forEach(li => {
    const link = li.querySelector('a[href^="/"]');
    if (link) {
      const href = link.getAttribute('href');
      const username = href.replace(/\//g, '');
      if (username && username.length > 0 && !followers.find(f => f.username === username)) {
        followers.push({
          username: username,
          profileUrl: 'https://www.instagram.com/' + username,
          scannedAt: Date.now()
        });
      }
    }
  });
  
  return followers;
}

function clickFollowersTab() {
  // 点击关注者链接打开弹窗
  const followersLink = document.querySelector('a[href$="/followers/"], a[href*="/followers"]');
  if (followersLink) {
    followersLink.click();
  }
}

// 自动检测当前用户名
function getCurrentUsername() {
  const profileLink = document.querySelector('a[href^="/"][role="link"]');
  if (profileLink) {
    return profileLink.getAttribute('href').replace('/', '');
  }
  return null;
}

// 页面加载时通知background
if (window.location.pathname.includes('instagram.com')) {
  chrome.runtime.sendMessage({
    type: 'INSTAGRAM_PAGE_LOADED',
    url: window.location.href
  });
}