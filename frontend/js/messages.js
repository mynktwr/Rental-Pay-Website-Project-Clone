document.addEventListener('DOMContentLoaded', async () => {
  const API = window.RentalPayAPI;

  const conversationList = document.getElementById('conversationList');
  const chatHistory = document.getElementById('chatHistory');
  const chatTitle = document.getElementById('chatTitle');
  const propertyTitle = document.getElementById('propertyTitle');
  const messageForm = document.getElementById('messageForm');
  const messageInput = document.getElementById('messageInput');
  const messageFeedback = document.getElementById('messageFeedback');
  const unreadCount = document.getElementById('unreadCount');

  const currentUser = API.getUser();

  let conversations = [];
  let selectedConversation = null;
  let refreshTimer = null;

  const escapeHTML = value =>
    String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    })[char]);

  const formatDate = date =>
    new Date(date).toLocaleString();

  if (!API.getToken() || !currentUser) {
    conversationList.innerHTML =
      '<p>Please log in to access messages.</p>';
    return;
  }

  if (!['OWNER', 'TENANT'].includes(currentUser.role)) {
    conversationList.innerHTML =
      '<p>Messaging is available only for Owners and Tenants.</p>';
    return;
  }

  async function loadUnreadCount() {
    try {
      const result = await API.messagesAPI.getUnreadCount();
      unreadCount.textContent = result.unread_count ?? 0;
    } catch (error) {
      console.error('Unread count error:', error);
    }
  }

  function renderConversations() {
    if (!conversations.length) {
      conversationList.innerHTML =
        '<p class="message-info">No conversations yet.</p>';
      return;
    }

    conversationList.innerHTML = conversations.map((item, index) => {
      const active =
        selectedConversation &&
        selectedConversation.property.id === item.property.id &&
        selectedConversation.other_user.id === item.other_user.id;

      return `
        <div class="conversation-item ${active ? 'active' : ''}"
             data-conversation-index="${index}">

          <h4>${escapeHTML(item.other_user.full_name)}</h4>

          <p>${escapeHTML(item.property.title)}</p>

          <p>${escapeHTML(item.last_message.message)}</p>

          ${
            item.unread_count > 0
              ? `<span class="unread-badge">${item.unread_count} unread</span>`
              : ''
          }

        </div>
      `;
    }).join('');
  }

  async function loadConversations() {
    try {
      const result = await API.messagesAPI.getConversations();
      conversations = result.conversations || [];

      renderConversations();
      await loadUnreadCount();

      if (selectedConversation) {
        const updated = conversations.find(item =>
          item.property.id === selectedConversation.property.id &&
          item.other_user.id === selectedConversation.other_user.id
        );

        if (updated) {
          selectedConversation = updated;
        }
      }
    } catch (error) {
      conversationList.innerHTML =
        `<p>${escapeHTML(error.message)}</p>`;
    }
  }

  async function openConversation(item) {
    selectedConversation = item;

    renderConversations();

    chatTitle.textContent = item.other_user.full_name;
    propertyTitle.textContent =
      `Property: ${item.property.title}`;

    chatHistory.innerHTML =
      '<p class="message-info">Loading messages...</p>';

    messageForm.hidden = false;
    messageFeedback.textContent = '';

    try {
      const result = await API.messagesAPI.getConversation(
        item.property.id,
        item.other_user.id
      );

      renderMessages(result.messages || []);

      await loadConversations();
    } catch (error) {
      chatHistory.innerHTML =
        `<p>${escapeHTML(error.message)}</p>`;
    }
  }

  function renderMessages(messages) {
    if (!messages.length) {
      chatHistory.innerHTML =
        '<p class="message-info">No messages yet.</p>';
      return;
    }

    chatHistory.innerHTML = messages.map(message => `
      <div class="chat-message ${
        message.sender_id === currentUser.id ? 'mine' : ''
      }">

        <strong>
          ${escapeHTML(message.sender.full_name)}
        </strong>

        <p>${escapeHTML(message.message)}</p>

        <small>${formatDate(message.created_at)}</small>

      </div>
    `).join('');

    chatHistory.scrollTop = chatHistory.scrollHeight;
  }

  conversationList.addEventListener('click', async event => {
    const item = event.target.closest('[data-conversation-index]');

    if (!item) return;

    const index = Number(item.dataset.conversationIndex);

    if (!Number.isInteger(index) || !conversations[index]) return;

    await openConversation(conversations[index]);
  });

  messageForm.addEventListener('submit', async event => {
    event.preventDefault();

    if (!selectedConversation) return;

    const message = messageInput.value.trim();

    if (!message) return;

    const button = messageForm.querySelector('button');

    try {
      button.disabled = true;
      messageFeedback.textContent = 'Sending message...';

      await API.messagesAPI.sendMessage(
        selectedConversation.property.id,
        selectedConversation.other_user.id,
        message
      );

      messageInput.value = '';
      messageFeedback.textContent = 'Message sent successfully.';

      const result = await API.messagesAPI.getConversation(
        selectedConversation.property.id,
        selectedConversation.other_user.id
      );

      renderMessages(result.messages || []);
      await loadConversations();

    } catch (error) {
      messageFeedback.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  await loadConversations();

  // Refresh conversation list and unread count periodically.
  refreshTimer = setInterval(async () => {
    await loadConversations();

    if (selectedConversation) {
      try {
        const result = await API.messagesAPI.getConversation(
          selectedConversation.property.id,
          selectedConversation.other_user.id
        );

        renderMessages(result.messages || []);
      } catch (error) {
        console.error('Conversation refresh error:', error);
      }
    }
  }, 15000);

  window.addEventListener('beforeunload', () => {
    if (refreshTimer) clearInterval(refreshTimer);
  });
});