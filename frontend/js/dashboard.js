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
  paymentsAPI,
  donationsAPI,
  institutionsAPI,
  verificationsAPI,
  supportAPI,
  messagesAPI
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
   const [
  { stats },
  { users },
  { properties },
  paymentResponse,
  institutionResponse,
  donationReportResponse,
  studentDonationResponse,
  verificationPendingResponse,
  verificationAllResponse,
  supportResponse
] = await Promise.all([
  adminAPI.stats(),
  adminAPI.users(),
  adminAPI.properties(),
  paymentsAPI.all(),
  institutionsAPI.all(),
  donationsAPI.adminReport(),
  donationsAPI.studentDonationList(),
  verificationsAPI.getPending(),
  verificationsAPI.getAll(),
  supportAPI.getAllTickets(),
]);
const donationReport = donationReportResponse.report || {};
const studentDonations = studentDonationResponse.donations || [];
const supportTickets = supportResponse.tickets || [];
window.adminSupportTickets = supportTickets;
const allPayments = paymentResponse.payments || paymentResponse || [];

const allInstitutions =
  institutionResponse.institutions || [];
  const categoryWiseDonations = donationReport.category_wise || [];
const institutionWiseDonations = donationReport.institution_wise || [];
      statsGrid.innerHTML = `
        <div class="stat-card"><span>Total Users</span><strong>${stats.totalUsers}</strong></div>
        <div class="stat-card"><span>Total Properties</span><strong>${stats.totalProperties}</strong></div>
        <div class="stat-card"><span>Available</span><strong>${stats.availableProperties}</strong></div>
        <div class="stat-card"><span>Pending</span><strong>${stats.pendingProperties}</strong></div>
        <div class="stat-card"><span>Total Enquiries</span><strong>${stats.totalEnquiries}</strong></div>
        <div class="stat-card"><span>Total Bookings</span><strong>${stats.totalBookings}</strong></div>
        <div class="stat-card">
  <span>Total Transactions</span>
  <strong>${allPayments.length}</strong>
</div>

<div class="stat-card">
  <span>Successful Payments</span>
  <strong>${allPayments.filter(p => p.status === 'SUCCESS').length}</strong>
</div>

<div class="stat-card">
  <span>Failed Payments</span>
  <strong>${allPayments.filter(p => p.status === 'FAILED').length}</strong>
</div>
<div class="stat-card">
  <span>Total Donations</span>
  <strong>${donationReport.total_donations || 0}</strong>
</div>

<div class="stat-card">
  <span>Donation Amount (Demo)</span>
  <strong>₹${Number(donationReport.total_amount || 0).toFixed(2)}</strong>
</div>

<div class="stat-card">
  <span>Registered Student Donors</span>
  <strong>${donationReport.total_registered_student_donors || 0}</strong>
</div>

<div class="stat-card">
  <span>Guest Donations</span>
  <strong>${donationReport.total_guest_donations || 0}</strong>
</div>
      `;
      const pendingVerifications =
  verificationPendingResponse.verifications ||
  verificationPendingResponse.users ||
  verificationPendingResponse.data ||
  [];

const allVerifications =
  verificationAllResponse.verifications ||
  verificationAllResponse.users ||
  verificationAllResponse.data ||
  [];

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
  <h3>Property Map Location</h3>
  <p>Update map coordinates of existing rental properties.</p>
  <a href="/pages/update-property-location.html"
     class="btn-rp btn-primary-rp">
    <i class="fa-solid fa-map-location-dot"></i>
    Update Property Location
  </a>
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

        <!-- ADMIN TRANSACTION MANAGEMENT -->
        <div class="dash-panel">
          <h3>Manage Transactions</h3>

          <div class="table-wrap">
            <table class="dash-table">
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Tenant</th>
                  <th>Payment Type</th>
                  <th>Amount</th>
                  <th>Payment Method</th>
                  <th>Status</th>
                  <th>Date</th>
                </tr>
              </thead>

              <tbody>
                ${
                  allPayments.length
                    ? allPayments.map(p => `
                      <tr>
                        <td>${p.payment_reference || p.id}</td>
                        <td>${p.user?.full_name || 'Tenant'}</td>
                        <td>${p.payment_type.replaceAll('_', ' ')}</td>
                        <td>₹${Number(p.amount).toFixed(2)}</td>
                        <td>${p.payment_method || 'DEMO'}</td>
                        <td><span class="pill">${p.status}</span></td>
                        <td>${new Date(p.created_at).toLocaleDateString()}</td>
                      </tr>
                    `).join('')
                    : `
                      <tr>
                        <td colspan="7">No transactions available.</td>
                      </tr>
                    `
                }
              </tbody>
            </table>
          </div>
          </div>
          <!-- INSTITUTION MANAGEMENT -->
        <div class="dash-panel">
         <div class="panel-head">
  <h3>Manage Donation Institutions</h3>

  <a
    href="/pages/institution-register.html"
    class="btn-rp btn-primary-rp">
    + Add Institution
  </a>
</div>

          <p>
            Review institution applications and manage their approval status.
          </p>

          <div class="table-wrap">
            <table class="dash-table">
              <thead>
                <tr>
                  <th>Institution</th>
                  <th>Category</th>
                  <th>Contact Person</th>
                  <th>Email</th>
                  <th>Status</th>
                  <th>Submitted On</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                ${
                  allInstitutions.length
                    ? allInstitutions.map((institution) => `
                      <tr>
                        <td>${institution.institution_name}</td>
                        <td>${institution.category}</td>
                        <td>${institution.contact_person}</td>
                        <td>${institution.email}</td>
                        <td>
                          <span class="pill">${institution.status}</span>
                        </td>
                        <td>
                          ${new Date(institution.created_at).toLocaleDateString()}
                        </td>
                        <td>
                        <button
  class="btn-sm"
  data-download-institution="${institution.id}">
  Download Document
</button>
<button 
  class="btn-sm"
  data-delete-institution="${institution.id}">
  Delete Institution
</button>
                          ${
                            institution.status === 'PENDING'
                              ? `
                                <button
                                  class="btn-sm"
                                  data-approve-institution="${institution.id}">
                                  Approve
                                </button>

                                <button
                                  class="btn-sm"
                                  data-reject-institution="${institution.id}">
                                  Reject
                                </button>
                              `
                              : 'No Action'
                          }
                        </td>
                      </tr>
                    `).join('')
                    : `
                      <tr>
                        <td colspan="7">No institution applications found.</td>
                      </tr>
                    `
                }
              </tbody>
            </table>
          </div>

          <p class="form-feedback">
            Approval here is a project-demo review status, not proof of legal verification.
          </p>
      
        </div>
        <!-- ADMIN DONATION REPORT -->
