document.addEventListener('DOMContentLoaded', async () => {
  const {
    propertiesAPI,
    getUser,
    getToken
  } = window.RentalPayAPI;

  const propertySelect = document.getElementById('propertySelect');
  const mapSearch = document.getElementById('mapSearch');
  const mapSearchBtn = document.getElementById('mapSearchBtn');
  const latitudeInput = document.getElementById('latitude');
  const longitudeInput = document.getElementById('longitude');
  const saveButton = document.getElementById('saveLocationBtn');
  const feedback = document.getElementById('locationFeedback');

  let properties = [];
  let selectedProperty = null;
  let marker = null;

  // Authentication check
  if (!getToken() || !getUser()) {
    feedback.textContent = 'Please login first to update property location.';
    saveButton.disabled = true;
    return;
  }

  const currentUser = getUser();

  if (!['OWNER', 'ADMIN'].includes(currentUser.role)) {
    feedback.textContent = 'Only Owners and Admins can update property locations.';
    saveButton.disabled = true;
    return;
  }

  // Initialize OpenStreetMap
  const map = L.map('propertyMap').setView([22.7196, 75.8577], 12);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors',
    maxZoom: 19
  }).addTo(map);

  function setMarker(lat, lng) {
    latitudeInput.value = Number(lat).toFixed(7);
    longitudeInput.value = Number(lng).toFixed(7);

    if (!marker) {
      marker = L.marker([lat, lng], {
        draggable: true
      }).addTo(map);

      marker.on('dragend', () => {
        const position = marker.getLatLng();
        latitudeInput.value = position.lat.toFixed(7);
        longitudeInput.value = position.lng.toFixed(7);
      });
    } else {
      marker.setLatLng([lat, lng]);
    }

    map.setView([lat, lng], 16);
  }

  // Load owner properties
  async function loadProperties() {
    try {
      feedback.textContent = 'Loading your properties...';

      const response = await propertiesAPI.list({
        ownerOnly: 'true',
        status: 'ALL',
        limit: 50
      });

      properties = response.properties || [];

      // Admin can also update properties belonging to other owners.
      if (currentUser.role === 'ADMIN') {
        const allResponse = await propertiesAPI.list({
          status: 'ALL',
          limit: 50
        });
        properties = allResponse.properties || [];
      }

      propertySelect.innerHTML = '<option value="">Select a property</option>';

      properties.forEach(property => {
        const option = document.createElement('option');
        option.value = property.id;
        option.textContent = `${property.title} — ${property.address}`;
        propertySelect.appendChild(option);
      });

      feedback.textContent = properties.length
        ? 'Select a property to update its map location.'
        : 'No properties found.';
    } catch (error) {
      feedback.textContent = error.message || 'Could not load properties.';
    }
  }

  propertySelect.addEventListener('change', () => {
    const propertyId = Number(propertySelect.value);

    selectedProperty = properties.find(p => p.id === propertyId);

    if (!selectedProperty) {
      latitudeInput.value = '';
      longitudeInput.value = '';
      if (marker) {
        map.removeLayer(marker);
        marker = null;
      }
      return;
    }

    if (
      selectedProperty.latitude != null &&
      selectedProperty.longitude != null
    ) {
      setMarker(
        selectedProperty.latitude,
        selectedProperty.longitude
      );
    } else {
      latitudeInput.value = '';
      longitudeInput.value = '';

      if (marker) {
        map.removeLayer(marker);
        marker = null;
      }

      map.setView([22.7196, 75.8577], 12);
    }

    feedback.textContent = 'Select the correct location on the map.';
  });

  // Click map to select location
  map.on('click', event => {
    if (!selectedProperty) {
      feedback.textContent = 'Please select a property first.';
      return;
    }

    setMarker(event.latlng.lat, event.latlng.lng);
    feedback.textContent = 'Location selected. Click Save Property Location.';
  });

