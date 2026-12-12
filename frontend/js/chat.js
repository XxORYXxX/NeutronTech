// Chat - Conversation history stored on the client to avoid mixing sessions
let historyChat = [];

// Escape HTML special characters so user input and bot replies are displayed as text, never executed
function escapeHtml(text) {
    return String(text)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

// Toggle the chat window (show/hide)
document.querySelector('.chat-float-icon').onclick = function () {
    const chatWindow = document.querySelector('.chat-window');
    if (chatWindow.style.display === 'flex') {
        chatWindow.style.display = 'none';
    } else {
        chatWindow.style.display = 'flex';
    }
};

// Close the chat window
document.querySelector('.chat-close').onclick = function () {
    document.querySelector('.chat-window').style.display = 'none';
};

// Send a message on button click
document.querySelector('.chat-send').onclick = sendMessage;

// Send a message on Enter key press
document.querySelector('.userInput').addEventListener('keydown', function (e) {
    if (e.key === 'Enter') sendMessage();
});

// Send the user message to the server and display the bot reply
async function sendMessage() {
    const inputElem = document.querySelector('.userInput');
    const chatbox = document.querySelector('.chatbox');
    const input = inputElem.value.trim();
    if (!input) return;

    chatbox.innerHTML += `<p><b>You:</b> ${escapeHtml(input)}</p>`;
    inputElem.value = '';

    // Add typing indicator while waiting for the bot response
    const typingId = 'bot-typing';
    chatbox.innerHTML += `<p id="${typingId}"><i>Bot is typing...</i></p>`;
    chatbox.scrollTop = chatbox.scrollHeight;

    try {
        const res = await fetch(`${API_URL}/chat`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: input, history: historyChat }),
        });
        const data = await res.json();

        // Remove the typing indicator once the response arrives
        const typingElem = document.getElementById(typingId);
        if (typingElem) typingElem.remove();

        // Update local history with the new exchange (only when the server replied successfully)
        if (res.ok) {
            historyChat.push({ role: 'user', parts: [{ text: input }] });
            historyChat.push({ role: 'model', parts: [{ text: data.reply }] });
        }

        chatbox.innerHTML += `<p><b>Bot:</b> ${escapeHtml(data.reply)}</p>`;
        chatbox.scrollTop = chatbox.scrollHeight;
    } catch (error) {
        console.error('Error:', error);
        const typingElem = document.getElementById(typingId);
        if (typingElem) typingElem.remove();
        chatbox.innerHTML += `<p><b>Bot:</b> Client error. Please try again.</p>`;
        chatbox.scrollTop = chatbox.scrollHeight;
    }
}