<div class="dash-panel">
  <h3>Donation Reports</h3>

  <p>
    Category-wise and institution-wise donation records.
    All amounts shown here are academic demo records.
  </p>

  <h4>Category-wise Donation Report</h4>

  <div class="table-wrap">
    <table class="dash-table">
      <thead>
        <tr>
          <th>Community Category</th>
          <th>Total Donations</th>
          <th>Total Amount</th>
        </tr>
      </thead>

      <tbody>
        ${
          categoryWiseDonations.length
            ? categoryWiseDonations.map(item => `
              <tr>
                <td>${item.category}</td>
                <td>${item.total_donations}</td>
                <td>₹${Number(item.total_amount).toFixed(2)}</td>
              </tr>
            `).join('')
            : `
              <tr>
                <td colspan="3">No donation records available.</td>
              </tr>
            `
        }
      </tbody>
    </table>
  </div>

  <h4>Institution-wise Donation Report</h4>

  <div class="table-wrap">
    <table class="dash-table">
      <thead>
        <tr>
          <th>Institution Name</th>
          <th>Category</th>
          <th>Total Donations</th>
          <th>Total Amount</th>
        </tr>
      </thead>

      <tbody>
        ${
          institutionWiseDonations.length
            ? institutionWiseDonations.map(item => `
              <tr>
                <td>${item.institution_name}</td>
                <td>${item.category}</td>
                <td>${item.total_donations}</td>
                <td>₹${Number(item.total_amount).toFixed(2)}</td>
              </tr>
            `).join('')
            : `
              <tr>
                <td colspan="4">No institution donation records available.</td>
              </tr>
            `
        }
      </tbody>
    </table>
  </div>
</div>

<!-- STUDENT-WISE DONATION LIST -->
<div class="dash-panel">
  <h3>Student-wise Donation History</h3>

  <p>
    Complete donation history of registered students and guest donors.
  </p>

  <div class="table-wrap">
    <table class="dash-table">
      <thead>
        <tr>
          <th>Student / Donor Name</th>
          <th>Email</th>
          <th>Institution</th>
          <th>Category</th>
          <th>Amount</th>
          <th>Reference ID</th>
          <th>Donor Type</th>
          <th>Status</th>
          <th>Date</th>
        </tr>
      </thead>

      <tbody>
        ${
          studentDonations.length
            ? studentDonations.map(donation => `
              <tr>
                <td>${donation.student_name}</td>
                <td>${donation.student_email}</td>
                <td>${donation.institution_name}</td>
                <td>${donation.category}</td>
                <td>₹${Number(donation.amount).toFixed(2)}</td>
                <td>${donation.payment_reference}</td>
                <td>${donation.donor_type}</td>
                <td>
                  <span class="pill">${donation.status}</span>
                </td>
                <td>
                  ${new Date(donation.created_at).toLocaleDateString()}
                </td>
              </tr>
            `).join('')
            : `
              <tr>
                <td colspan="9">No student donation records available.</td>
              </tr>
            `
        }
      </tbody>
    </table>
  </div>

  <p class="form-feedback">
    Academic demo only. No actual money was collected, transferred or
    disbursed to any institution.
  </p>
</div>
<!-- ADMIN USER VERIFICATION MANAGEMENT -->
<div class="dash-panel">

  <h3>Owner & Tenant Verification</h3>

  <p>
    Review submitted verification documents and approve or reject user applications.
  </p>

  <h4>Pending Verification Requests (${pendingVerifications.length})</h4>

  <div class="table-wrap">
    <table class="dash-table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Email</th>
          <th>Role</th>
          <th>Status</th>
          <th>Document</th>
          <th>Action</th>
        </tr>
      </thead>

      <tbody>
        ${
          pendingVerifications.length
            ? pendingVerifications.map(v => `
  <tr>
    <td>${v.full_name || 'N/A'}</td>
    <td>${v.email || 'N/A'}</td>
    <td><span class="pill">${v.role || 'N/A'}</span></td>
    <td><span class="pill">${v.verification_status || 'PENDING'}</span></td>
    <td>
      <button
        type="button"
        class="btn btn-primary"
        data-verification-download="${v.id}">
        View Document
      </button>
    </td>
    <td>
      <button
        type="button"
        class="btn btn-primary"
        data-verification-approve="${v.id}">
        Approve
      </button>

      <button
        type="button"
        class="btn btn-danger"
        data-verification-reject="${v.id}">
        Reject
      </button>
    </td>
  </tr>
`).join('')
            : '<tr><td colspan="6">No pending verification requests.</td></tr>'
        }
      </tbody>
    </table>
  </div> 
  </div>
  <!-- ADMIN CUSTOMER SUPPORT MANAGEMENT -->
<div class="dash-panel">
  <h3>Customer Support Management</h3>

  <p>
    View user complaints, manage ticket status and respond to support requests.
  </p>

  <h4>All Support Tickets (${supportTickets.length})</h4>

  <div class="table-wrap">
    <table class="dash-table">
      <thead>
        <tr>
          <th>Ticket No.</th>
          <th>User</th>
          <th>Subject</th>
          <th>Category</th>
          <th>Status</th>
          <th>Created</th>
          <th>Action</th>
        </tr>
      </thead>

      <tbody>
        ${
          supportTickets.length
            ? supportTickets.map(ticket => `
              <tr>
                <td>${ticket.ticket_number}</td>
                <td>
                  ${ticket.creator?.full_name || 'Unknown'}<br>
                  ${ticket.creator?.email || ''}
                </td>
                <td>${ticket.subject}</td>
                <td>${ticket.category}</td>
                <td><span class="pill">${ticket.status}</span></td>
                <td>${new Date(ticket.created_at).toLocaleDateString()}</td>
                <td>
                  <button
                    class="btn btn-primary"
                    type="button"
                    data-support-view="${ticket.id}">
                    View Conversation
                  </button>
                </td>
              </tr>
            `).join('')
            : '<tr><td colspan="7">No support tickets found.</td></tr>'
        }
      </tbody>
    </table>
  </div>

  <div id="adminSupportConversation" style="margin-top:24px;">
    <p>Select a support ticket to view its conversation.</p>
  </div>
