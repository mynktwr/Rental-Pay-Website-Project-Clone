// ==========================================================================
// RENTAL PAY — PROPERTY MARKETPLACE, SEARCH, FAVORITES & MAP
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  const {
    propertiesAPI,
    favoritesAPI,
    getToken
  } = window.RentalPayAPI;

  const propertyGrid = document.querySelector('#propertyGrid');
  const emptyState = document.querySelector('#emptyState');
  const propertyCardsSection = document.querySelector('.frod');

  const marketSearchInput = document.querySelector('#marketSearchInput');
  const filterLocation = document.querySelector('#filterLocation');
  const minPrice = document.querySelector('#minPrice');
  const maxPrice = document.querySelector('#maxPrice');
  const filterPropertyType = document.querySelector('#filterPropertyType');
  const filterBhk = document.querySelector('#filterBhk');
  const sortListings = document.querySelector('#sortListings');

  const marketplaceSearchForm =
    document.querySelector('#marketplaceSearchForm');

  const heroSearchForm =
    document.querySelector('#heroSearchForm');

  // Map controls
  const mapContainer = document.querySelector('#tenantPropertyMap');
  const showMapBtn = document.querySelector('#showMapBtn');
  const showCardsBtn = document.querySelector('#showCardsBtn');
  const acropolisMapBtn = document.querySelector('#acropolisMapBtn');

  let tenantMap = null;
  let propertyMarkers = [];
  let acropolisMarker = null;
  let currentProperties = [];
  let currentView = 'cards';

  // ------------------------------------------------------------------------
  // PROPERTY CARD
  // ------------------------------------------------------------------------

  function renderPropertyCard(p) {
    const card = document.createElement('article');
    card.className = 'card-s';

    const image = document.createElement('img');

    const rawImage =
      p.images?.find((i) => i.image_type === 'MAIN')?.image_url ||
      p.images?.[0]?.image_url ||
      '/assets/images/house-image/k1.jpg';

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
    favButton.setAttribute(
      'aria-label',
      'Save property to favorites'
    );

    const heart = document.createElement('i');
    heart.className =
      `fa-${p.is_favorite ? 'solid' : 'regular'} fa-heart`;

    favButton.appendChild(heart);
    media.appendChild(favButton);

    const info = document.createElement('div');
    info.className = 'info';

    const price = document.createElement('div');
    price.className = 'card-price';
    price.textContent =
      `₹${Number(p.monthly_rent || 0).toLocaleString('en-IN')} / month`;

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

  // ------------------------------------------------------------------------
  // MAP INITIALIZATION
  // ------------------------------------------------------------------------

  function initializeMap() {
    if (!mapContainer || !window.L) {
      return false;
    }

    if (tenantMap) return true;

    tenantMap = L.map('tenantPropertyMap').setView(
      [22.7196, 75.8577],
      12
    );

    L.tileLayer(
      'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
      {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19
      }
    ).addTo(tenantMap);

    return true;
  }

  // ------------------------------------------------------------------------
  // REMOVE OLD PROPERTY MARKERS
  // ------------------------------------------------------------------------

  function clearPropertyMarkers() {
    if (!tenantMap) return;

    propertyMarkers.forEach((marker) => {
      tenantMap.removeLayer(marker);
    });

    propertyMarkers = [];
  }

  // ------------------------------------------------------------------------
  // PROPERTY MARKERS
  // ------------------------------------------------------------------------

  function renderPropertyMarkers(properties) {
    if (!initializeMap()) return;

    clearPropertyMarkers();

    const bounds = [];

    properties.forEach((property) => {
      const lat = Number(property.latitude);
      const lng = Number(property.longitude);

      // Skip properties without valid coordinates
      if (
        property.latitude == null ||
        property.longitude == null ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lng) ||
        lat < -90 ||
        lat > 90 ||
        lng < -180 ||
        lng > 180
      ) {
        return;
      }

      const marker = L.marker([lat, lng]).addTo(tenantMap);

      const popup = document.createElement('div');

      const title = document.createElement('strong');
      title.textContent = property.title || 'Rental Property';

      const address = document.createElement('p');
      address.textContent = property.address || 'Indore';

      const rent = document.createElement('p');
      rent.textContent =
        `Rent: ₹${Number(property.monthly_rent || 0).toLocaleString('en-IN')} / month`;

      const detailsLink = document.createElement('a');
      detailsLink.href =
        `/pages/property-details.html?id=${encodeURIComponent(property.id)}`;
      detailsLink.textContent = 'View Property Details';

      popup.append(title, address, rent, detailsLink);

      marker.bindPopup(popup);

      propertyMarkers.push(marker);
      bounds.push([lat, lng]);
    });

    if (bounds.length > 0) {
      tenantMap.fitBounds(bounds, {
        padding: [35, 35],
        maxZoom: 15
      });
    } else {
      tenantMap.setView([22.7196, 75.8577], 12);
    }
  }

  // ------------------------------------------------------------------------
  // ACROPOLIS LANDMARK SEARCH
  // ------------------------------------------------------------------------

  async function showAcropolis() {
    if (!initializeMap()) {
      alert('Map library is not available.');
      return;
    }

    try {
      if (acropolisMapBtn) acropolisMapBtn.disabled = true;

      const params = new URLSearchParams({
        format: 'jsonv2',
        q: 'Acropolis Institute of Technology and Research, Indore, India',
        limit: '1'
      });

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?${params}`
      );

      if (!response.ok) {
        throw new Error('Unable to find Acropolis right now.');
      }

      const results = await response.json();

      if (!results.length) {
        alert('Acropolis location could not be found.');
        return;
      }

      const lat = Number(results[0].lat);
      const lng = Number(results[0].lon);

      if (
        !Number.isFinite(lat) ||
        !Number.isFinite(lng)
      ) {
        throw new Error('Invalid landmark coordinates.');
      }

      if (acropolisMarker) {
        tenantMap.removeLayer(acropolisMarker);
      }

      acropolisMarker = L.marker([lat, lng]).addTo(tenantMap);

      acropolisMarker.bindPopup(
        '<strong>Acropolis Institute of Technology and Research</strong>'
      ).openPopup();

      tenantMap.setView([lat, lng], 16);

    } catch (error) {
      alert(error.message || 'Unable to locate Acropolis.');
    } finally {
      if (acropolisMapBtn) acropolisMapBtn.disabled = false;
    }
  }

  // ------------------------------------------------------------------------
  // SWITCH BETWEEN MAP AND PROPERTY CARDS
  // ------------------------------------------------------------------------

  function showMapView() {
    if (!initializeMap()) {
      alert('Map could not be loaded. Please check your internet connection.');
      return;
    }

    currentView = 'map';

    if (mapContainer) mapContainer.style.display = 'block';
    if (propertyCardsSection) propertyCardsSection.style.display = 'none';
    if (emptyState) emptyState.style.display = 'none';

    setTimeout(() => {
      tenantMap.invalidateSize();
      renderPropertyMarkers(currentProperties);
    }, 150);
  }

  function showCardsView() {
    currentView = 'cards';

    if (mapContainer) mapContainer.style.display = 'none';
    if (propertyCardsSection) propertyCardsSection.style.display = 'block';

    if (
      emptyState &&
      currentProperties.length === 0
    ) {
      emptyState.style.display = 'block';
    }
  }

  if (showMapBtn) {
    showMapBtn.addEventListener('click', showMapView);
  }

  if (showCardsBtn) {
    showCardsBtn.addEventListener('click', showCardsView);
  }

  if (acropolisMapBtn) {
    acropolisMapBtn.addEventListener('click', () => {
      showMapView();
      showAcropolis();
    });
  }

  // ------------------------------------------------------------------------
  // LOAD PROPERTIES — SEARCH, FILTERS, CARDS & MAP
  // ------------------------------------------------------------------------

  async function loadProperties() {
    if (!propertyGrid) return;

    try {
      const data = await propertiesAPI.list({
        search: marketSearchInput?.value.trim(),
        location: filterLocation?.value,
        minPrice: minPrice?.value,
        maxPrice: maxPrice?.value,
        property_type: filterPropertyType?.value,
        bhk: filterBhk?.value,
        sort: sortListings?.value || 'latest'
      });

      currentProperties = data.properties || [];

      propertyGrid.innerHTML = '';

      if (currentProperties.length === 0) {
        if (emptyState) emptyState.style.display = 'block';
      } else {
        if (emptyState) emptyState.style.display = 'none';

        currentProperties.forEach((property) => {
          propertyGrid.appendChild(
            renderPropertyCard(property)
          );
        });
      }

      if (currentView === 'map' && tenantMap) {
        renderPropertyMarkers(currentProperties);
      }

    } catch (error) {
      propertyGrid.innerHTML = '';

      if (emptyState) {
        emptyState.style.display = 'block';

        const heading = emptyState.querySelector('h3');
        const paragraph = emptyState.querySelector('p');

        if (heading) {
          heading.textContent =
            'Unable to load properties from server.';
        }

        if (paragraph) {
          paragraph.textContent =
            error.message ||
            'Please ensure the backend server and MySQL database are running.';
        }
      }

      if (currentView === 'map' && tenantMap) {
        clearPropertyMarkers();
      }
    }
  }

  // ------------------------------------------------------------------------
  // FAVORITE TOGGLE
  // ------------------------------------------------------------------------

  if (propertyGrid) {
    propertyGrid.addEventListener('click', async (event) => {
      const favBtn = event.target.closest('.card-fav-btn');

      if (!favBtn) return;

      if (!getToken()) {
        window.location.href = '/pages/login.html';
        return;
      }

      const id = favBtn.dataset.id;

      try {
        const result = await favoritesAPI.toggle(id);

        favBtn.classList.toggle(
          'active',
          result.is_favorite
        );

        const icon = favBtn.querySelector('i');

        if (icon) {
          icon.className =
            `fa-${result.is_favorite ? 'solid' : 'regular'} fa-heart`;
        }

      } catch (error) {
        alert(error.message);
      }
    });
  }

  // ------------------------------------------------------------------------
  // SEARCH & FILTER EVENTS
  // ------------------------------------------------------------------------

  if (marketplaceSearchForm) {
    marketplaceSearchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      loadProperties();
    });

    marketplaceSearchForm.addEventListener('reset', () => {
      setTimeout(loadProperties, 0);
    });
  }

  [
    filterLocation,
    minPrice,
    maxPrice,
    filterPropertyType,
    filterBhk,
    sortListings
  ].forEach((filter) => {
    filter?.addEventListener('change', loadProperties);
  });

  if (heroSearchForm) {
    heroSearchForm.addEventListener('submit', (event) => {
      event.preventDefault();

      const location =
        document.querySelector('#heroLocation')?.value || '';

      const bhk =
        document.querySelector('#heroBhk')?.value || '';

      if (marketSearchInput) {
        marketSearchInput.value = location;
      }

      if (filterBhk) {
        filterBhk.value = bhk;
      }

      loadProperties();

      document.querySelector('#Rent_House')?.scrollIntoView({
        behavior: 'smooth'
      });
    });
  }

  // Initial load
  loadProperties();
});