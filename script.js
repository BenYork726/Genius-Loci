// Function to adjust background based on window size
function adjustBackground() {
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;

    // If window is wide (landscape), use cover
    if (windowWidth > windowHeight) {
        document.body.style.backgroundSize = 'cover';
    }
    // If window is tall (portrait), use contain
    else {
        document.body.style.backgroundSize = 'contain';
    }
}

// Run when page loads
adjustBackground();

// Run whenever window is resized
window.addEventListener('resize', adjustBackground);

// Get user's location and fetch weather data
function getUserLocationAndWeather() {
    // Check if browser supports geolocation
    if (!navigator.geolocation) {
        document.getElementById('data-content').innerHTML =
            'Geolocation is not supported by your browser.';
        return;
    }

    // Show loading message
    document.getElementById('data-content').innerHTML =
        'Getting your location...';

    // Request user's position
    navigator.geolocation.getCurrentPosition(
        // Success callback
        async (position) => {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            // Now fetch weather data for this location
            await fetchWeatherData(latitude, longitude);
        },
        // Error callback
        (error) => {
            let errorMessage = 'Unable to get location: ';
            switch(error.code) {
                case error.PERMISSION_DENIED:
                    errorMessage += 'Permission denied. Please allow location access.';
                    break;
                case error.POSITION_UNAVAILABLE:
                    errorMessage += 'Location information unavailable.';
                    break;
                case error.TIMEOUT:
                    errorMessage += 'Location request timed out.';
                    break;
                default:
                    errorMessage += 'Unknown error.';
            }
            document.getElementById('data-content').innerHTML = errorMessage;
        }
    );
}

// Calculate moon phase (0 = new moon, 0.5 = full moon)
function getMoonPhase(date) {
    const newMoon = new Date(2000, 0, 6, 18, 14); // Known new moon
    const secondsSinceNewMoon = (date - newMoon) / 1000;
    const lunarCycle = 29.53059 * 24 * 60 * 60; // Lunar month in seconds
    const phase = (secondsSinceNewMoon / lunarCycle) % 1;

    // Return phase name
    if (phase < 0.03 || phase > 0.97) return "🌑 New Moon";
    if (phase < 0.22) return "🌒 Waxing Crescent";
    if (phase < 0.28) return "🌓 First Quarter";
    if (phase < 0.47) return "🌔 Waxing Gibbous";
    if (phase < 0.53) return "🌕 Full Moon";
    if (phase < 0.72) return "🌖 Waning Gibbous";
    if (phase < 0.78) return "🌗 Last Quarter";
    return "🌘 Waning Crescent";
}