</div>
<!-- END ADMIN CUSTOMER SUPPORT MANAGEMENT --> 
      `;
    } else if (user.role === 'OWNER') {
   const [
  { properties },
  { enquiries },
  { bookings },
  { agreements },
  { tenants },
  paymentResponse,
  verificationResponse
] = await Promise.all([
  propertiesAPI.list({ ownerOnly: 'true' }),
  enquiriesAPI.ownerList(),
  bookingsAPI.ownerList(),
  agreementsAPI.ownerList(),
  usersAPI.tenants(),
  paymentsAPI.owner(),
  verificationsAPI.getMy(),
]);

const myVerification =
  verificationResponse.verification ||
  verificationResponse.user ||
  verificationResponse.data ||
  verificationResponse;

const verificationStatus =
  myVerification.verification_status || 'NOT_SUBMITTED';

const ownerPayments = paymentResponse.payments || paymentResponse || [];

      const successfulOwnerPayments = ownerPayments.filter(
  p => p.status === 'SUCCESS'
);

const totalOwnerCollection = successfulOwnerPayments.reduce(
  (total, p) => total + Number(p.amount),
  0
);

statsGrid.innerHTML = `
  <div class="stat-card">
    <span>My Properties</span>
    <strong>${properties.length}</strong>
  </div>

  <div class="stat-card">
    <span>Received Enquiries</span>
    <strong>${enquiries.length}</strong>
  </div>

  <div class="stat-card">
    <span>Visit Requests</span>
    <strong>${bookings.length}</strong>
  </div>

  <div class="stat-card">
    <span>Total Transactions</span>
    <strong>${ownerPayments.length}</strong>
  </div>

  <div class="stat-card">
    <span>Successful Payments</span>
    <strong>${successfulOwnerPayments.length}</strong>
  </div>

  <div class="stat-card">
    <span>Successful Collection</span>
    <strong>₹${totalOwnerCollection.toFixed(2)}</strong>
  </div>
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
        <div class="dash-panel">
  <h3>Owner–Tenant Messages</h3>
  <p>Communicate directly with tenants interested in your properties.</p>
  <a href="/pages/messages.html" class="btn-rp btn-primary-rp">
    <i class="fa-solid fa-comments"></i> Open Messages
  </a>
</div>
  <div class="dash-panel">
  <h3>Property Map Location</h3>
  <p>Update the exact map location of your existing rental properties.</p>
  <a href="/pages/update-property-location.html"
     class="btn-rp btn-primary-rp">
    <i class="fa-solid fa-map-location-dot"></i>
    Update Property Location
  </a>
</div>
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
  <div class="agreement-intro">
  <div class="agreement-intro-icon">
    <i class="fa-solid fa-file-signature"></i>
  </div>

  <div class="agreement-intro-text">
    <h3>Create Rental Agreement</h3>
    <p>Create a professional rental agreement for your property and tenant.</p>
  </div>
</div>

<details class="agreement-creator">
  <summary class="agreement-open-btn">
    <i class="fa-solid fa-plus"></i>
    Open Form
  </summary>

  <form id="agreementForm" class="form-grid agreement-form-grid">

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
<div class="form-group">
  <label>Agreement Purpose</label>
  <select name="purpose">
    <option value="Residential">Residential</option>
    <option value="Commercial">Commercial</option>
  </select>
</div>

<div class="form-group">
  <label>Monthly Rent Due Day</label>
  <input type="number" name="rent_due_day"
    min="1" max="31" value="5" required>
</div>

<div class="form-group">
  <label>Notice Period (Days)</label>
  <input type="number" name="notice_period_days"
    min="1" value="30" required>
</div>

<div class="form-group">
  <label>Owner Address</label>
  <textarea name="owner_address"></textarea>
</div>

<div class="form-group">
  <label>Tenant Address</label>
  <textarea name="tenant_address"></textarea>
</div>

<div class="form-group">
  <label>Maintenance Responsibility</label>
  <textarea name="maintenance_terms"
    placeholder="Who will pay for repairs and maintenance?"></textarea>
</div>

<div class="form-group">
  <label>Electricity, Water and Utilities</label>
  <textarea name="utilities_terms"></textarea>
</div>

<div class="form-group">
  <label>Occupants Details</label>
  <textarea name="occupants"></textarea>
</div>

<div class="form-group">
  <label>Agreement Execution City</label>
  <input type="text" name="execution_city"
    value="Bhopal">
</div>

<div class="form-group">
  <label>First Witness Name</label>
  <input type="text" name="witness1_name">
</div>

<div class="form-group">
  <label>First Witness Address</label>
  <textarea name="witness1_address"></textarea>
</div>

<div class="form-group">
  <label>Second Witness Name</label>
  <input type="text" name="witness2_name">
</div>

<div class="form-group">
  <label>Second Witness Address</label>
  <textarea name="witness2_address"></textarea>
</div>
    <button type="submit" class="btn-rp btn-primary-rp">
      Create Agreement
    </button>
  </form>
  </details>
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
          <th>Signature Status</th>
          <th>Actions</th>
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
            <td>
  Owner: ${a.owner_signature ? 'Signed' : 'Pending'}<br>
  Tenant: ${a.tenant_signature ? 'Signed' : 'Pending'}
</td>

<td>
<button
  class="btn-sm"
  data-sign-agreement="${a.id}"
  ${a.owner_signature ? 'disabled' : ''}>
  ${a.owner_signature ? 'Signed' : 'Sign Agreement'}
