// ==========================================================================
// RENTAL PAY — PROPERTY DETAILS, ENQUIRY, BOOKING & OWNER MESSAGING
// ==========================================================================

document.addEventListener('DOMContentLoaded', async () => {
  const {
    propertiesAPI,
    enquiriesAPI,
    bookingsAPI,
    messagesAPI,
    getToken,
    getUser
  } = window.RentalPayAPI;

  const params = new URLSearchParams(window.location.search);
  const propertyId = params.get('id');

  const propTitle = document.querySelector('#propTitle');
  const propLocation = document.querySelector('#propLocation');
  const propPrice = document.querySelector('#propPrice');
  const propDescription = document.querySelector('#propDescription');
  const specPlace = document.querySelector('#specPlace');
  const specPrice = document.querySelector('#specPrice');
  const specRooms = document.querySelector('#specRooms');
  const specFloor = document.querySelector('#specFloor');
  const specOwner = document.querySelector('#specOwner');
  const specDate = document.querySelector('#specDate');
  const galleryRow = document.querySelector('#galleryRow');

  let property = null;

  if (propertyId) {
    try {
      const response = await propertiesAPI.getById(propertyId);
      property = response.property;

      if (propTitle) propTitle.textContent = property.title;
      if (propLocation) {
        propLocation.textContent = `${property.address}, ${property.city}`;
      }
      if (propPrice) {
        propPrice.innerHTML = `₹${Number(property.monthly_rent).toLocaleString('en-IN')} <span>/ month</span>`;
      }
      if (propDescription) propDescription.textContent = property.description || '';
      if (specPlace) specPlace.textContent = `${property.address}, ${property.city}`;
      if (specPrice) {
        specPrice.textContent = `₹${Number(property.monthly_rent).toLocaleString('en-IN')} / month`;
      }
      if (specRooms) specRooms.textContent = `${property.bhk} (${property.property_type})`;
      if (specFloor) specFloor.textContent = property.floor || 'Ground';
      if (specOwner) specOwner.textContent = property.owner?.full_name || 'Owner';

      if (specDate && property.available_from) {
        specDate.textContent = new Date(property.available_from).toLocaleDateString();
      }

      if (galleryRow && property.images?.length) {
        galleryRow.innerHTML = property.images
          .map((img) => `<img src="${img.image_url}" alt="${property.title}" />`)
          .join('');
      }

    } catch (err) {
      if (propTitle) propTitle.textContent = 'Property Not Found';
      if (propDescription) propDescription.textContent = err.message;
    }
  }

  // ========================================================================
  // TENANT — MESSAGE PROPERTY OWNER
  // ========================================================================

  if (property && property.owner?.id) {
    const detailsRight = document.querySelector('.details-right');

    if (detailsRight) {
      const messageSection = document.createElement('section');

      messageSection.className = 'booking-form';
      messageSection.style.marginBottom = '25px';

      messageSection.innerHTML = `
        <h2><i class="fa-solid fa-comments"></i> Message Property Owner</h2>
        <p class="booking-subtitle">
          Have questions about this property? Send a direct message to the owner.
        </p>

        <div class="elem-group">
          <label for="ownerMessage">Your Message</label>
          <textarea
            id="ownerMessage"
            rows="4"
            maxlength="2000"
            placeholder="Write your message to the property owner..."
            required
          ></textarea>
        </div>

        <div class="form-feedback" id="ownerMessageFeedback"></div>

        <button type="button" id="sendOwnerMessage"
          class="btn-rp btn-primary-rp" style="width:100%;">
          <i class="fa-solid fa-paper-plane"></i> Send Message
        </button>
      `;

      detailsRight.insertBefore(messageSection, detailsRight.firstChild);

      const sendButton = document.querySelector('#sendOwnerMessage');
      const messageInput = document.querySelector('#ownerMessage');
      const messageFeedback = document.querySelector('#ownerMessageFeedback');

      sendButton.addEventListener('click', async () => {
        const token = getToken();
        const currentUser = getUser();
        const message = messageInput.value.trim();

        if (!token || !currentUser) {
          messageFeedback.className = 'form-feedback error';
          messageFeedback.textContent = 'Please log in as a Tenant to message the owner.';
          return;
        }

        if (currentUser.role !== 'TENANT') {
          messageFeedback.className = 'form-feedback error';
          messageFeedback.textContent = 'Only logged-in Tenants can start a conversation with the owner.';
          return;
        }

        if (!message) {
          messageFeedback.className = 'form-feedback error';
          messageFeedback.textContent = 'Please enter a message.';
          return;
        }

        if (!messagesAPI) {
          messageFeedback.className = 'form-feedback error';
          messageFeedback.textContent = 'Messaging service is not available. Please refresh the page.';
          return;
        }

        sendButton.disabled = true;
        sendButton.textContent = 'Sending...';

        try {
          await messagesAPI.sendMessage(
            Number(propertyId),
            Number(property.owner.id),
            message
          );

          messageFeedback.className = 'form-feedback success';
          messageFeedback.textContent = 'Message sent successfully! Opening your messages...';

          messageInput.value = '';

          setTimeout(() => {
            window.location.href = '/pages/messages.html';
          }, 1000);

        } catch (err) {
          messageFeedback.className = 'form-feedback error';
          messageFeedback.textContent = err.message || 'Unable to send message.';
          sendButton.disabled = false;
          sendButton.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Send Message';
        }
      });
    }
  }

  // ========================================================================
  // REVIEW ADD
  // ========================================================================

  const custName = document.querySelector('.custName');
  const revDate = document.querySelector('.revdate');
  const rev = document.querySelector('.rev');
  const revAddBtn = document.querySelector('.revAdd');
  const revList = document.querySelector('.revList');

  if (revAddBtn && revList) {
    revAddBtn.addEventListener('click', () => {
      const text = rev?.value.trim();
      const author = custName?.value.trim() || 'Anonymous';
      const date = revDate?.value || new Date().toISOString().slice(0, 10);

      if (!text) return;

      const newRev = document.createElement('li');
      newRev.textContent = `${date} ${text} ~ ${author}`;
      revList.append(newRev);

      if (rev) rev.value = '';
      if (custName) custName.value = '';
    });
  }

  // ========================================================================
  // CONTACT / ENQUIRY & VISIT BOOKING FORM
  // ========================================================================

  const bookingForm = document.querySelector('#bookingForm');
  const bookingFeedback = document.querySelector('#bookingFeedback');

  if (bookingForm && bookingFeedback) {
    bookingForm.addEventListener('submit', async (e) => {
      e.preventDefault();

      if (!propertyId) {
        bookingFeedback.className = 'form-feedback error';
        bookingFeedback.textContent = 'Missing property ID.';
        return;
      }

      const visitor_name = document.querySelector('#name')?.value.trim();
      const visitor_email = document.querySelector('#email')?.value.trim();
      const visitor_phone = document.querySelector('#phone')?.value.trim();
      const adults = Number(document.querySelector('#adult')?.value || 1);
      const children = Number(document.querySelector('#child')?.value || 0);
      const profession = document.querySelector('#room-selection')?.value || '';
      const is_family = Boolean(document.querySelector('#flexCheckChecked')?.checked);
      const booking_date = document.querySelector('#visitDate')?.value;
      const message = document.querySelector('#message')?.value.trim();

      try {
        await enquiriesAPI.create({
          property_id: Number(propertyId),
          visitor_name,
          visitor_email,
          visitor_phone,
          message,
        });

        if (getToken() && booking_date) {
          await bookingsAPI.create({
            property_id: Number(propertyId),
            booking_date,
            adults,
            children,
            profession,
            is_family,
          });
        }

        bookingFeedback.className = 'form-feedback success';
        bookingFeedback.textContent = getToken() && booking_date
          ? 'Your enquiry and visit booking request have been submitted!'
          : 'Your enquiry has been sent to the property owner!';

        bookingForm.reset();

      } catch (err) {
        bookingFeedback.className = 'form-feedback error';
        bookingFeedback.textContent = err.message;
      }
    });
  }
});