document.addEventListener('DOMContentLoaded', () => {
  const API = window.RentalPayAPI;

  let selectedTicketId = null;

  const form = document.getElementById('supportTicketForm');
  const ticketsBox = document.getElementById('myTickets');
  const historyBox = document.getElementById('replyHistory');
  const ticketInfo = document.getElementById('selectedTicketInfo');
  const replyForm = document.getElementById('supportReplyForm');

  function showMessage(id, message) {
    document.getElementById(id).textContent = message;
  }

  function escapeHTML(value) {
    return String(value ?? '').replace(/[&<>"']/g, char => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    })[char]);
  }

  async function loadTickets() {
    try {
      const result = await API.supportAPI.getMyTickets();
      ticketsBox.replaceChildren();

      if (!result.tickets || !result.tickets.length) {
        ticketsBox.textContent = 'No support tickets found.';
        return;
      }

      result.tickets.forEach(ticket => {
        const item = document.createElement('div');
        item.className = 'ticket-item';

        const heading = document.createElement('strong');
        heading.textContent = ticket.subject;

        const number = document.createElement('p');
        number.textContent = ticket.ticket_number;

        const status = document.createElement('span');
        status.className = 'ticket-status';
        status.textContent = ticket.status;

        item.append(heading, number, status);
        item.addEventListener('click', () => openTicket(ticket));
        ticketsBox.appendChild(item);
      });
    } catch (error) {
      ticketsBox.textContent = error.message;
    }
  }

  async function openTicket(ticket) {
    selectedTicketId = ticket.id;

    ticketInfo.textContent =
      `${ticket.ticket_number} — ${ticket.subject} (${ticket.status})`;

    replyForm.hidden = ticket.status === 'CLOSED';
    historyBox.textContent = 'Loading conversation...';

    try {
      const result = await API.supportAPI.getReplies(ticket.id);
      historyBox.replaceChildren();

      if (!result.replies || !result.replies.length) {
        historyBox.textContent = 'No replies yet.';
        return;
      }

      result.replies.forEach(reply => {
        const item = document.createElement('div');
        item.className =
          `reply ${reply.user?.role === 'ADMIN' ? 'admin' : ''}`;

        const author = document.createElement('strong');
        author.textContent =
          `${reply.user?.full_name || 'User'} (${reply.user?.role || ''})`;

        const message = document.createElement('p');
        message.textContent = reply.message;

        const date = document.createElement('small');
        date.textContent = new Date(reply.created_at).toLocaleString();

        item.append(author, message, date);
        historyBox.appendChild(item);
      });
    } catch (error) {
      historyBox.textContent = error.message;
    }
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();

    try {
      const result = await API.supportAPI.createTicket({
        subject: document.getElementById('ticketSubject').value.trim(),
        category: document.getElementById('ticketCategory').value,
        description: document.getElementById('ticketDescription').value.trim()
      });

      showMessage('ticketFormMessage', result.message || 'Ticket created.');
      form.reset();
      await loadTickets();
    } catch (error) {
      showMessage('ticketFormMessage', error.message);
    }
  });

  replyForm.addEventListener('submit', async event => {
    event.preventDefault();

    if (!selectedTicketId) return;

    const message = document.getElementById('supportMessage').value.trim();
    if (!message) return;

    try {
      const result = await API.supportAPI.addReply(selectedTicketId, message);

      showMessage('replyMessage', result.message || 'Reply sent.');
      replyForm.reset();

      const ticketResult = await API.supportAPI.getMyTickets();
      const ticket = ticketResult.tickets.find(
        item => item.id === selectedTicketId
      );

      if (ticket) await openTicket(ticket);
      await loadTickets();
    } catch (error) {
      showMessage('replyMessage', error.message);
    }
  });

  loadTickets();
});