</button>
  <button class="btn-sm" data-agreement-pdf="${a.id}">
    Download PDF
  </button>
</td>
          </tr>
        `).join('') : `
          <tr><td colspan="7">No agreements created yet.</td></tr>
        `}
      </tbody>
    </table>
  </div>
</div>
<!-- OWNER PAYMENT HISTORY -->
<div class="dash-panel">

  <h3>Tenant Payment History</h3>

  <div class="table-wrap">
    <table class="dash-table">

      <thead>
        <tr>
          <th>Payment Reference</th>
          <th>Tenant</th>
          <th>Property</th>
          <th>Payment Type</th>
          <th>Amount</th>
          <th>Payment Method</th>
          <th>Status</th>
          <th>Date</th>
        </tr>
      </thead>

      <tbody>
        ${
          ownerPayments.length
            ? ownerPayments.map(p => `
              <tr>
                <td>${p.payment_reference || p.id}</td>
                <td>${p.user?.full_name || 'Tenant'}</td>
                <td>${p.agreement?.property?.title || 'Property'}</td>
                <td>${(p.payment_type || '').replaceAll('_', ' ')}</td>
                <td>₹${Number(p.amount).toFixed(2)}</td>
                <td>${p.payment_method || 'DEMO'}</td>
                <td><span class="pill">${p.status}</span></td>
                <td>${new Date(p.created_at).toLocaleDateString()}</td>
              </tr>
            `).join('')
            : `
              <tr>
                <td colspan="8">No tenant payments available yet.</td>
              </tr>
            `
        }
      </tbody>

    </table>
  </div>

</div>
<!-- OWNER VERIFICATION PANEL -->
<div class="dash-panel">

  <h3>Owner Account Verification</h3>

  <p>
    Upload a verification document for manual admin review.
  </p>

  <p>
    <strong>Current Status:</strong>
    <span class="pill">${verificationStatus.replaceAll('_', ' ')}</span>
  </p>

  ${
    myVerification.verification_note
      ? `DIL0`
      : ''
  }
      `;
    } else {
     const [
  { favorites },
  { enquiries },
  { bookings },
  { agreements },
  { payments },
  verificationResponse
] = await Promise.all([
  favoritesAPI.list(),
  enquiriesAPI.mine(),
  bookingsAPI.mine(),
  agreementsAPI.mine(),
  paymentsAPI.mine(),
  verificationsAPI.getMy(),
]);

const myVerification =
  verificationResponse.verification ||
  verificationResponse.user ||
  verificationResponse.data ||
  verificationResponse;

const verificationStatus =
  myVerification.verification_status || 'NOT_SUBMITTED';
      statsGrid.innerHTML = `
        <div class="stat-card"><span>Saved Favorites</span><strong>${favorites.length}</strong></div>
        <div class="stat-card"><span>My Enquiries</span><strong>${enquiries.length}</strong></div>
        <div class="stat-card"><span>Visit Requests</span><strong>${bookings.length}</strong></div>
        <div class="stat-card"><span>My Payments</span><strong>${payments.length}</strong></div>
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
          <th>Signature Status</th>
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
  Owner: ${a.owner_signature ? 'Signed' : 'Pending'}<br>
  Tenant: ${a.tenant_signature ? 'Signed' : 'Pending'}
</td>

           <td>
  ${
    a.status === 'PENDING'
      ? `<button class="btn-sm"
          data-agreement-id="${a.id}"
          data-agreement-status="ACTIVE">
          Accept
        </button>`
      : ''
  }
  ${
  a.status === 'ACTIVE'
    ? `
      <button class="btn-sm"
        data-pay-rent="${a.id}">
        Pay Monthly Rent
      </button>

      ${
        Number(a.security_deposit) > 0
          ? `<button class="btn-sm"
              data-pay-deposit="${a.id}">
              Pay Security Deposit
            </button>`
          : ''
      }
    `
    : ''
}
<button
  class="btn-sm"
  data-sign-agreement="${a.id}"
  ${a.tenant_signature ? 'disabled' : ''}>
  ${a.tenant_signature ? 'Signed' : 'Sign Agreement'}
</button>
  <button class="btn-sm" data-agreement-pdf="${a.id}">
    Download PDF
  </button>
</td>
          </tr>
        `).join('') : `
          <tr>
            <td colspan="8">No rental agreements received.</td>
          </tr>
        `}
      </tbody>
    </table>
  </div>
</div>
<div class="dash-panel">
  <h3>My Payment History</h3>

  <div class="table-wrap">
    <table class="dash-table">
      <thead>
        <tr>
          <th>Payment ID</th>
          <th>Payment Type</th>
          <th>Amount</th>
          <th>Status</th>
          <th>Date</th>
          <th>Receipt</th>
        </tr>
      </thead>

      <tbody>
        ${
          payments.length
              ? payments.map(p => `
                <tr>
                  <td>${p.payment_reference || p.id}</td>
                  <td>${p.payment_type.replaceAll('_', ' ')}</td>
                  <td>₹${Number(p.amount).toFixed(2)}</td>
                  <td><span class="pill">${p.status}</span></td>
                  <td>${new Date(p.created_at).toLocaleDateString()}</td>
                  <td>
                  ${
                    p.status === 'SUCCESS'
                    ? `<button class="btn-sm" data-payment-receipt="${p.id}">
                        Download Receipt
                      </button>`
                    : 'NOT AVAILABLE'
                  }
                  </td>
                </tr>
              `).join('')
            : '<tr><td colspan="6">No payment history available.</td></tr>'
        }
      </tbody>
    </table>
  </div>
</div>
<!-- TENANT CUSTOMER SUPPORT PANEL -->
<div class="dash-panel">
<div class="dash-panel">
  <h3>Owner–Tenant Messages</h3>
  <p>Chat directly with property owners about your rental enquiries.</p>
  <a href="/pages/messages.html" class="btn-rp btn-primary-rp">
    <i class="fa-solid fa-comments"></i> Open Messages
  </a>
