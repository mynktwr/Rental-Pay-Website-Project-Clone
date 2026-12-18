// ==========================================================================
// RENTAL PAY — PROPERTY MARKETPLACE LISTINGS, SEARCH & FAVORITES
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  const { propertiesAPI, favoritesAPI, getToken } = window.RentalPayAPI;

  const propertyGrid = document.querySelector('#propertyGrid');
  const emptyState = document.querySelector('#emptyState');
  const marketSearchInput = document.querySelector('#marketSearchInput');
  const filterPrice = document.querySelector('#filterPrice');
  const filterBhk = document.querySelector('#filterBhk');
  const sortListings = document.querySelector('#sortListings');
  const marketplaceSearchForm = document.querySelector('#marketplaceSearchForm');
  const heroSearchForm = document.querySelector('#heroSearchForm');


function renderPropertyCard(p) {
  const card = document.createElement('article');
  card.className = 'card-s';

  // Property image
  const image = document.createElement('img');
  const rawImage =
    p.images?.find((i) => i.image_type === 'MAIN')?.image_url ||
    p.images?.[0]?.image_url ||
    '/assets/images/house-image/k1.jpg';

  // Allow only safe image URLs
  let safeImage = '/assets/images/house-image/k1.jpg';

  try {
    const parsedUrl = new URL(rawImage, window.location.origin);

    if (
      parsedUrl.protocol === 'https:' ||
      parsedUrl.protocol === 'http:'
    ) {
      safeImage = parsedUrl.href;
    }
  } catch {
    // Keep fallback image
  }

  image.src = safeImage;
  image.alt = p.title || 'Rental property';
  image.loading = 'lazy';

  const media = document.createElement('div');
  media.className = 'card-media';
  media.appendChild(image);

  const status = document.createElement('span');
  status.className = 'card-badge-status';
  status.textContent = p.status || 'AVAILABLE';
  media.appendChild(status);

  const favButton = document.createElement('button');
  favButton.type = 'button';
  favButton.className =
    `card-fav-btn ${p.is_favorite ? 'active' : ''}`;
  favButton.dataset.id = String(p.id);
  favButton.setAttribute('aria-label', 'Save property to favorites');

  const heart = document.createElement('i');
  heart.className =
    `fa-${p.is_favorite ? 'solid' : 'regular'} fa-heart`;

  favButton.appendChild(heart);
  media.appendChild(favButton);

  // Property information
  const info = document.createElement('div');
  info.className = 'info';

  const price = document.createElement('div');
  price.className = 'card-price';
  price.textContent =
    `$${Number(p.monthly_rent || 0)} / month`;

  const type = document.createElement('span');
  type.className = 'card-type-pill';
  type.textContent = p.property_type || 'Apartment';

  const priceRow = document.createElement('div');
  priceRow.className = 'card-price-row';
  priceRow.append(price, type);

  const title = document.createElement('h2');
  title.textContent = p.title || 'Untitled Property';

  const location = document.createElement('p');
  location.className = 'card-loc';
  location.textContent = p.address || 'Address unavailable';

  const details = document.createElement('div');
  details.className = 'card-meta-row';
  details.textContent =
    `${p.bhk || 'N/A'} | ${p.floor || 'Ground'} | ${p.owner?.full_name || 'Owner'}`;

  const link = document.createElement('a');
  link.className = 'btn';
  link.href =
    `/pages/property-details.html?id=${encodeURIComponent(p.id)}`;
  link.textContent = 'View Details';

  info.append(priceRow, title, location, details, link);
  card.append(media, info);

  return card;
}

  async function loadProperties() {
    if (!propertyGrid) return;
    try {
      const data = await propertiesAPI.list({
        search: marketSearchInput?.value.trim(),
        maxPrice: filterPrice?.value,
        bhk: filterBhk?.value,
        sort: sortListings?.value || 'latest',
      });

      propertyGrid.innerHTML = '';
      if (!data.properties || data.properties.length === 0) {
        if (emptyState) emptyState.style.display = 'block';
        return;
      }

      if (emptyState) emptyState.style.display = 'none';
      data.properties.forEach((prop) => {
        propertyGrid.appendChild(renderPropertyCard(prop));
      });
    } catch (err) {
      propertyGrid.innerHTML = '';
      if (emptyState) {
        emptyState.style.display = 'block';
        const h3 = emptyState.querySelector('h3');
        const p = emptyState.querySelector('p');
        if (h3) h3.textContent = 'Unable to load properties from server.';
        if (p) p.textContent = err.message || 'Please ensure the backend server and MySQL database are running.';
      }
    }
  }

  // Favorite toggle
  if (propertyGrid) {
    propertyGrid.addEventListener('click', async (e) => {
      const favBtn = e.target.closest('.card-fav-btn');
      if (!favBtn) return;
      if (!getToken()) {
        window.location.href = '/pages/login.html';
        return;
      }
      const id = favBtn.dataset.id;
      try {
        const res = await favoritesAPI.toggle(id);
        favBtn.classList.toggle('active', res.is_favorite);
        const icon = favBtn.querySelector('i');
        if (icon) {
          icon.className = `fa-${res.is_favorite ? 'solid' : 'regular'} fa-heart`;
        }
      } catch (err) {
        alert(err.message);
      }
    });
  }

  if (marketplaceSearchForm) {
    marketplaceSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      loadProperties();
    });
  }

  [filterPrice, filterBhk, sortListings].forEach((el) => {
    if (el) el.addEventListener('change', loadProperties);
  });

  if (heroSearchForm) {
    heroSearchForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const loc = document.querySelector('#heroLocation')?.value || '';
      const budget = document.querySelector('#heroBudget')?.value || '';
      const bhk = document.querySelector('#heroBhk')?.value || '';
      if (marketSearchInput) marketSearchInput.value = loc;
      if (filterPrice) filterPrice.value = budget;
      if (filterBhk) filterBhk.value = bhk;
      loadProperties();
      document.querySelector('#Rent_House')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  loadProperties();
});
