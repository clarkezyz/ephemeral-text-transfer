/**
 * ZYZ DYNAMICS Secure Bridge - Client Interface
 * Revolutionary anonymous text transfer that finally solves the universal problem
 */

class SecureBridge {
    constructor() {
        this.apiEndpoint = './bridge.php';
        this.init();
    }

    /**
     * Initialize the secure bridge interface
     */
    init() {
        this.setupEventListeners();
        this.setupCharacterCounter();
        this.loadSystemStatus();
        
        // Refresh status every 30 seconds
        setInterval(() => this.loadSystemStatus(), 30000);
        
        console.log('🌉 ZYZ Secure Bridge initialized - Privacy guaranteed');
    }

    /**
     * Setup all event listeners
     */
    setupEventListeners() {
        // Store form
        document.getElementById('store-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.storeText();
        });

        // Retrieve form
        document.getElementById('retrieve-form').addEventListener('submit', (e) => {
            e.preventDefault();
            this.retrieveText();
        });

        // Input validation and formatting
        document.getElementById('store-number').addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/[^0-9]/g, '').substring(0, 10);
        });

        document.getElementById('retrieve-number').addEventListener('input', (e) => {
            e.target.value = e.target.value.replace(/[^0-9]/g, '').substring(0, 10);
        });

        // Keyboard shortcuts
        document.addEventListener('keydown', (e) => {
            // Ctrl/Cmd + Enter to submit focused form
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                const activeElement = document.activeElement;
                const storeForm = document.getElementById('store-form');
                const retrieveForm = document.getElementById('retrieve-form');
                
                if (storeForm.contains(activeElement)) {
                    e.preventDefault();
                    this.storeText();
                } else if (retrieveForm.contains(activeElement)) {
                    e.preventDefault();
                    this.retrieveText();
                }
            }
        });

        // Auto-focus for better UX
        document.getElementById('store-text').addEventListener('focus', () => {
            this.hideResult('store-result');
        });

        document.getElementById('retrieve-number').addEventListener('focus', () => {
            this.hideResult('retrieve-result');
        });
    }

    /**
     * Setup character counter for text area
     */
    setupCharacterCounter() {
        const textArea = document.getElementById('store-text');
        const counter = document.getElementById('char-counter');
        const maxLength = 100000;

        textArea.addEventListener('input', () => {
            const length = textArea.value.length;
            counter.textContent = `${length.toLocaleString()} / ${maxLength.toLocaleString()}`;
            
            // Update counter styling based on usage
            counter.classList.remove('warning', 'danger');
            if (length > maxLength * 0.9) {
                counter.classList.add('danger');
            } else if (length > maxLength * 0.75) {
                counter.classList.add('warning');
            }
        });
    }

    /**
     * Store text with two-field password system
     */
    async storeText() {
        const text = document.getElementById('store-text').value.trim();
        const number = document.getElementById('store-number').value.trim();
        const password = document.getElementById('store-password').value.trim();

        // Validation
        if (!text) {
            this.showNotification('Please enter some text to store', 'error');
            document.getElementById('store-text').focus();
            return;
        }

        if (!number) {
            this.showNotification('Please enter a number', 'error');
            document.getElementById('store-number').focus();
            return;
        }

        if (!password) {
            this.showNotification('Please enter a password', 'error');
            document.getElementById('store-password').focus();
            return;
        }

        if (!/^[0-9]+$/.test(number)) {
            this.showNotification('Number must contain only digits', 'error');
            document.getElementById('store-number').focus();
            return;
        }

        try {
            this.showLoading('store');
            
            const response = await this.apiCall('store', {
                number: number,
                password: password,
                text: text
            });

            this.hideLoading('store');

            if (response.success) {
                this.showResult('store-result', {
                    type: 'success',
                    title: '✅ Text Stored Successfully!',
                    message: `Your text has been securely encrypted and stored for ${response.data.expires_in_minutes} minutes.`,
                    details: [
                        `🔐 Secured with number "${number}" + password`,
                        `⏰ Expires automatically in ${response.data.expires_in_minutes} minutes`,
                        `🔒 Encrypted with AES-256`,
                        `📍 Key hint: ${response.data.key_hint}`
                    ]
                });

                // Clear sensitive fields for security
                document.getElementById('store-text').value = '';
                document.getElementById('store-number').value = '';
                document.getElementById('store-password').value = '';
                
                // Update character counter
                document.getElementById('char-counter').textContent = '0 / 100,000';
                
                this.showNotification('Text stored securely! Clear the form for your privacy.', 'success');
                
                // Refresh status
                this.loadSystemStatus();
                
            } else {
                this.showResult('store-result', {
                    type: 'error',
                    title: '❌ Storage Failed',
                    message: response.error,
                    details: [
                        '🔄 Please try again with different number/password',
                        '⚠️ Make sure your text is under 100KB',
                        '🛡️ Rate limiting may apply for security'
                    ]
                });
                
                this.showNotification(response.error, 'error');
            }

        } catch (error) {
            this.hideLoading('store');
            console.error('Store error:', error);
            
            this.showResult('store-result', {
                type: 'error',
                title: '❌ Connection Error',
                message: 'Failed to connect to the secure bridge. Please check your internet connection and try again.',
                details: [
                    '🌐 Check your internet connection',
                    '🔄 Refresh the page and try again',
                    '⚠️ If the problem persists, the service may be temporarily unavailable'
                ]
            });
            
            this.showNotification('Connection error. Please try again.', 'error');
        }
    }

    /**
     * Retrieve text with two-field password system
     */
    async retrieveText() {
        const number = document.getElementById('retrieve-number').value.trim();
        const password = document.getElementById('retrieve-password').value.trim();

        // Validation
        if (!number) {
            this.showNotification('Please enter the number', 'error');
            document.getElementById('retrieve-number').focus();
            return;
        }

        if (!password) {
            this.showNotification('Please enter the password', 'error');
            document.getElementById('retrieve-password').focus();
            return;
        }

        if (!/^[0-9]+$/.test(number)) {
            this.showNotification('Number must contain only digits', 'error');
            document.getElementById('retrieve-number').focus();
            return;
        }

        try {
            this.showLoading('retrieve');
            
            const response = await this.apiCall('retrieve', {
                number: number,
                password: password
            });

            this.hideLoading('retrieve');

            if (response.success) {
                this.showResult('retrieve-result', {
                    type: 'success',
                    title: '✅ Text Retrieved Successfully!',
                    message: `Found text stored on ${response.data.created_at}`,
                    content: response.data.text,
                    details: [
                        `⏰ Expires in ${response.data.expires_in_minutes} minutes`,
                        `📊 Retrieved ${response.data.retrieval_count} time(s)`,
                        `🔒 Securely decrypted`,
                        `📋 Click "Copy to Clipboard" to copy the text`
                    ]
                });

                this.showNotification('Text retrieved! Copy it quickly.', 'success');
                
                // Auto-select the text for easy copying
                setTimeout(() => {
                    const contentElement = document.querySelector('#retrieve-result .result-content');
                    if (contentElement) {
                        this.selectText(contentElement);
                    }
                }, 100);

            } else {
                this.showResult('retrieve-result', {
                    type: 'error',
                    title: '❌ Retrieval Failed',
                    message: response.error,
                    details: [
                        '🔍 Double-check your number and password',
                        '⏰ Text may have expired (1 hour limit)',
                        '🔐 Number and password must match exactly',
                        '📝 Remember: entries are case-sensitive'
                    ]
                });
                
                this.showNotification(response.error, 'error');
            }

        } catch (error) {
            this.hideLoading('retrieve');
            console.error('Retrieve error:', error);
            
            this.showResult('retrieve-result', {
                type: 'error',
                title: '❌ Connection Error',
                message: 'Failed to connect to the secure bridge. Please check your internet connection and try again.',
                details: [
                    '🌐 Check your internet connection',
                    '🔄 Refresh the page and try again',
                    '⚠️ If the problem persists, the service may be temporarily unavailable'
                ]
            });
            
            this.showNotification('Connection error. Please try again.', 'error');
        }
    }

    /**
     * Load and display system status
     */
    async loadSystemStatus() {
        try {
            const response = await fetch(this.apiEndpoint, {
                method: 'GET',
                headers: {
                    'Accept': 'application/json'
                }
            });

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }

            const data = await response.json();

            if (data.success) {
                document.getElementById('active-entries').textContent = data.data.active_entries;
                document.getElementById('storage-size').textContent = this.formatBytes(data.data.total_storage_bytes);
            }

        } catch (error) {
            console.warn('Status load failed:', error);
            document.getElementById('active-entries').textContent = '?';
            document.getElementById('storage-size').textContent = '?';
        }
    }

    /**
     * Make API call to bridge backend
     */
    async apiCall(action, data) {
        const response = await fetch(this.apiEndpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json'
            },
            body: JSON.stringify({
                action: action,
                ...data
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        return await response.json();
    }

    /**
     * Show loading state
     */
    showLoading(section) {
        const button = document.getElementById(`${section}-button`);
        const loading = document.getElementById(`${section}-loading`);
        
        button.disabled = true;
        button.style.opacity = '0.5';
        loading.style.display = 'block';
        
        this.hideResult(`${section}-result`);
    }

    /**
     * Hide loading state
     */
    hideLoading(section) {
        const button = document.getElementById(`${section}-button`);
        const loading = document.getElementById(`${section}-loading`);
        
        button.disabled = false;
        button.style.opacity = '1';
        loading.style.display = 'none';
    }

    /**
     * Show result in result box
     */
    showResult(resultId, result) {
        const resultBox = document.getElementById(resultId);
        const isSuccess = result.type === 'success';
        
        resultBox.className = `result-box ${result.type}`;
        
        let html = `
            <div style="font-weight: 600; font-size: 1.1em; margin-bottom: 10px;">
                ${result.title}
            </div>
            <div style="margin-bottom: 15px; color: #ccc;">
                ${result.message}
            </div>
        `;

        // Add content if provided (for retrieved text)
        if (result.content) {
            html += `
                <div class="result-content" id="result-content-${Date.now()}">${this.escapeHtml(result.content)}</div>
                <div class="result-actions">
                    <button class="copy-button" onclick="window.secureBridge.copyToClipboard('result-content-${Date.now()}')">
                        📋 Copy to Clipboard
                    </button>
                    <button class="copy-button" onclick="window.secureBridge.selectText(document.getElementById('result-content-${Date.now()}'))">
                        📝 Select All
                    </button>
                </div>
            `;
        }

        // Add details list
        if (result.details && result.details.length > 0) {
            html += '<div style="margin-top: 15px; font-size: 0.9em; color: #888;">';
            result.details.forEach(detail => {
                html += `<div style="margin: 5px 0;">• ${detail}</div>`;
            });
            html += '</div>';
        }

        resultBox.innerHTML = html;
        resultBox.style.display = 'block';
        
        // Scroll result into view
        resultBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    /**
     * Hide result box
     */
    hideResult(resultId) {
        const resultBox = document.getElementById(resultId);
        resultBox.style.display = 'none';
    }

    /**
     * Copy text to clipboard
     */
    async copyToClipboard(elementId) {
        const element = document.getElementById(elementId);
        const text = element.textContent;
        
        try {
            if (navigator.clipboard && window.isSecureContext) {
                await navigator.clipboard.writeText(text);
            } else {
                // Fallback for older browsers
                this.selectText(element);
                document.execCommand('copy');
            }
            
            // Visual feedback
            const button = event.target;
            const originalText = button.textContent;
            button.textContent = '✅ Copied!';
            button.classList.add('copied');
            
            setTimeout(() => {
                button.textContent = originalText;
                button.classList.remove('copied');
            }, 2000);
            
            this.showNotification('Text copied to clipboard!', 'success');
            
        } catch (error) {
            console.error('Copy failed:', error);
            this.showNotification('Copy failed. Please select and copy manually.', 'error');
            this.selectText(element);
        }
    }

    /**
     * Select all text in element
     */
    selectText(element) {
        if (window.getSelection && document.createRange) {
            const selection = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents(element);
            selection.removeAllRanges();
            selection.addRange(range);
        } else if (document.body.createTextRange) {
            const range = document.body.createTextRange();
            range.moveToElementText(element);
            range.select();
        }
    }

    /**
     * Show notification
     */
    showNotification(message, type = 'success') {
        // Remove existing notifications
        const existing = document.querySelectorAll('.notification');
        existing.forEach(n => n.remove());
        
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Trigger animation
        setTimeout(() => notification.classList.add('show'), 10);
        
        // Auto-hide after 4 seconds
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 4000);
    }

    /**
     * Format bytes to human readable string
     */
    formatBytes(bytes) {
        if (bytes === 0) return '0 B';
        
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
    }

    /**
     * Escape HTML to prevent XSS
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.secureBridge = new SecureBridge();
});

// Global utility functions for button onclick events
window.copyToClipboard = (elementId) => window.secureBridge.copyToClipboard(elementId);
window.selectText = (element) => window.secureBridge.selectText(element);