</div>
  <h3>Customer Support</h3>

  <p>
    Facing any rental, payment, property or account issue?
    Create a support ticket and communicate with the Admin.
  </p>

  <a href="/pages/support.html" class="btn-rp btn-primary-rp">
    Open Customer Support
  </a>

</div>
<!-- TENANT VERIFICATION PANEL -->
<div class="dash-panel">

  <h3>Tenant Account Verification</h3>

  <p>
    Upload a verification document for manual admin review.
  </p>

  <p>
    <strong>Current Status:</strong>
    <span class="pill">${verificationStatus.replaceAll('_', ' ')}</span>
  </p>

  ${
    myVerification.verification_note
      ? `<p class="form-feedback">
          Admin Note: ${myVerification.verification_note}
        </p>`
      : ''
  }

  ${
    verificationStatus === 'APPROVED'
      ? '<p class="form-feedback">Your account verification has been approved.</p>'
      : verificationStatus === 'PENDING'
        ? '<p class="form-feedback">Your document is under admin review. Please wait for approval.</p>'
        : `
          <form id="userVerificationForm" class="form-grid">

            <div class="form-group">
              <label>Upload Verification Document</label>

              <input
                type="file"
                name="document"
                accept=".pdf,.jpg,.jpeg,.png"
                required
              />

              <small>Accepted formats: PDF, JPG, PNG. Maximum size: 5 MB.</small>
            </div>

            <button type="submit" class="btn-rp btn-primary-rp">
              Submit Verification
            </button>

          </form>
        `
  }

  <p class="form-feedback">
    This is a manual academic project verification process.
  </p>

</div>
      `;
    }
    // =====================================================
// RENTAL PAY - DIGITAL SIGNATURE PAD
// =====================================================
// =====================================================
// RENTAL PAY - CUSTOM DEMO PAYMENT MODAL
// =====================================================

function openDemoPaymentModal(paymentType, amount) {
  return new Promise((resolve) => {

    const oldModal = document.querySelector('#demoPaymentModal');
    if (oldModal) oldModal.remove();

    const modal = document.createElement('div');
    modal.id = 'demoPaymentModal';

    modal.innerHTML = `
      <div style="
        position:fixed;
        inset:0;
        background:rgba(0,0,0,0.65);
        display:flex;
        justify-content:center;
        align-items:center;
        z-index:99999;
        padding:20px;
      ">
        <div style="
          background:white;
          width:100%;
          max-width:420px;
          padding:25px;
          border-radius:14px;
          text-align:center;
          color:#111827;
        ">

          <h2>Demo Payment</h2>

          <p>Payment Type</p>
          <h3>${paymentType.replaceAll('_', ' ')}</h3>

          <p>Payment Amount</p>
          <h2 style="color:#2563eb;">
            ₹${Number(amount).toFixed(2)}
          </h2>

          <p style="font-size:13px;color:#666;">
            This is a college demo payment.
            No real money will be deducted.
          </p>

          <button id="demoPaymentSuccess"
            style="background:#16a34a;color:white;padding:12px;border:0;border-radius:7px;margin:5px;cursor:pointer;">
            Simulate Success
          </button>

          <button id="demoPaymentFailed"
            style="background:#dc2626;color:white;padding:12px;border:0;border-radius:7px;margin:5px;cursor:pointer;">
            Simulate Failure
          </button>

          <br><br>

          <button id="demoPaymentCancel"
            style="padding:9px 18px;cursor:pointer;">
            Cancel
          </button>

        </div>
      </div>
    `;

    document.body.appendChild(modal);

    document.querySelector('#demoPaymentSuccess')
      .addEventListener('click', () => {
        modal.remove();
        resolve('SUCCESS');
      });

    document.querySelector('#demoPaymentFailed')
      .addEventListener('click', () => {
        modal.remove();
        resolve('FAILED');
      });

    document.querySelector('#demoPaymentCancel')
      .addEventListener('click', () => {
        modal.remove();
        resolve('FAILED');
      });

  });
}
// ======================================
// RENTAL PAY - PAYMENT RECEIPT
// ======================================

function generatePaymentReceipt(payment) {

  const receiptWindow = window.open('', '_blank');

  if (!receiptWindow) {
    alert('Please allow pop-ups to download the receipt.');
    return;
  }

  const receiptDate = new Date(
    payment.created_at
  ).toLocaleString();

  const paymentType = payment.payment_type
    .replaceAll('_', ' ');

  receiptWindow.document.write(`
    <!DOCTYPE html>
    <html>
    <head>
      <title>Rental Pay Payment Receipt</title>

      <style>
        body {
          font-family: Arial, sans-serif;
          background: #f3f4f6;
          padding: 30px;
          color: #111827;
        }

        .receipt {
          max-width: 650px;
          margin: auto;
          background: white;
          padding: 35px;
          border-radius: 12px;
          border: 1px solid #ddd;
        }

        h1 {
          text-align: center;
          color: #2563eb;
        }

        .success {
          text-align: center;
          color: #16a34a;
          font-weight: bold;
          margin: 20px 0;
        }

        .details {
          margin-top: 25px;
        }

        .details p {
          padding: 12px 0;
          border-bottom: 1px solid #eee;
        }

        .amount {
          font-size: 25px;
          font-weight: bold;
          color: #2563eb;
        }

        .footer {
          margin-top: 30px;
          text-align: center;
          color: #666;
          font-size: 13px;
        }

        @media print {
          body {
            background: white;
            padding: 0;
          }

          .receipt {
            border: none;
          }
        }
      </style>
    </head>

    <body>

      <div class="receipt">

        <h1>RENTAL PAY</h1>

        <h2 style="text-align:center;">
          Payment Receipt
        </h2>

        <div class="success">
          PAYMENT SUCCESSFUL
        </div>

        <div class="details">

          <p>
            <strong>Receipt ID:</strong>
            ${payment.payment_reference || payment.id}
          </p>

          <p>
            <strong>Payment Type:</strong>
            ${paymentType}
          </p>

          <p>
            <strong>Amount Paid:</strong>
            <span class="amount">
              ₹${Number(payment.amount).toFixed(2)}
            </span>
          </p>

          <p>
            <strong>Payment Status:</strong>
            ${payment.status}
          </p>

          <p>
            <strong>Payment Method:</strong>
            ${payment.payment_method || 'DEMO'}
          </p>

          <p>
            <strong>Payment Date:</strong>
            ${receiptDate}
          </p>

        </div>

        <div class="footer">
          This is a computer-generated college demo receipt.
          <br>
          No real money was deducted.
          <br><br>
          Thank you for using Rental Pay!
        </div>

        <div style="text-align:center;margin-top:25px;">
          <button onclick="window.print()">
            Print / Save as PDF
          </button>
        </div>

      </div>

    </body>
    </html>
  `);

  receiptWindow.document.close();
}
function openSignaturePad(agreementId) {
  const oldModal = document.querySelector('#signatureModal');

  if (oldModal) oldModal.remove();

  const modal = document.createElement('div');

  modal.id = 'signatureModal';

  modal.innerHTML = `
    <div class="signature-overlay">
      <div class="signature-box">

        <h2>Digital Signature</h2>

        <p>Please sign inside the box below.</p>

        <canvas
          id="signatureCanvas"
          width="600"
          height="220">
        </canvas>

        <div class="signature-actions">

          <button type="button" id="clearSignature">
            Clear
          </button>

          <button type="button" id="saveSignature">
            Save Signature
          </button>

          <button type="button" id="closeSignature">
            Close
          </button>

        </div>

      </div>
    </div>
  `;

  document.body.appendChild(modal);

  const canvas = document.querySelector('#signatureCanvas');
  const ctx = canvas.getContext('2d');

  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  let drawing = false;
  let hasSignature = false;

  function getPosition(e) {
    const rect = canvas.getBoundingClientRect();

    return {
      x: (e.clientX - rect.left) * canvas.width / rect.width,
      y: (e.clientY - rect.top) * canvas.height / rect.height
    };
  }

  canvas.addEventListener('pointerdown', (e) => {
    drawing = true;
    hasSignature = true;

    canvas.setPointerCapture(e.pointerId);

    const pos = getPosition(e);

    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!drawing) return;

    const pos = getPosition(e);

    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
  });

  canvas.addEventListener('pointerup', () => {
    drawing = false;
    ctx.beginPath();
  });

  canvas.addEventListener('pointercancel', () => {
    drawing = false;
    ctx.beginPath();
  });

  document.querySelector('#clearSignature')
    .addEventListener('click', () => {

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      hasSignature = false;

    });

  document.querySelector('#closeSignature')
    .addEventListener('click', () => {
      modal.remove();
    });

  document.querySelector('#saveSignature')
    .addEventListener('click', async () => {

      if (!hasSignature) {
        alert('Please draw your signature first.');
        return;
      }

      const signature = canvas.toDataURL('image/png');

      try {

        const token = getToken();

        const response = await fetch(
          `/api/agreements/${agreementId}/signature`,
          {
            method: 'POST',

            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`
            },

            body: JSON.stringify({ signature })
          }
        );

        const result = await response.json();

        if (!response.ok) {
          throw new Error(result.error || 'Signature save failed.');
        }

        alert('Signature saved successfully!');

        modal.remove();

        window.location.reload();

      } catch (error) {

        alert(error.message || 'Unable to save signature.');

      }

    });
}
// ======================================
// OWNER / TENANT VERIFICATION UPLOAD
// ======================================

