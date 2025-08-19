const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const chatBox = document.getElementById('chat-box');
/**
 * Appends a new message to the chat box.
 * @param {string} sender - The sender of the message ('user' or 'bot').
 * @param {string} text - The message content.
 * @returns {HTMLElement} The created message element.
 */
function appendMessage(sender, text) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);
  msg.textContent = text;
  chatBox.appendChild(msg);
  // Auto-scroll to the latest message
  chatBox.scrollTop = chatBox.scrollHeight;
  return msg;
}

/**
 * Converts a Markdown-like string from Gemini into safe HTML.
 * Handles bold, headings, lists, and line breaks.
 * @param {string} text The raw text from the bot.
 * @returns {string} The formatted HTML string.
 */
function formatBotMessage(text) {
  let html = text;

  // Bold: **text** -> <strong>text</strong>
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

  // Headings: ### Heading -> <h3>Heading</h3> (must be at the start of a line)
  html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
  html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
  html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

  // Horizontal Rule: ---
  html = html.replace(/^---$/gm, '<hr>');

  // Unordered Lists (consecutive lines starting with *)
  html = html.replace(/^\* (.*(?:\n\* .*)*)/gm, (match) => {
    const items = match.split('\n').map(item => `<li>${item.replace(/^\* /, '')}</li>`).join('');
    return `<ul>${items}</ul>`;
  });

  // Ordered Lists (consecutive lines starting with 1.)
  html = html.replace(/^\d+\. (.*(?:\n\d+\. .*)*)/gm, (match) => {
    const items = match.split('\n').map(item => `<li>${item.replace(/^\d+\. /, '')}</li>`).join('');
    return `<ol>${items}</ol>`;
  });

  // Replace any remaining newlines with <br> for paragraph breaks
  html = html.replace(/\n/g, '<br>');

  return html;
}


form.addEventListener('submit', async function (e) {
  e.preventDefault();

  const userMessage = input.value.trim();
  if (!userMessage) return;

  // 1. Add the user's message to the chat box
  appendMessage('user', userMessage);
  input.value = '';

  // 2. Show a temporary "Thinking..." message and get a reference to it
  const thinkingMessageElement = appendMessage('bot', 'Gemini is thinking...');

  try {
    // 3. Send the user's message to the backend API
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: userMessage }],
      }),
    });

    if (!response.ok) {
      throw new Error('Failed to get response from server.');
    }

    const data = await response.json();

    // 4. Replace the "Thinking..." message with the AI's reply or an error
    if (data && data.result) {
      // Convert Markdown to HTML and render it
      thinkingMessageElement.innerHTML = formatBotMessage(data.result);
    } else {
      thinkingMessageElement.textContent = 'Sorry, no response received.';
    }
  } catch (error) {
    console.error('Error fetching chat response:', error);
    // 5. If an error occurs, update the message to show failure
    thinkingMessageElement.textContent = 'Failed to get response from server.';
  }
});
