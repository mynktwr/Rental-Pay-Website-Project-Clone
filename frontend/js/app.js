// ==========================================================================
// RENTAL PAY — GLOBAL UI, NAVIGATION & SESSION HEADER
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  // Sticky Navbar
  const navbar = document.querySelector('#navbar');
  if (navbar) {
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 24);
    });
  }

  // Mobile Menu Toggle
  const navToggle = document.querySelector('#navToggle');
  const navMenu = document.querySelector('#navMenu');
  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });
    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navMenu.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Update Auth CTA in Navbar if logged in
  const user = window.RentalPayAPI?.getUser();
  const authNavLink = document.querySelector('.kayas-btn');
  if (user && authNavLink) {
    authNavLink.href = '/pages/dashboard.html';
    authNavLink.innerHTML = `<i class="fa-solid fa-gauge-high"></i> ${user.full_name.split(' ')[0]} (${user.role})`;
  }

  // Donate & Footer Info Modal
  const rpModal = document.querySelector('#rpModal');
  const rpModalTitle = document.querySelector('#rpModalTitle');
  const rpModalBody = document.querySelector('#rpModalBody');
  const rpModalClose = document.querySelector('#rpModalClose');
  const rpModalOk = document.querySelector('#rpModalOk');
  const openDonateModal = document.querySelector('#openDonateModal');
  const donateForm = document.querySelector('#donateForm');
  const donateFeedback = document.querySelector('#donateFeedback');

  function showModal(title, body, showDonateForm = false) {
    if (!rpModal) return;
    if (rpModalTitle) rpModalTitle.textContent = title;
    if (rpModalBody) rpModalBody.textContent = body;
    if (donateForm) donateForm.style.display = showDonateForm ? 'block' : 'none';
    if (donateFeedback) donateFeedback.className = 'form-feedback';
    rpModal.classList.add('open');
  }