const userVerificationForm = document.querySelector(
  '#userVerificationForm'
);

if (userVerificationForm) {

  userVerificationForm.addEventListener('submit', async (e) => {

    e.preventDefault();

    const fileInput = userVerificationForm.querySelector(
      'input[name="document"]'
    );

    const file = fileInput.files[0];

    if (!file) {
      alert('Please select a verification document.');
      return;
    }

    const allowedTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png'
    ];

    if (!allowedTypes.includes(file.type)) {
      alert('Only PDF, JPG and PNG files are allowed.');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('Document size must not exceed 5 MB.');
      return;
    }

    const formData = new FormData(userVerificationForm);

    const submitButton = userVerificationForm.querySelector(
      'button[type="submit"]'
    );

    try {

      submitButton.disabled = true;
      submitButton.textContent = 'Uploading...';

      await verificationsAPI.submit(formData);

      alert('Verification document submitted successfully!');

      window.location.reload();

    } catch (error) {

      alert(error.message || 'Unable to submit verification document.');

      submitButton.disabled = false;
      submitButton.textContent = 'Submit Verification';

    }

  });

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

  purpose: formData.get('purpose'),
  rent_due_day: Number(formData.get('rent_due_day')),
  notice_period_days: Number(formData.get('notice_period_days')),

  owner_address: formData.get('owner_address'),
  tenant_address: formData.get('tenant_address'),
  maintenance_terms: formData.get('maintenance_terms'),
  utilities_terms: formData.get('utilities_terms'),
  occupants: formData.get('occupants'),

  execution_city: formData.get('execution_city'),

  witness1_name: formData.get('witness1_name'),
  witness1_address: formData.get('witness1_address'),
  witness2_name: formData.get('witness2_name'),
  witness2_address: formData.get('witness2_address'),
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
      // ======================================
// ======================================
// DEMO RENT AND DEPOSIT PAYMENT
// ======================================

const rentButton = e.target.closest('[data-pay-rent]');
const depositButton = e.target.closest('[data-pay-deposit]');

if (rentButton || depositButton) {

  const button = rentButton || depositButton;

  const agreementId = Number(
    rentButton
      ? rentButton.dataset.payRent
      : depositButton.dataset.payDeposit
  );

  const paymentType = rentButton
    ? 'RENT'
    : 'SECURITY_DEPOSIT';

  const buttonText = rentButton
    ? 'Pay Monthly Rent'
    : 'Pay Security Deposit';

  try {
    button.disabled = true;
    button.textContent = 'Processing...';

    const response = await paymentsAPI.create({
      agreement_id: agreementId,
      payment_type: paymentType
    });

    const payment = response.payment || response;
    const paymentId = payment.id;

    if (!paymentId) {
      throw new Error('Payment ID not received from server.');
    }

    const outcome = await openDemoPaymentModal(
      paymentType,
      payment.amount
    );

    await paymentsAPI.complete(
      paymentId,
      outcome === 'SUCCESS' ? 'SUCCESS' : 'FAILED'
    );

    if (outcome === 'SUCCESS') {
      alert('Demo Payment Successful!');
    } else {
      alert('Demo Payment Failed or Cancelled!');
    }

    window.location.reload();

  } catch (error) {
    console.error('Payment Error:', error);

    alert(error.message || 'Payment could not be processed.');

    button.disabled = false;
    button.textContent = buttonText;
  }

  return;
}
// ======================================
// DOWNLOAD PAYMENT RECEIPT
// ======================================

