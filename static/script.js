document.addEventListener('DOMContentLoaded', () => {
    const chatMessages = document.getElementById('chat-messages');
    const messageInput = document.getElementById('message-input');
    const sendBtn = document.getElementById('send-btn');
    const voiceBtn = document.getElementById('voice-btn');
    const themeToggle = document.getElementById('theme-toggle');
    const typingIndicator = document.getElementById('typing-indicator');

    // Theme logic
    const currentTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', currentTheme);
    updateThemeIcon(currentTheme);

    themeToggle.addEventListener('click', () => {
        const theme = document.documentElement.getAttribute('data-theme');
        const newTheme = theme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
        updateThemeIcon(newTheme);
    });

    function updateThemeIcon(theme) {
        if (theme === 'dark') {
            themeToggle.innerHTML = '<i class="fa-solid fa-sun"></i>';
        } else {
            themeToggle.innerHTML = '<i class="fa-solid fa-moon"></i>';
        }
    }

    // Load Chat History
    const chatHistory = JSON.parse(localStorage.getItem('chatHistory')) || [];
    if (chatHistory.length === 0) {
        // Welcome message
        addMessageToUI('bot', {
            message: "Hello! I am your AI Health Assistant. Please describe your symptoms, and I will try to help. For example: 'I have a headache and fever'.",
            isWelcome: true
        });
    } else {
        chatHistory.forEach(msg => addMessageToUI(msg.sender, msg.data, msg.time));
    }

    // Speech to text setup
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let recognition = null;
    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.continuous = false;
        recognition.lang = 'en-US';

        recognition.onstart = function() {
            voiceBtn.classList.add('recording');
        };

        recognition.onresult = function(event) {
            const current = event.resultIndex;
            const transcript = event.results[current][0].transcript;
            messageInput.value = transcript;
            voiceBtn.classList.remove('recording');
        };

        recognition.onerror = function(event) {
            console.error(event.error);
            voiceBtn.classList.remove('recording');
        };

        recognition.onend = function() {
            voiceBtn.classList.remove('recording');
        };
    } else {
        voiceBtn.style.display = 'none'; // Hide if not supported
    }

    voiceBtn.addEventListener('click', () => {
        if (recognition) {
            if (voiceBtn.classList.contains('recording')) {
                recognition.stop();
            } else {
                recognition.start();
            }
        }
    });

    // Send Message Logic
    sendBtn.addEventListener('click', sendMessage);
    messageInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') sendMessage();
    });

    function sendMessage() {
        const text = messageInput.value.trim();
        if (!text) return;

        // User message
        const userData = { message: text };
        messageInput.value = '';
        addMessageToUI('user', userData);
        saveToHistory('user', userData);

        // Show typing
        chatMessages.appendChild(typingIndicator);
        typingIndicator.style.display = 'flex';
        scrollToBottom();

        // API Call
        fetch('/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message: text })
        })
        .then(response => response.json())
        .then(data => {
            typingIndicator.style.display = 'none';
            addMessageToUI('bot', data);
            saveToHistory('bot', data);
        })
        .catch(error => {
            console.error('Error:', error);
            typingIndicator.style.display = 'none';
            const errorData = { message: "Sorry, I am having trouble connecting to the server.", isWelcome: true };
            addMessageToUI('bot', errorData);
        });
    }

    function addMessageToUI(sender, data, timeStr = null) {
        const msgDiv = document.createElement('div');
        msgDiv.classList.add('message', sender);
        
        const time = timeStr || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        if (sender === 'user') {
            msgDiv.innerHTML = `
                <div class="bubble">
                    ${data.message}
                </div>
                <div class="time">${time}</div>
            `;
        } else {
            let innerHTML = `<div class="bubble">`;
            
            // Format bot reply
            if (data.isWelcome || data.error) {
                innerHTML += `<p>${data.message}</p>`;
            } else {
                innerHTML += `<div class="rich-response">`;
                
                // Severity badge
                if (data.severity) {
                    const badgeClass = data.severity === 'High' ? 'badge-high' : 
                                     data.severity === 'Medium' ? 'badge-medium' : 'badge-low';
                    innerHTML += `<span class="health-badge ${badgeClass}">Severity: ${data.severity}</span>`;
                }

                innerHTML += `<p><strong>${data.message}</strong></p>`;

                if (data.condition) {
                    innerHTML += `<div class="info-section">
                        <strong>Possible Conditions:</strong> ${data.condition}
                    </div>`;
                }
                
                if (data.action) {
                    innerHTML += `<div class="info-section">
                        <strong>Recommended Action:</strong> ${data.action}
                    </div>`;
                }

                if (data.meds) {
                    innerHTML += `<div class="info-section">
                        <strong>Suggested Medicine (OTC):</strong> ${data.meds}
                    </div>`;
                }

                if (data.doc) {
                    innerHTML += `<div class="info-section">
                        <strong>Doctor Recommendation:</strong> ${data.doc}
                    </div>`;
                }

                if (data.tips && data.tips.length > 0) {
                    innerHTML += `<div class="info-section">
                        <strong>Health Tips:</strong>
                        <ul class="tips-list">
                            ${data.tips.map(tip => `<li>${tip}</li>`).join('')}
                        </ul>
                    </div>`;
                }
                
                innerHTML += `</div>`;
            }

            innerHTML += `</div><div class="time">${time}</div>`;
            msgDiv.innerHTML = innerHTML;
        }

        // Insert before typing indicator
        chatMessages.insertBefore(msgDiv, typingIndicator);
        scrollToBottom();
    }

    function saveToHistory(sender, data) {
        const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const history = JSON.parse(localStorage.getItem('chatHistory')) || [];
        history.push({ sender, data, time });
        localStorage.setItem('chatHistory', JSON.stringify(history));
    }

    function scrollToBottom() {
        // Add a small delay to ensure rendering is complete before scrolling
        setTimeout(() => {
            chatMessages.scrollTop = chatMessages.scrollHeight;
        }, 50);
    }
});