async function loadDonationInstitutions() {
  const select = document.querySelector('#donateInstitution');
  if (!select) return;

  select.innerHTML = '<option value="">Loading institutions...</option>';

  try {
    const response = await window.RentalPayAPI.institutionsAPI.approved();
    const institutions = response.institutions || [];

    select.innerHTML = '<option value="">Choose Institution</option>';

    if (!institutions.length) {
      select.innerHTML = '<option value="">No approved institutions available</option>';
      return;
    }

    institutions.forEach((institution) => {
      const option = document.createElement('option');
      option.value = institution.id;
      option.textContent =
        `${institution.institution_name} — ${institution.category}`;
      select.appendChild(option);
    });
  } catch (error) {
    select.innerHTML = '<option value="">Unable to load institutions</option>';
    console.error('Institution loading error:', error);
  }
}
  if (openDonateModal) {
    openDonateModal.addEventListener('click', (e) => {
      e.preventDefault();
      showModal(
        'Community Support — Child Housing Fund',
        'Support Rental Pay’s community initiative helping underprivileged children access safe shelter.',
        true
      );
      loadDonationInstitutions();
    });
  }

 if (donateForm) {
  donateForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const amount = document.querySelector('#donateAmount')?.value;
    const donor_name = document.querySelector('#donateName')?.value.trim();
    const community_name = document.querySelector('#donateCommunity')?.value;
    const institution_id = document.querySelector('#donateInstitution')?.value;

    if (!community_name) {
      donateFeedback.textContent = 'Please select a community.';
      donateFeedback.className = 'form-feedback error';
      return;
    }
    if (!institution_id) {
  donateFeedback.textContent = 'Please select an approved institution.';
  donateFeedback.className = 'form-feedback error';
  return;
}

    try {
      const res = await window.RentalPayAPI.donationsAPI.create({
        amount,
        donor_name,
        institution_id: Number(institution_id)
      });

      const donation = res.donation;

      if (donateFeedback) {
        donateFeedback.className = 'form-feedback success';
        donateFeedback.textContent =
          `Thank you! Your donation to ${donation.institution_name} was recorded successfully.`;
      }

      // Create Receipt Button
      const receiptButton = document.createElement('button');
      receiptButton.type = 'button';
      receiptButton.className = 'btn-rp btn-primary-rp';
      receiptButton.style.width = '100%';
      receiptButton.style.marginTop = '12px';
      receiptButton.textContent = 'Print / Download Donation Receipt';

      donateFeedback?.appendChild(receiptButton);

      receiptButton.addEventListener('click', () => {
        const escapeHTML = (value) =>
          String(value ?? '').replace(/[&<>"']/g, (char) => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            '"': '&quot;',
            "'": '&#39;'
          })[char]);

        const receiptWindow = window.open('', '_blank');

        if (!receiptWindow) {
          alert('Please allow pop-ups to print your receipt.');
          return;
        }

        const receiptDate = new Date(donation.created_at || Date.now())
          .toLocaleString('en-IN');

        receiptWindow.document.write(`
          <!DOCTYPE html>
          <html>
          <head>
            <title>Rental Pay - Donation Receipt</title>
            <meta charset="UTF-8">
            <style>
              body {
                font-family: Arial, sans-serif;
                background: #f4f6f9;
                padding: 30px;
              }
              .receipt {
                max-width: 650px;
                margin: auto;
                background: white;
                padding: 35px;
                border: 1px solid #ddd;
                border-radius: 12px;
              }
              h1 {
                text-align: center;
                color: #1769aa;
              }
              .subtitle {
                text-align: center;
                color: #666;
              }
              .row {
                display: flex;
                justify-content: space-between;
                gap: 15px;
                padding: 12px 0;
                border-bottom: 1px solid #eee;
              }
              .amount {
                font-size: 25px;
                font-weight: bold;
                color: #16834a;
                text-align: center;
                margin: 25px 0;
              }
              .status {
                text-align: center;
                color: #16834a;
                font-weight: bold;
              }
              .note {
                margin-top: 25px;
                padding: 12px;
                background: #fff8e5;
                font-size: 12px;
                color: #665522;
                line-height: 1.5;
              }
              button {
                display: block;
                margin: 25px auto 0;
                padding: 12px 25px;
                background: #1769aa;
                color: white;
                border: 0;
                border-radius: 6px;
                cursor: pointer;
              }
              @media print {
                body { background: white; padding: 0; }
                .receipt { border: none; }
                button { display: none; }
              }
            </style>
          </head>
          <body>
            <div class="receipt">
              <h1>RENTAL PAY</h1>
              <p class="subtitle">Community Donation Receipt</p>
              <hr>

              <div class="row">
                <strong>Receipt Reference</strong>
                <span>${escapeHTML(donation.payment_reference)}</span>
              </div>
              <div class="row">
                <strong>Donor Name</strong>
                <span>${escapeHTML(donation.donor_name || 'Anonymous')}</span>
              </div>
              <div class="row">
                <strong>Community</strong>
                <span>${escapeHTML(donation.community_name)}</span>
              </div>
              <div class="row">
                <strong>Date & Time</strong>
                <span>${escapeHTML(receiptDate)}</span>
              </div>

              <div class="amount">
                Donation: ₹${Number(donation.amount).toLocaleString('en-IN')}
              </div>

              <p class="status">Status: ${escapeHTML(donation.status)}</p>

              <div class="note">
                This receipt confirms a donation record created on the
                Rental Pay demonstration platform. This is an academic
                project demonstration only. No real money has been
                transferred or collected through this receipt.
              </div>

              <button onclick="window.print()">Print / Save as PDF</button>
            </div>
          </body>
          </html>
        `);

        receiptWindow.document.close();
      });

      donateForm.reset();

    } catch (err) {
      if (donateFeedback) {
        donateFeedback.className = 'form-feedback error';
        donateFeedback.textContent = err.message;
      }
    }
  });
}

  document.querySelectorAll('[data-info]').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const topic = link.dataset.info;
      showModal(
        topic,
        `Rental Pay ${topic}: All property listings, enquiries, and bookings are managed transparently through our verified platform.`,
        false
      );
    });
  });

  [rpModalClose, rpModalOk].forEach((btn) => {
    if (btn && rpModal) {
      btn.addEventListener('click', () => rpModal.classList.remove('open'));
    }
  });
});
