// ==========================================================================
// RENTAL PAY — ADD PROPERTY FORM, IMAGE UPLOAD & LOCATION MAP
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  const { propertiesAPI, getToken, getUser } = window.RentalPayAPI;

  const form = document.querySelector('#addPropertyForm');
  const housePic = document.querySelector('#homefile');
  const roomPic = document.querySelector('#roomfiles');
  const homePreview = document.querySelector('#homePreview');
  const roomsPreview = document.querySelector('#roomsPreview');
  const feedback = document.querySelector('#entryFeedback');
  const submitBtn = document.querySelector('#submitPropertyBtn');

  const latitudeInput = document.querySelector('#latitude');
  const longitudeInput = document.querySelector('#longitude');
  const mapSearchInput = document.querySelector('#mapSearch');
  const mapSearchBtn = document.querySelector('#mapSearchBtn');

  // ------------------------------------------------------------------------
  // IMAGE PREVIEW
  // ------------------------------------------------------------------------

  if (housePic && homePreview) {
    housePic.addEventListener('change', () => {
      homePreview.innerHTML = '';

      if (housePic.files[0]) {
        const img = document.createElement('img');
        img.src = URL.createObjectURL(housePic.files[0]);
        img.alt = 'Main property preview';
        homePreview.appendChild(img);
      }
    });
  }

  if (roomPic && roomsPreview) {
    roomPic.addEventListener('change', () => {
      roomsPreview.innerHTML = '';

      Array.from(roomPic.files).slice(0, 6).forEach((file) => {
        const img = document.createElement('img');
        img.src = URL.createObjectURL(file);
        img.alt = 'Room preview';
        roomsPreview.appendChild(img);
      });
    });
  }

  // ------------------------------------------------------------------------
  // LEAFLET MAP — INDORE
  // ------------------------------------------------------------------------

  let propertyMap = null;
  let propertyMarker = null;

  const mapContainer = document.querySelector('#propertyMap');

  function setPropertyLocation(lat, lng) {
    if (!latitudeInput || !longitudeInput) return;

    latitudeInput.value = Number(lat).toFixed(7);
    longitudeInput.value = Number(lng).toFixed(7);

    if (propertyMarker) {
      propertyMarker.setLatLng([lat, lng]);
    } else {
      propertyMarker = L.marker([lat, lng], {
        draggable: true
      }).addTo(propertyMap);

      propertyMarker.bindPopup('Selected Property Location').openPopup();

      propertyMarker.on('dragend', () => {
        const position = propertyMarker.getLatLng();
        latitudeInput.value = position.lat.toFixed(7);
        longitudeInput.value = position.lng.toFixed(7);
      });
    }

    propertyMap.setView([lat, lng], 16);
  }

  if (mapContainer && window.L) {
    propertyMap = L.map('propertyMap').setView(
      [22.7196, 75.8577],
      12
    );

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(propertyMap);

    propertyMap.on('click', (event) => {
      setPropertyLocation(
        event.latlng.lat,
        event.latlng.lng
      );
    });

    // Initial Indore map view
    setTimeout(() => propertyMap.invalidateSize(), 300);
  }

  // ------------------------------------------------------------------------
  // LOCATION SEARCH — OPENSTREETMAP NOMINATIM
  // ------------------------------------------------------------------------

  async function searchMapLocation(query) {
    if (!propertyMap || !query.trim()) {
      alert('Please enter a location to search.');
      return;
    }

    try {
      if (mapSearchBtn) mapSearchBtn.disabled = true;

      const params = new URLSearchParams({
        format: 'jsonv2',
        q: `${query}, Indore, Madhya Pradesh, India`,
        limit: '5',
        viewbox: '75.65,22.85,76.05,22.55',
        bounded: '1'
      });

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?${params}`
      );

      if (!response.ok) {
        throw new Error('Location search is temporarily unavailable.');
      }

      const results = await response.json();

      if (!results.length) {
        alert('Location not found in the Indore area. Try another locality.');
        return;
      }

      const result = results[0];
      const lat = Number(result.lat);
      const lng = Number(result.lon);

      setPropertyLocation(lat, lng);

      if (propertyMarker) {
        propertyMarker.bindPopup(
          result.display_name
        ).openPopup();
      }
    } catch (error) {
      alert(error.message || 'Unable to search this location.');
    } finally {
      if (mapSearchBtn) mapSearchBtn.disabled = false;
    }
  }

  if (mapSearchBtn) {
    mapSearchBtn.addEventListener('click', () => {
      searchMapLocation(mapSearchInput?.value || '');
    });
  }

  if (mapSearchInput) {
    mapSearchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        searchMapLocation(mapSearchInput.value);
      }
    });
  }

  // ------------------------------------------------------------------------
  // ACROPOLIS LOCATION SHORTCUT
  // Uses location search instead of hardcoded coordinates.
  // ------------------------------------------------------------------------

  const acropolisButton = document.querySelector('#acropolisShortcut');

  if (acropolisButton) {
    acropolisButton.addEventListener('click', () => {
      if (mapSearchInput) {
        mapSearchInput.value =
          'Acropolis Institute of Technology and Research';
      }

      searchMapLocation(
        'Acropolis Institute of Technology and Research'
      );
    });
  }

  // ------------------------------------------------------------------------
  // PROPERTY FORM SUBMISSION
  // ------------------------------------------------------------------------

  if (form) {
    form.addEventListener('submit', async (event) => {
      event.preventDefault();

      if (!getToken()) {
        if (feedback) {
          feedback.className = 'form-feedback error';
          feedback.textContent =
            'Please log in as an Owner or Admin before listing a property.';
        }
        return;
      }

      const user = getUser();

      if (user && user.role === 'TENANT') {
        if (feedback) {
          feedback.className = 'form-feedback error';
          feedback.textContent =
            'Tenant accounts cannot publish properties. Please register an Owner account.';
        }
        return;
      }

      if (!latitudeInput?.value || !longitudeInput?.value) {
        if (feedback) {
          feedback.className = 'form-feedback error';
          feedback.textContent =
            'Please select your property location on the map before submitting.';
        }
        document.querySelector('#propertyMap')?.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
        return;
      }

      const fd = new FormData();

      fd.append('title', document.querySelector('#title')?.value.trim() || '');
      fd.append('address', document.querySelector('#address')?.value.trim() || '');
      fd.append('city', document.querySelector('#city')?.value.trim() || 'Indore');
      fd.append('property_type', document.querySelector('#propertyType')?.value || 'Apartment');
      fd.append('bhk', document.querySelector('#room')?.value.trim() || '');
      fd.append('monthly_rent', document.querySelector('#price')?.value.trim() || '');
      fd.append('floor', document.querySelector('#floor')?.value.trim() || 'Ground');
      fd.append('available_from', document.querySelector('#reg_date')?.value || '');
      fd.append('description', document.querySelector('#description')?.value.trim() || '');

      // Property map coordinates
      fd.append('latitude', latitudeInput.value);
      fd.append('longitude', longitudeInput.value);

      if (housePic?.files?.[0]) {
        fd.append('house_img', housePic.files[0]);
      }

      if (roomPic?.files?.length) {
        Array.from(roomPic.files).slice(0, 6).forEach((file) => {
          fd.append('room_img', file);
        });
      }

      try {
        if (submitBtn) submitBtn.disabled = true;

        await propertiesAPI.create(fd);

        if (feedback) {
          feedback.className = 'form-feedback success';
          feedback.textContent =
            'Property published successfully with its map location!';
        }

        form.reset();

        if (homePreview) homePreview.innerHTML = '';
        if (roomsPreview) roomsPreview.innerHTML = '';

        if (propertyMarker) {
          propertyMap.removeLayer(propertyMarker);
          propertyMarker = null;
        }

        if (propertyMap) {
          propertyMap.setView([22.7196, 75.8577], 12);
        }
      } catch (error) {
        if (feedback) {
          feedback.className = 'form-feedback error';
          feedback.textContent = error.message;
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  }
});