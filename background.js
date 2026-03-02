const INACTIVITY_LIMIT_MINUTES = 5; // Lock after 5 minutes of inactivity

// Check if locked status is set, if not, initialize
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(['isLocked', 'password'], (result) => {
    if (result.isLocked === undefined) {
      chrome.storage.local.set({ isLocked: false });
    }
    if (!result.password) {
      // Default password if none set (User should change this)
      chrome.storage.local.set({ password: 'admin' });
    }
  });
});

// Lock on startup
chrome.runtime.onStartup.addListener(() => {
  lockBrowser();
});

// Lock on inactivity
chrome.idle.setDetectionInterval(INACTIVITY_LIMIT_MINUTES * 60);
chrome.idle.onStateChanged.addListener((state) => {
  if (state === 'idle' || state === 'locked') {
    lockBrowser();
  }
});

function lockBrowser() {
  chrome.storage.local.set({ isLocked: true }, () => {
    openLockScreen();
  });
}

function openLockScreen() {
  const lockUrl = chrome.runtime.getURL('lock.html');
  
  chrome.tabs.query({}, (tabs) => {
    let lockTabExists = false;
    tabs.forEach(tab => {
      if (tab.url === lockUrl) {
        lockTabExists = true;
        chrome.tabs.update(tab.id, { active: true });
      }
    });

    if (!lockTabExists) {
      chrome.tabs.create({ url: lockUrl, active: true }, (tab) => {
        // Optionally make it pinned or fullscreen if possible depending on browser policies
      });
    }
  });
}

// Listen for messages from lock screen to unlock
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'unlock') {
    chrome.storage.local.set({ isLocked: false });
    sendResponse({ success: true });
  } else if (request.action === 'checkLock') {
     chrome.storage.local.get(['isLocked'], (result) => {
        if (result.isLocked) {
            openLockScreen();
        }
     });
  }
});

// Enforce lock by monitoring tab activation
chrome.tabs.onActivated.addListener((activeInfo) => {
  chrome.storage.local.get(['isLocked'], (result) => {
    if (result.isLocked) {
      chrome.tabs.get(activeInfo.tabId, (tab) => {
        const lockUrl = chrome.runtime.getURL('lock.html');
        // If tab is undefined or url is missing (restricted page), assume not lock screen
        if (!tab || !tab.url || !tab.url.startsWith(lockUrl)) {
           openLockScreen();
        }
      });
    }
  });
});

// Enforce lock by monitoring window focus
chrome.windows.onFocusChanged.addListener((windowId) => {
    if (windowId === chrome.windows.WINDOW_ID_NONE) return;

    chrome.storage.local.get(['isLocked'], (result) => {
        if (result.isLocked) {
           // We need to check if the currently active tab in this focused window is the lock screen
           chrome.tabs.query({ active: true, windowId: windowId }, (tabs) => {
               if (tabs.length > 0) {
                   const tab = tabs[0];
                   const lockUrl = chrome.runtime.getURL('lock.html');
                   if (!tab.url || !tab.url.startsWith(lockUrl)) {
                       openLockScreen();
                   }
               } else {
                   openLockScreen();
               }
           });
        }
    });
});

// Prevent closing the lock tab if browser is locked? 
// This is tricky in strict extension policies, but we can re-open it if closed.
chrome.tabs.onRemoved.addListener((tabId, removeInfo) => {
  chrome.storage.local.get(['isLocked'], (result) => {
    if (result.isLocked) {
      // Check if the closed tab was the lock screen, if so, reopen it.
      // But simpler logic: just ensure lock screen is always present if locked.
      setTimeout(() => {
          chrome.tabs.query({ url: chrome.runtime.getURL('lock.html') }, (tabs) => {
              if (tabs.length === 0) {
                 openLockScreen();
              }
          });
      }, 500); 
    }
  });
});