// Search an area or landmark using Photon + Nominatim fallback
  async function searchLocation() {
    const query = mapSearch.value.trim();

    if (!query) {
      feedback.textContent = 'Enter an area or landmark to search.';
      return;
    }

    try {
      mapSearchBtn.disabled = true;
      feedback.textContent = 'Searching Indore location...';

      let lat = null;
      let lng = null;

      // First try Photon geocoding
      try {
        const photonUrl = new URL('https://photon.komoot.io/api/');

        photonUrl.searchParams.set(
          'q',
          `${query}, Indore, Madhya Pradesh, India`
        );
        photonUrl.searchParams.set('limit', '5');
        photonUrl.searchParams.set('lat', '22.7196');
        photonUrl.searchParams.set('lon', '75.8577');

        const photonResponse = await fetch(photonUrl);

        if (photonResponse.ok) {
          const photonData = await photonResponse.json();

          if (photonData.features && photonData.features.length) {
            const result = photonData.features[0];
            [lng, lat] = result.geometry.coordinates;
          }
        }
      } catch (error) {
        console.warn('Photon search failed:', error);
      }

      // Backup: Nominatim
      if (lat === null || lng === null) {
        const nominatimUrl = new URL(
          'https://nominatim.openstreetmap.org/search'
        );

        nominatimUrl.searchParams.set('format', 'jsonv2');
        nominatimUrl.searchParams.set(
          'q',
          `${query}, Indore, Madhya Pradesh, India`
        );
        nominatimUrl.searchParams.set('countrycodes', 'in');
        nominatimUrl.searchParams.set('limit', '5');
        nominatimUrl.searchParams.set(
          'viewbox',
          '75.55,22.95,76.15,22.45'
        );

        const nominatimResponse = await fetch(nominatimUrl);

        if (nominatimResponse.ok) {
          const results = await nominatimResponse.json();

          if (results.length) {
            lat = Number(results[0].lat);
            lng = Number(results[0].lon);
          }
        }
      }

      if (
        lat === null ||
        lng === null ||
        !Number.isFinite(lat) ||
        !Number.isFinite(lng)
      ) {
        feedback.textContent =
          'Location not found. Try Vijay Nagar, Rau, Nipania or Bhawarkua.';
        return;
      }

      if (selectedProperty) {
        setMarker(lat, lng);
      } else {
        map.setView([lat, lng], 16);
      }

      feedback.textContent = selectedProperty
        ? 'Location found! Check the marker and click Save Property Location.'
        : 'Location found! Now select a property before saving.';

    } catch (error) {
      console.error('Location search error:', error);
      feedback.textContent =
        'Search service unavailable. Please try again.';
    } finally {
      mapSearchBtn.disabled = false;
    }
  }

  mapSearchBtn.addEventListener('click', searchLocation);

  mapSearch.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      searchLocation();
    }
  });

  // Save coordinates without changing other property details
  saveButton.addEventListener('click', async () => {
    if (!selectedProperty) {
      feedback.textContent = 'Please select a property first.';
      return;
    }

    const latitude = Number(latitudeInput.value);
    const longitude = Number(longitudeInput.value);

    if (
      !latitudeInput.value ||
      !longitudeInput.value ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 || latitude > 90 ||
      longitude < -180 || longitude > 180
    ) {
      feedback.textContent = 'Please select a valid location on the map.';
      return;
    }

    try {
      saveButton.disabled = true;
      feedback.textContent = 'Saving property location...';

      const result = await propertiesAPI.update(selectedProperty.id, {
        latitude,
        longitude
      });

      selectedProperty.latitude = latitude;
      selectedProperty.longitude = longitude;

      feedback.textContent =
        result.message || 'Property location updated successfully.';
    } catch (error) {
      feedback.textContent =
        error.message || 'Could not update property location.';
    } finally {
      saveButton.disabled = false;
    }
  });

  await loadProperties();
});