const receiptButton = e.target.closest(
  '[data-payment-receipt]'
);

if (receiptButton) {

  try {

    receiptButton.disabled = true;
    receiptButton.textContent = 'Loading...';

    const response = await paymentsAPI.mine();

    const myPayments = response.payments || response;

    const paymentId = Number(
      receiptButton.dataset.paymentReceipt
    );

    const selectedPayment = myPayments.find(
      p => Number(p.id) === paymentId
    );

    if (!selectedPayment) {
      throw new Error('Payment record not found.');
    }

    if (selectedPayment.status !== 'SUCCESS') {
      throw new Error('Receipt is available only for successful payments.');
    }

    generatePaymentReceipt(selectedPayment);

  } catch (error) {

    console.error('Receipt Error:', error);

    alert(error.message || 'Unable to generate receipt.');

  } finally {

    receiptButton.disabled = false;
    receiptButton.textContent = 'Download Receipt';

  }

  return;
}
      // Digital Signature Button
const signButton = e.target.closest('[data-sign-agreement]');

if (signButton) {
  const agreementId = signButton.dataset.signAgreement;

  openSignaturePad(agreementId);
  return;
}
// ======================================
// DELETE DONATION INSTITUTION
// ======================================

const deleteInstitutionButton = e.target.closest(
  '[data-delete-institution]'
);

if (deleteInstitutionButton) {
  const institutionId =
    deleteInstitutionButton.dataset.deleteInstitution;

  const confirmed = confirm(
    'Are you sure you want to delete this institution? This action cannot be undone.'
  );

  if (!confirmed) return;

  try {
    deleteInstitutionButton.disabled = true;
    deleteInstitutionButton.textContent = 'Deleting...';

    await institutionsAPI.remove(institutionId);

    alert('Institution deleted successfully.');
    window.location.reload();

  } catch (error) {
    alert(error.message || 'Unable to delete institution.');

    deleteInstitutionButton.disabled = false;
    deleteInstitutionButton.textContent = 'Delete Institution';
  }

  return;
}
// ======================================
      // APPROVE DONATION INSTITUTION
      // ======================================
      const approveButton = e.target.closest(
        '[data-approve-institution]'
      );

      if (approveButton) {
        const institutionId =
          approveButton.dataset.approveInstitution;

        const confirmed = confirm(
          'Are you sure you want to approve this institution?'
        );

        if (!confirmed) return;

        try {
          approveButton.disabled = true;
          approveButton.textContent = 'Approving...';

          await institutionsAPI.approve(institutionId);

          alert('Institution approved successfully.');
          window.location.reload();

        } catch (error) {
          alert(error.message || 'Unable to approve institution.');

          approveButton.disabled = false;
          approveButton.textContent = 'Approve';
        }

        return;
      }

      // ======================================
      // REJECT DONATION INSTITUTION
      // ======================================
      const rejectButton = e.target.closest(
        '[data-reject-institution]'
      );

      if (rejectButton) {
        const institutionId =
          rejectButton.dataset.rejectInstitution;

        const adminNote = prompt(
          'Enter the reason for rejecting this institution:'
        );

        if (!adminNote || adminNote.trim().length < 3) {
          alert('Please enter a rejection reason of at least 3 characters.');
          return;
        }

        try {
          rejectButton.disabled = true;
          rejectButton.textContent = 'Rejecting...';

          await institutionsAPI.reject(
            institutionId,
            adminNote.trim()
          );

          alert('Institution rejected successfully.');
          window.location.reload();

        } catch (error) {
          alert(error.message || 'Unable to reject institution.');

          rejectButton.disabled = false;
          rejectButton.textContent = 'Reject';
        }

        return;
      }
      // DOWNLOAD INSTITUTION DOCUMENT
const downloadButton = e.target.closest(
  '[data-download-institution]'
);

if (downloadButton) {
  const institutionId =
    downloadButton.dataset.downloadInstitution;

  try {
    downloadButton.disabled = true;
    downloadButton.textContent = 'Downloading...';

    await institutionsAPI.downloadDocument(institutionId);

  } catch (error) {
    alert(
      error.message || 'Unable to download institution document.'
    );
  } finally {
    downloadButton.disabled = false;
    downloadButton.textContent = 'Download Document';
  }

  return;
}
// ======================================
// USER VERIFICATION DOCUMENT DOWNLOAD
// ======================================

const verificationDownloadButton = e.target.closest(
  '[data-verification-download]'
);

if (verificationDownloadButton) {
  const verificationId =
    verificationDownloadButton.dataset.verificationDownload;

  try {
    verificationDownloadButton.disabled = true;
    verificationDownloadButton.textContent = 'Downloading...';

    await verificationsAPI.downloadDocument(verificationId);

  } catch (error) {
    alert(error.message || 'Unable to download verification document.');
  } finally {
    verificationDownloadButton.disabled = false;
    verificationDownloadButton.textContent = 'View Document';
  }

  return;
}

// ======================================
// APPROVE USER VERIFICATION
// ======================================

const verificationApproveButton = e.target.closest(
  '[data-verification-approve]'
);

if (verificationApproveButton) {
  const verificationId =
    verificationApproveButton.dataset.verificationApprove;

  if (!confirm('Are you sure you want to approve this user?')) {
    return;
  }

  try {
    verificationApproveButton.disabled = true;
    verificationApproveButton.textContent = 'Approving...';

    await verificationsAPI.approve(verificationId);

    alert('User verification approved successfully.');
    window.location.reload();

  } catch (error) {
    alert(error.message || 'Unable to approve verification.');

    verificationApproveButton.disabled = false;
    verificationApproveButton.textContent = 'Approve';
  }

  return;
}

