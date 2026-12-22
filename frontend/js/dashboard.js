// ==========================================================================
// RENTAL PAY — ROLE-BASED DASHBOARD (ADMIN / OWNER / TENANT)
// ==========================================================================

document.addEventListener('DOMContentLoaded', async () => {
  const {
    getToken,
    getUser,
    clearSession,
    propertiesAPI,
    enquiriesAPI,
    bookingsAPI,
    agreementsAPI,
    usersAPI,
    favoritesAPI,
    adminAPI,
  } = window.RentalPayAPI;

  if (!getToken() || !getUser()) {
    window.location.href = '/pages/login.html';
    return;
  }

  const user = getUser();
  const welcomeTitle = document.querySelector('#dashWelcome');
  const roleBadge = document.querySelector('#dashRole');
  const statsGrid = document.querySelector('#dashStats');
  const contentArea = document.querySelector('#dashContent');
  const logoutBtn = document.querySelector('#logoutBtn');

  if (welcomeTitle) welcomeTitle.textContent = `Welcome, ${user.full_name}`;
  if (roleBadge) roleBadge.textContent = user.role;

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      clearSession();
      window.location.href = '/index.html';
    });
  }

  try {
    if (user.role === 'ADMIN') {
      const [{ stats }, { users }, { properties }] = await Promise.all([
        adminAPI.stats(),
        adminAPI.users(),
        adminAPI.properties(),
      ]);

      statsGrid.innerHTML = `
        <div class="stat-card"><span>Total Users</span><strong>${stats.totalUsers}</strong></div>
        <div class="stat-card"><span>Total Properties</span><strong>${stats.totalProperties}</strong></div>
        <div class="stat-card"><span>Available</span><strong>${stats.availableProperties}</strong></div>
        <div class="stat-card"><span>Pending</span><strong>${stats.pendingProperties}</strong></div>
        <div class="stat-card"><span>Enquiries</span><strong>${stats.totalEnquiries}</strong></div>
        <div class="stat-card"><span>Bookings</span><strong>${stats.totalBookings}</strong></div>
      `;

      contentArea.innerHTML = `
        <div class="dash-panel">
          <h3>Manage Users</h3>
          <div class="table-wrap">
            <table class="dash-table">
              <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
              <tbody>
                ${users.map((u) => `
                  <tr>
                    <td>${u.full_name}</td>
                    <td>${u.email}</td>
                    <td><span class="pill">${u.role}</span></td>
                    <td>${new Date(u.created_at).toLocaleDateString()}</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
        <div class="dash-panel">
          <h3>Manage Properties</h3>
          <div class="table-wrap">
            <table class="dash-table">
              <thead><tr><th>Title</th><th>Owner</th><th>Rent</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${properties.map((p) => `
                  <tr>
                    <td><a href="/pages/property-details.html?id=${p.id}">${p.title}</a></td>
                    <td>${p.owner?.full_name || 'N/A'}</td>
                    <td>$${Number(p.monthly_rent)}/mo</td>
                    <td><span class="pill">${p.status}</span></td>
                    <td>
                      <button class="btn-sm" data-del-prop="${p.id}">Delete</button>
                    </td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (user.role === 'OWNER') {
     const [{ properties }, { enquiries }, { bookings }, { agreements }, { tenants }] = await Promise.all([
  propertiesAPI.list({ ownerOnly: 'true' }),
  enquiriesAPI.ownerList(),
  bookingsAPI.ownerList(),
  agreementsAPI.ownerList(),
  usersAPI.tenants(),
]);

      statsGrid.innerHTML = `
        <div class="stat-card"><span>My Properties</span><strong>${properties.length}</strong></div>
        <div class="stat-card"><span>Received Enquiries</span><strong>${enquiries.length}</strong></div>
        <div class="stat-card"><span>Visit Requests</span><strong>${bookings.length}</strong></div>
      `;

      contentArea.innerHTML = `
        <div class="dash-panel">
          <div class="panel-head">
            <h3>My Properties</h3>
            <a href="/pages/add-property.html" class="btn-rp btn-primary-rp">+ Add Property</a>
          </div>
          <div class="table-wrap">
            <table class="dash-table">
              <thead><tr><th>Title</th><th>Location</th><th>Rent</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${properties.length ? properties.map((p) => `
                  <tr>
                    <td><a href="/pages/property-details.html?id=${p.id}">${p.title}</a></td>
                    <td>${p.address}</td>
                    <td>$${Number(p.monthly_rent)}/mo</td>
                    <td><span class="pill">${p.status}</span></td>
                    <td><button class="btn-sm" data-del-prop="${p.id}">Delete</button></td>
                  </tr>`).join('') : '<tr><td colspan="5">No properties listed yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
        <div class="dash-panel">
          <h3>Tenant Enquiries</h3>
          <div class="table-wrap">
            <table class="dash-table">
              <thead><tr><th>Property</th><th>Visitor</th><th>Message</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${enquiries.length ? enquiries.map((e) => `
                  <tr>
                    <td>${e.property?.title || 'Property'}</td>
                    <td>${e.visitor_name || e.tenant?.full_name || 'Guest'} (${e.visitor_email || ''})</td>
                    <td>${e.message}</td>
                    <td><span class="pill">${e.status}</span></td>
                    <td>
  <button class="btn-sm"
    data-enquiry-id="${e.id}"
    data-enquiry-status="RESPONDED">Responded</button>

  <button class="btn-sm"
    data-enquiry-id="${e.id}"
    data-enquiry-status="CLOSED">Close</button>
</td>
                  </tr>`).join('') : '<tr><td colspan="5">No enquiries received yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
        <div class="dash-panel">
          <h3>Visit / Booking Requests</h3>
          <div class="table-wrap">
            <table class="dash-table">
              <thead><tr><th>Property</th><th>Tenant</th><th>Date</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                ${bookings.length ? bookings.map((b) => `
                  <tr>
                    <td>${b.property?.title || 'Property'}</td>
                    <td>${b.tenant?.full_name || 'Tenant'}</td>
                    <td>${new Date(b.booking_date).toLocaleDateString()}</td>
                    <td><span class="pill">${b.status}</span></td>
                    <td>
                      <button class="btn-sm" data-book-id="${b.id}" data-book-status="APPROVED">Approve</button>
                      <button class="btn-sm" data-book-id="${b.id}" data-book-status="REJECTED">Reject</button>
                    </td>
                  </tr>`).join('') : '<tr><td colspan="5">No booking requests yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
        <div class="dash-panel">
  <h3>Create Rental Agreement</h3>

  <form id="agreementForm" class="form-grid">

    <div class="form-group">
      <label>Select Property</label>
      <select name="property_id" required>
        <option value="">Choose Property</option>
        ${properties.map(p => `
          <option value="${p.id}">
            ${p.title} - ₹${Number(p.monthly_rent)}
          </option>
        `).join('')}
      </select>
    </div>

    <div class="form-group">
      <label>Select Tenant</label>
      <select name="tenant_id" required>
        <option value="">Choose Tenant</option>
        ${tenants.map(t => `
          <option value="${t.id}">
            ${t.full_name} (${t.email})
          </option>
        `).join('')}
      </select>
    </div>

    <div class="form-group">
      <label>Security Deposit (₹)</label>
      <input type="number" name="security_deposit"
        min="0" value="0" required>
    </div>

    <div class="form-group">
      <label>Agreement Start Date</label>
      <input type="date" name="start_date" required>
    </div>

    <div class="form-group">
      <label>Agreement End Date</label>
      <input type="date" name="end_date" required>
    </div>

    <div class="form-group">
      <label>Agreement Terms</label>
      <textarea name="terms" rows="5" required
        placeholder="Enter rent conditions, notice period, maintenance rules and other terms..."></textarea>
    </div>

    <button type="submit" class="btn-rp btn-primary-rp">
      Create Agreement
    </button>
  </form>
</div>

<div class="dash-panel">
  <h3>My Rental Agreements</h3>
  <div class="table-wrap">
    <table class="dash-table">
      <thead>
        <tr>
          <th>Property</th>
          <th>Tenant</th>
          <th>Monthly Rent</th>
          <th>Deposit</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${agreements.length ? agreements.map(a => `
          <tr>
            <td>${a.property?.title || 'Property'}</td>
            <td>${a.tenant?.full_name || 'Tenant'}</td>
            <td>₹${Number(a.monthly_rent)}</td>
            <td>₹${Number(a.security_deposit)}</td>
            <td><span class="pill">${a.status}</span></td>
          </tr>
        `).join('') : `
          <tr><td colspan="5">No agreements created yet.</td></tr>
        `}
      </tbody>
    </table>
  </div>
</div>
      `;
    } else {
     const [{ favorites }, { enquiries }, { bookings }, { agreements }] = await Promise.all([
  favoritesAPI.list(),
  enquiriesAPI.mine(),
  bookingsAPI.mine(),
  agreementsAPI.mine(),
]);
      statsGrid.innerHTML = `
        <div class="stat-card"><span>Saved Favorites</span><strong>${favorites.length}</strong></div>
        <div class="stat-card"><span>My Enquiries</span><strong>${enquiries.length}</strong></div>
        <div class="stat-card"><span>Visit Requests</span><strong>${bookings.length}</strong></div>
      `;

      contentArea.innerHTML = `
        <div class="dash-panel">
          <h3>Saved Favorites</h3>
          <div class="table-wrap">
            <table class="dash-table">
              <thead><tr><th>Property</th><th>Location</th><th>Rent</th></tr></thead>
              <tbody>
                ${favorites.length ? favorites.map((f) => `
                  <tr>
                    <td><a href="/pages/property-details.html?id=${f.property.id}">${f.property.title}</a></td>
                    <td>${f.property.address}</td>
                    <td>$${Number(f.property.monthly_rent)}/mo</td>
                  </tr>`).join('') : '<tr><td colspan="3">No saved properties yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
        <div class="dash-panel">
          <h3>My Enquiries</h3>
          <div class="table-wrap">
            <table class="dash-table">
              <thead><tr><th>Property</th><th>Message</th><th>Status</th></tr></thead>
              <tbody>
                ${enquiries.length ? enquiries.map((e) => `
                  <tr>
                    <td>${e.property?.title || 'Property'}</td>
                    <td>${e.message}</td>
                    <td><span class="pill">${e.status}</span></td>
                  </tr>`).join('') : '<tr><td colspan="3">No enquiries sent yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
        <div class="dash-panel">
          <h3>My Visit Requests</h3>
          <div class="table-wrap">
            <table class="dash-table">
              <thead>
  <tr>
    <th>Property</th>
    <th>Date</th>
    <th>Status</th>
    <th>Action</th>
  </tr>
</thead>
              <tbody>
                ${bookings.length ? bookings.map((b) => `
                  <tr>
                    <td>${b.property?.title || 'Property'}</td>
                    <td>${new Date(b.booking_date).toLocaleDateString()}</td>
                    <td><span class="pill">${b.status}</span></td>
                    <td>
  ${
    ['PENDING', 'APPROVED'].includes(b.status)
      ? `<button class="btn-sm"
          data-book-id="${b.id}"
          data-book-status="CANCELLED">
          Cancel Request
        </button>`
      : '—'
  }
</td>
                  </tr>`).join('') : '<tr><td colspan="4">No visit requests yet.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
        <div class="dash-panel">
  <h3>My Rental Agreements</h3>

  <div class="table-wrap">
    <table class="dash-table">
      <thead>
        <tr>
          <th>Property</th>
          <th>Monthly Rent</th>
          <th>Deposit</th>
          <th>Start Date</th>
          <th>End Date</th>
          <th>Status</th>
          <th>Action</th>
        </tr>
      </thead>

      <tbody>
        ${agreements.length ? agreements.map(a => `
          <tr>
            <td>${a.property?.title || 'Property'}</td>
            <td>₹${Number(a.monthly_rent)}</td>
            <td>₹${Number(a.security_deposit)}</td>
            <td>${new Date(a.start_date).toLocaleDateString()}</td>
            <td>${new Date(a.end_date).toLocaleDateString()}</td>
            <td><span class="pill">${a.status}</span></td>
            <td>
              ${
                a.status === 'PENDING'
                  ? `<button class="btn-sm"
                      data-agreement-id="${a.id}"
                      data-agreement-status="ACTIVE">
                      Accept
                    </button>`
                  : '—'
              }
            </td>
          </tr>
        `).join('') : `
          <tr>
            <td colspan="7">No rental agreements received.</td>
          </tr>
        `}
      </tbody>
    </table>
  </div>
</div>

      `;
    }
const agreementForm = document.querySelector('#agreementForm');

if (agreementForm) {
  agreementForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const formData = new FormData(agreementForm);

    const payload = {
      property_id: Number(formData.get('property_id')),
      tenant_id: Number(formData.get('tenant_id')),
      security_deposit: Number(formData.get('security_deposit')),
      start_date: formData.get('start_date'),
      end_date: formData.get('end_date'),
      terms: formData.get('terms').trim(),
    };

    if (
      new Date(payload.end_date) <=
      new Date(payload.start_date)
    ) {
      alert('End date must be after start date.');
      return;
    }

    try {
      await agreementsAPI.create(payload);
      alert('Rental Agreement created successfully!');
      window.location.reload();
    } catch (error) {
      alert(error.message || 'Unable to create agreement.');
    }
  });
}

    // Bind delete property & booking status actions
    contentArea.addEventListener('click', async (e) => {
      const delId = e.target.dataset?.delProp;
      if (delId) {
        await propertiesAPI.remove(delId);
        window.location.reload();
      }
     const bookingButton = e.target.closest('[data-book-id]');

if (bookingButton) {
  const bookId = bookingButton.dataset.bookId;
  const bookStatus = bookingButton.dataset.bookStatus;

  try {
    await bookingsAPI.updateStatus(bookId, bookStatus);
    window.location.reload();
  } catch (error) {
    alert(error.message || 'Unable to update booking status.');
  }
}
const agreementButton = e.target.closest('[data-agreement-id]');

if (agreementButton) {
  try {
    await agreementsAPI.updateStatus(
      agreementButton.dataset.agreementId,
      agreementButton.dataset.agreementStatus
    );

    alert('Agreement accepted successfully!');
    window.location.reload();
  } catch (error) {
    alert(error.message || 'Unable to update agreement.');
  }
}
      const enquiryButton = e.target.closest('[data-enquiry-id]');

      if (enquiryButton) {
        const enquiryId = enquiryButton.dataset.enquiryId;
        const status = enquiryButton.dataset.enquiryStatus;

        try {
          await enquiriesAPI.updateStatus(enquiryId, status);
          window.location.reload();
        } catch (error) {
          alert(error.message || 'Unable to update enquiry status.');
        }
      }
    });
  } catch (err) {
    contentArea.innerHTML = `<div class="dash-panel"><p class="form-feedback error" style="display:block;">${err.message}</p></div>`;
  }
});
