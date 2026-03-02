document.addEventListener('DOMContentLoaded', () => {
    const saveBtn = document.getElementById('saveBtn');
    const newPasswordInput = document.getElementById('newPassword');
    const passwordHintInput = document.getElementById('passwordHint');
    const statusDiv = document.getElementById('status');
    const lockNowBtn = document.getElementById('lockNowBtn');

    saveBtn.addEventListener('click', () => {
        const password = newPasswordInput.value;
        const hint = passwordHintInput.value;
        
        if (password) {
            chrome.storage.local.set({ password: password, hint: hint }, () => {
                statusDiv.textContent = 'Settings saved successfully!';
                statusDiv.classList.add('success');
                newPasswordInput.value = '';
                passwordHintInput.value = '';
                setTimeout(() => {
                    statusDiv.classList.remove('success');
                    statusDiv.textContent = '';
                }, 2000);
            });
        }
    });

    lockNowBtn.addEventListener('click', () => {
        chrome.storage.local.set({ isLocked: true }, () => {
             // We can't use chrome.runtime.getURL directly to open it from popup sometimes, 
             // sending message to background is safer to ensure it handles the tab creation
             chrome.tabs.create({ url: chrome.runtime.getURL('lock.html') });
             window.close();
        });
    });
});