// ======================================
// REJECT USER VERIFICATION
// ======================================

const verificationRejectButton = e.target.closest(
  '[data-verification-reject]'
);

if (verificationRejectButton) {
  const verificationId =
    verificationRejectButton.dataset.verificationReject;

  const verificationNote = prompt(
    'Enter the reason for rejecting this verification:'
  );

  if (!verificationNote || verificationNote.trim().length < 3) {
    alert('Please enter a rejection reason of at least 3 characters.');
    return;
  }

  try {
    verificationRejectButton.disabled = true;
    verificationRejectButton.textContent = 'Rejecting...';

    await verificationsAPI.reject(
      verificationId,
      verificationNote.trim()
    );

    alert('User verification rejected successfully.');
    window.location.reload();

  } catch (error) {
    alert(error.message || 'Unable to reject verification.');

    verificationRejectButton.disabled = false;
    verificationRejectButton.textContent = 'Reject';
  }

  return;
}
// ======================================
// ADMIN SUPPORT TICKET - VIEW CONVERSATION
// ======================================

const supportViewButton = e.target.closest('[data-support-view]');

if (supportViewButton) {
  const ticketId = supportViewButton.dataset.supportView;
  const conversationBox = document.querySelector('#adminSupportConversation');

  try {
    conversationBox.innerHTML = '<p>Loading conversation...</p>';

    const response = await supportAPI.getReplies(ticketId);
   const ticket = (window.adminSupportTickets || [])
  .find(t => String(t.id) === String(ticketId));
    const replies = response.replies || [];

    const escapeHTML = (value) =>
      String(value ?? '').replace(/[&<>"']/g, char => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
      })[char]);

    conversationBox.innerHTML = `
      <h3>Ticket: ${escapeHTML(ticket?.ticket_number || ticketId)}</h3>
      <p><strong>Subject:</strong> ${escapeHTML(ticket?.subject)}</p>
      <p><strong>Description:</strong> ${escapeHTML(ticket?.description)}</p>
      <p><strong>Status:</strong> ${escapeHTML(ticket?.status)}</p>

      <h4>Conversation History</h4>

      <div style="padding:12px;background:#f5f5f5;border-radius:8px;">
        ${
          replies.length
            ? replies.map(reply => `
                <div style="background:white;padding:12px;margin-bottom:10px;border-radius:6px;">
                  <strong>${escapeHTML(reply.author?.full_name || reply.user?.full_name || 'User')}</strong>
                  <small> (${escapeHTML(reply.author?.role || reply.user?.role || '')})</small>
                  <p>${escapeHTML(reply.message)}</p>
                  <small>${new Date(reply.created_at).toLocaleString()}</small>
                </div>
              `).join('')
            : '<p>No replies yet.</p>'
        }
      </div>

      ${
        ticket?.status !== 'CLOSED'
          ? `
            <form id="adminSupportReplyForm" style="margin-top:15px;">
              <textarea id="adminSupportReplyMessage" rows="3"
                placeholder="Write your reply..." required
                style="width:100%;padding:10px;"></textarea>
              <button class="btn btn-primary" type="button">
                Send Reply
              </button>
            </form>
          `
          : '<p>This ticket is closed.</p>'
      }

      <div style="margin-top:15px;">
        <label for="adminSupportStatus"><strong>Update Ticket Status:</strong></label>
        <select id="adminSupportStatus">
          ${['OPEN','IN_PROGRESS','RESOLVED','CLOSED'].map(status =>
            `<option value="${status}" ${ticket?.status === status ? 'selected' : ''}>${status}</option>`
          ).join('')}
        </select>
        <button type="button" class="btn btn-primary"
          data-support-status-save="${ticketId}">
          Update Status
        </button>
      </div>
    `;

  } catch (error) {
    conversationBox.innerHTML = `<p class="form-feedback error">${error.message || 'Unable to load conversation.'}</p>`;
  }

  return;
}

const supportReplyButton = e.target.closest('#adminSupportReplyForm button[type="button"]');

if (supportReplyButton) {
  const ticketId = document.querySelector('[data-support-status-save]')?.dataset.supportStatusSave;
  const message = document.querySelector('#adminSupportReplyMessage')?.value.trim();

  if (!ticketId || !message) {
    alert('Please enter a reply.');
    return;
  }

  try {
    supportReplyButton.disabled = true;
    await supportAPI.addReply(ticketId, message);
    alert('Reply sent successfully.');

    const viewButton = document.querySelector(`[data-support-view="${ticketId}"]`);
    viewButton?.click();

  } catch (error) {
    alert(error.message || 'Unable to send reply.');
    supportReplyButton.disabled = false;
  }

  return;
}
// ======================================
// ADMIN SUPPORT - UPDATE STATUS
// ======================================

const supportStatusButton = e.target.closest('[data-support-status-save]');

if (supportStatusButton) {
  const ticketId = supportStatusButton.dataset.supportStatusSave;
  const status = document.querySelector('#adminSupportStatus')?.value;

  try {
    supportStatusButton.disabled = true;
    await supportAPI.updateTicket(ticketId, { status });

    alert('Ticket status updated successfully.');
    window.location.reload();

  } catch (error) {
    alert(error.message || 'Unable to update ticket status.');
    supportStatusButton.disabled = false;
  }

  return;
}
      const delId = e.target.dataset?.delProp;
      if (delId) {
        await propertiesAPI.remove(delId);
        window.location.reload();
      }
      // Download Rental Agreement PDF
const pdfButton = e.target.closest('[data-agreement-pdf]');

if (pdfButton) {
  const agreementId = pdfButton.dataset.agreementPdf;

  try {
    pdfButton.disabled = true;
    pdfButton.textContent = 'Downloading...';

    await agreementsAPI.downloadPdf(agreementId);

  } catch (error) {
    alert(error.message || 'Unable to download agreement PDF.');
  } finally {
    pdfButton.disabled = false;
    pdfButton.textContent = 'Download PDF';
  }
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