// Fetch location name (reverse geocoding) - using CORS-friendly alternative
async function getLocationName(lat, lon) {
    try {
        // Using bigdatacloud - free tier, CORS-friendly
        const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`;
        const response = await fetch(url);

        if (response.ok) {
            const data = await response.json();
            // Build location string from available data
            let location = [];
            if (data.city || data.locality) {
                location.push(data.city || data.locality);
            }
            if (data.principalSubdivision) location.push(data.principalSubdivision);
            if (data.countryName) location.push(data.countryName);

            return location.length > 0 ? location.join(', ') : 'Unknown Location';
        }
    } catch (error) {
        console.error('Geocoding error (CORS or network issue):', error);
        console.log('💡 Tip: For full functionality, run this page through a local web server');
    }
    // Fallback to coordinates if geocoding fails
    return `Lat: ${lat.toFixed(4)}°, Lon: ${lon.toFixed(4)}°`;
}

// Fetch weather data from Open-Meteo API
async function fetchWeatherData(lat, lon) {
    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&daily=sunrise,sunset&timezone=auto`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error('Weather API request failed');
        }

        const data = await response.json();
        const current = data.current;
        const daily = data.daily;

        // Get location name
        const locationName = await getLocationName(lat, lon);

        // Get moon phase
        const moonPhase = getMoonPhase(new Date());

        // Format sunrise/sunset times
        const sunrise = new Date(daily.sunrise[0]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const sunset = new Date(daily.sunset[0]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        // Display all data
        document.getElementById('data-content').innerHTML =
            `<strong>📍 Location:</strong> ${locationName}<br>
                <strong>🗺️ Coordinates:</strong> ${lat.toFixed(4)}°, ${lon.toFixed(4)}°<br><br>

                <strong>🌡️ Temperature:</strong> ${current.temperature_2m}°C<br>
                <strong>🤚 Feels Like:</strong> ${current.apparent_temperature}°C<br>
                <strong>💧 Humidity:</strong> ${current.relative_humidity_2m}%<br>
                <strong>💨 Wind Speed:</strong> ${current.wind_speed_10m} km/h<br>
                <strong>🌧️ Precipitation:</strong> ${current.precipitation} mm<br><br>

                <strong>🌅 Sunrise:</strong> ${sunrise}<br>
                <strong>🌇 Sunset:</strong> ${sunset}<br>
                <strong>🌙 Moon Phase:</strong> ${moonPhase}<br><br>

                <em>Updated: ${new Date(current.time).toLocaleString()}</em>`;

    } catch (error) {
        document.getElementById('data-content').innerHTML =
            'Failed to load weather data. Check console for details.';
        console.error('Error fetching weather:', error);
    }
}

// Get location and weather when page loads
getUserLocationAndWeather();

// Refresh every 5 minutes (300000 ms)
setInterval(getUserLocationAndWeather, 300000);

// ===== BIODIVERSITY MAP FUNCTIONS =====

let map; // Store map instance globally
let allOccurrences = []; // Store all species data
let markers = []; // Store all markers for filtering
let currentFilter = 'all'; // Current active filter
let minYear = 1900; // Minimum year filter

// Get taxonomic category for filtering
function getTaxonomicCategory(occ) {
    if (occ.class === 'Aves') return 'Aves';
    if (occ.class === 'Mammalia') return 'Mammalia';
    if (occ.class === 'Insecta') return 'Insecta';
    if (occ.kingdom === 'Plantae') return 'Plantae';
    return 'other';
}

// Calculate bounding box for 1km x 1km area around a point
function getBoundingBox(lat, lon, distanceKm = 0.5) {
    // Approximate degrees per km (varies by latitude)
    const latDegreePerKm = 1 / 111.32;
    const lonDegreePerKm = 1 / (111.32 * Math.cos(lat * Math.PI / 180));

    return {
        minLat: lat - (distanceKm * latDegreePerKm),
        maxLat: lat + (distanceKm * latDegreePerKm),
        minLon: lon - (distanceKm * lonDegreePerKm),
        maxLon: lon + (distanceKm * lonDegreePerKm)
    };
}

// Initialize Leaflet map
function initializeMap(lat, lon) {
    // Create map centered on user location
    map = L.map('map').setView([lat, lon], 15);

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors',
        maxZoom: 19
    }).addTo(map);

    // Add marker for user location
    L.marker([lat, lon])
        .addTo(map)
        .bindPopup('📍 Your Location')
        .openPopup();

    // Draw 1km x 1km box
    const bbox = getBoundingBox(lat, lon);
    const rectangle = L.rectangle([
        [bbox.minLat, bbox.minLon],
        [bbox.maxLat, bbox.maxLon]
    ], {
        color: '#4a7c2c',
        weight: 2,
        fillOpacity: 0.1
    }).addTo(map);

    // Fit map to show the box
    map.fitBounds(rectangle.getBounds());
}

// Display markers on map with filtering and temporal visualization
function displayMarkers(filter) {
    // Clear existing markers
    markers.forEach(marker => map.removeLayer(marker));
    markers = [];

    // Filter occurrences based on selected category AND year
    let filtered = allOccurrences;

    // Filter by taxonomic category
    if (filter !== 'all') {
        filtered = filtered.filter(occ => getTaxonomicCategory(occ) === filter);
    }

    // Filter by year (only show observations from minYear onwards)
    filtered = filtered.filter(occ => {
        if (!occ.year) return false; // Exclude observations without year data
        return occ.year >= minYear;
    });

    console.log(`Displaying ${filtered.length} markers for filter: ${filter}, year >= ${minYear}`);

    // Create markers for filtered occurrences
    let speciesSet = new Set();
    filtered.forEach(occ => {
        if (occ.decimalLatitude && occ.decimalLongitude) {
            const speciesName = occ.scientificName || occ.species || 'Unknown species';
            const commonName = occ.vernacularName || '';
            const category = getTaxonomicCategory(occ);

            speciesSet.add(speciesName);

            // Choose marker color based on taxonomic group
            let markerColor = 'white';  // Default for 'other'
            if (category === 'Aves') markerColor = 'blue';
            if (category === 'Mammalia') markerColor = 'red';
            if (category === 'Insecta') markerColor = 'orange';
            if (category === 'Plantae') markerColor = 'green';

            // Create custom icon
            const icon = L.divIcon({
                className: 'custom-marker',
                html: `<div style="background-color: ${markerColor}; width: 10px; height: 10px; border-radius: 50%; border: 2px solid white;"></div>`,
                iconSize: [10, 10]
            });

            const marker = L.marker([occ.decimalLatitude, occ.decimalLongitude], { icon })
                .addTo(map);

            // Create popup with species info
            let popupContent = `<strong>${speciesName}</strong>`;
            if (commonName) popupContent += `<br><em>${commonName}</em>`;
            if (occ.class || occ.kingdom) popupContent += `<br>Class: ${occ.class || occ.kingdom}`;
            if (occ.year) {
                const age = new Date().getFullYear() - occ.year;
                popupContent += `<br>Observed: ${occ.year} (${age} years ago)`;
            }

            marker.bindPopup(popupContent);

            // Store marker for filtering
            markers.push(marker);
        }
    });

    // Update species count
    document.getElementById('species-count').innerHTML =
        `Found <strong>${filtered.length}</strong> observations of <strong>${speciesSet.size}</strong> unique species`;
}

