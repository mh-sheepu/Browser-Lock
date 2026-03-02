document.addEventListener('DOMContentLoaded', () => {
    const passwordInput = document.getElementById('passwordInput');
    const unlockBtn = document.getElementById('unlockBtn');
    const errorMessage = document.getElementById('errorMessage');
    const showHintLink = document.getElementById('showHintLink');
    const hintText = document.getElementById('hintText');

    // Focus input on load
    passwordInput.focus();

    showHintLink.addEventListener('click', (e) => {
        e.preventDefault();
        chrome.storage.local.get(['hint'], (result) => {
            if (result.hint) {
                hintText.textContent = `Hint: ${result.hint}`;
                hintText.style.display = 'block';
                showHintLink.style.display = 'none';
            } else {
                hintText.textContent = "No hint set.";
                hintText.style.display = 'block';
            }
        });
    });

    function attemptUnlock() {
        const inputPassword = passwordInput.value;
        
        chrome.storage.local.get(['password'], (result) => {
            const storedPassword = result.password || 'admin'; // Default fallback
            
            if (inputPassword === storedPassword) {
                chrome.runtime.sendMessage({ action: 'unlock' }, (response) => {
                    if (response && response.success) {
                        try {
                            window.close(); // Try to close the tab
                        } catch (e) {
                            // If window.close() fails (scripts can't always close windows they didn't open 'freshly')
                            // We can redirect to a new tab page or just show a success message
                            document.body.innerHTML = '<h1>Browser Unlocked</h1><p>You can close this tab now.</p>';
                        }
                    }
                });
            } else {
                errorMessage.textContent = 'Incorrect password. Please try again.';
                passwordInput.value = '';
                passwordInput.focus();
                
                // Shake animation effect
                const container = document.querySelector('.lock-container');
                container.animate([
                    { transform: 'translateX(0)' },
                    { transform: 'translateX(-10px)' },
                    { transform: 'translateX(10px)' },
                    { transform: 'translateX(0)' }
                ], {
                    duration: 300,
                    iterations: 1
                });
            }
        });
    }

    unlockBtn.addEventListener('click', attemptUnlock);

    passwordInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            attemptUnlock();
        }
    });

    // Prevent closing via keyboard (Alt+F4 etc not preventable, but standard close shortcuts might be intercepted in some contexts - hard in web extensions)
    // We rely on the background script to re-open it if malicious intent.
});

// Prevent back navigation
history.pushState(null, null, location.href);
window.onpopstate = function () {
    history.go(1);
};