// Fetch GBIF occurrence data
async function fetchGBIFData(lat, lon) {
    try {
        document.getElementById('species-count').innerHTML = 'Loading species data...';

        const bbox = getBoundingBox(lat, lon);

        // GBIF occurrence search API - using geometry parameter for bounding box
        // Build WKT (Well-Known Text) polygon from bounding box
        const wkt = `POLYGON((${bbox.minLon} ${bbox.minLat},${bbox.maxLon} ${bbox.minLat},${bbox.maxLon} ${bbox.maxLat},${bbox.minLon} ${bbox.maxLat},${bbox.minLon} ${bbox.minLat}))`;

        const url = `https://api.gbif.org/v1/occurrence/search?geometry=${encodeURIComponent(wkt)}&limit=300&hasCoordinate=true`;

        console.log('GBIF API URL:', url);
        console.log('Bounding box:', bbox);

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error('GBIF API request failed');
        }

        const data = await response.json();
        console.log('GBIF Response:', data);
        console.log('Total results from API:', data.results.length);

        const occurrences = data.results;

        console.log('Raw occurrences before filtering:', occurrences.length);

        // Store all occurrences globally
        allOccurrences = occurrences;

        console.log('Total occurrences loaded:', allOccurrences.length);

        // Calculate year range from data
        const years = allOccurrences
            .filter(occ => occ.year)
            .map(occ => occ.year);

        if (years.length > 0) {
            const oldestYear = Math.min(...years);
            const newestYear = Math.max(...years);

            // Update slider range
            const slider = document.getElementById('year-slider');
            slider.min = oldestYear;
            slider.max = newestYear;
            slider.value = oldestYear;
            minYear = oldestYear;

            // Update display
            document.getElementById('year-range-display').textContent =
                `${oldestYear} - ${newestYear}`;
            document.getElementById('selected-year').textContent = oldestYear;

            console.log(`Year range: ${oldestYear} - ${newestYear}`);
        }

        // Display all markers initially
        displayMarkers('all');

    } catch (error) {
        document.getElementById('species-count').innerHTML =
            'Failed to load biodiversity data. Check console for details.';
        console.error('Error fetching GBIF data:', error);
    }
}

// Initialize map and fetch data when user location is obtained
function initializeBiodiversityMap() {
    if (!navigator.geolocation) {
        document.getElementById('species-count').innerHTML =
            'Geolocation not supported';
        return;
    }

    navigator.geolocation.getCurrentPosition(
        async (position) => {
            const lat = position.coords.latitude;
            const lon = position.coords.longitude;

            // Initialize map
            initializeMap(lat, lon);

            // Fetch and display GBIF data
            await fetchGBIFData(lat, lon);
        },
        (error) => {
            document.getElementById('species-count').innerHTML =
                'Unable to get location for biodiversity map';
            console.error('Geolocation error:', error);
        }
    );
}

// Start biodiversity map when page loads
initializeBiodiversityMap();

// Add filter button event listeners
document.querySelectorAll('.filter-btn').forEach(button => {
    button.addEventListener('click', function() {
        // Remove active class from all buttons
        document.querySelectorAll('.filter-btn').forEach(btn => btn.classList.remove('active'));

        // Add active class to clicked button
        this.classList.add('active');

        // Get filter value
        const filter = this.getAttribute('data-filter');

        // Update current filter
        currentFilter = filter;

        // Display filtered markers
        displayMarkers(filter);

        console.log('Filter changed to:', filter);
    });
});

// Add year slider event listener
const yearSlider = document.getElementById('year-slider');
yearSlider.addEventListener('input', function() {
    // Update minimum year
    minYear = parseInt(this.value);

    // Update display
    document.getElementById('selected-year').textContent = minYear;

    // Redisplay markers with new year filter
    displayMarkers(currentFilter);

    console.log('Year filter changed to:', minYear);
});