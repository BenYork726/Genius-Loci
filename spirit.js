// ===== SPIRIT COMMUNICATION INTEGRATION =====

// Backend API URL - will be updated when deployed to Render
// For local development, run Flask backend on port 5001
const API_BASE_URL = window.location.hostname === 'localhost'
    ? 'http://localhost:5001'
    : ''; // Same origin when deployed on Render

console.log('Spirit communication module loaded');
console.log('API URL:', API_BASE_URL);

// UI Elements
const communeBtn = document.getElementById('commune-btn');
const spiritStatus = document.getElementById('spirit-status');
const spiritResponse = document.getElementById('spirit-response');
const spiritMessage = document.getElementById('spirit-message');
const loadingBar = document.querySelector('.loading-bar');

// Get current user location
function getCurrentLocation() {
    return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
            reject(new Error('Geolocation not supported'));
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                resolve({
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude
                });
            },
            (error) => {
                reject(error);
            }
        );
    });
}

// Get current sensor readings from DOM (from BLE connection)
function getSensorData() {
    const tempElement = document.getElementById('temp-value');
    const humidityElement = document.getElementById('humidity-value');
    const pressureElement = document.getElementById('pressure-value');
    const gasElement = document.getElementById('gas-value');

    // Helper to parse value or return null if unavailable
    const parseValue = (element) => {
        const text = element.textContent.trim();
        if (text === '--' || text === '') return null;
        return parseFloat(text);
    };

    return {
        temperature: parseValue(tempElement),
        humidity: parseValue(humidityElement),
        pressure: parseValue(pressureElement),
        air_quality: parseValue(gasElement)
    };
}

// Get biodiversity data from script.js
function getBiodiversityData() {
    // allOccurrences is a global variable from script.js
    if (typeof allOccurrences === 'undefined' || !allOccurrences) {
        console.warn('No biodiversity data available yet');
        return {
            species: [],
            count: 0
        };
    }

    // Get unique species
    const speciesSet = new Set();
    const speciesList = [];

    allOccurrences.forEach(occ => {
        const scientificName = occ.scientificName || 'Unknown';

        if (!speciesSet.has(scientificName)) {
            speciesSet.add(scientificName);
            speciesList.push({
                scientificName: scientificName,
                vernacularName: occ.vernacularName || '',
                class: occ.class || occ.kingdom || 'Unknown',
                year: occ.year || null
            });
        }
    });

    // Determine dominant class
    const classCounts = {};
    allOccurrences.forEach(occ => {
        const className = occ.class || occ.kingdom || 'Unknown';
        classCounts[className] = (classCounts[className] || 0) + 1;
    });

    const dominantClass = Object.keys(classCounts).length > 0
        ? Object.keys(classCounts).reduce((a, b) => classCounts[a] > classCounts[b] ? a : b)
        : 'Unknown';

    return {
        species: speciesList,
        count: speciesList.length,
        dominant_class: dominantClass
    };
}

// Update status message
function setStatus(message, isError = false) {
    spiritStatus.textContent = message;
    spiritStatus.style.color = isError ? '#ff6b6b' : '#a3c293';
}

// Show loading state
function showLoading() {
    communeBtn.disabled = true;
    loadingBar.classList.add('active');
    spiritResponse.classList.remove('visible');
    setStatus('Communing with the spirit...');
}

// Hide loading state
function hideLoading() {
    communeBtn.disabled = false;
    loadingBar.classList.remove('active');
}

// Display spirit's message
function displaySpirit(message) {
    spiritMessage.textContent = message;
    spiritResponse.classList.add('visible');
    setStatus('The spirit has spoken');
}

// Call backend API
async function speakWithSpirit() {
    try {
        showLoading();

        // Gather all data
        console.log('Gathering location data...');
        const location = await getCurrentLocation();
        console.log('Location:', location);

        console.log('Gathering sensor data...');
        const sensors = getSensorData();
        console.log('Sensors:', sensors);

        console.log('Gathering biodiversity data...');
        const biodiversity = getBiodiversityData();
        console.log('Biodiversity:', biodiversity);

        // Build request payload
        const payload = {
            location: location,
            sensors: sensors,
            biodiversity: biodiversity
        };

        console.log('Sending to backend:', payload);

        // Call API
        const response = await fetch(`${API_BASE_URL}/api/speak`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || 'Failed to commune with spirit');
        }

        const data = await response.json();
        console.log('Spirit response:', data);

        // Display the spirit's message
        displaySpirit(data.message);

        // Log if spirit has history at this location
        if (data.has_history) {
            console.log('✨ The spirit remembers this place');
        } else {
            console.log('🌱 First communion at this location');
        }

    } catch (error) {
        console.error('Error communicating with spirit:', error);

        // Show user-friendly error
        let errorMessage = 'The spirit is silent...';

        if (error.message.includes('Failed to fetch')) {
            errorMessage = 'Cannot reach the spirit realm. Is the backend running?';
        } else if (error.message.includes('Geolocation')) {
            errorMessage = 'Location access required to commune with the spirit';
        } else {
            errorMessage = `Error: ${error.message}`;
        }

        setStatus(errorMessage, true);
        spiritResponse.classList.remove('visible');

    } finally {
        hideLoading();
    }
}

// Attach event listener to button
communeBtn.addEventListener('click', speakWithSpirit);

// Optional: Allow pressing Enter to commune (when button is focused)
communeBtn.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        speakWithSpirit();
    }
});

// Check if backend is reachable on page load
async function checkBackendHealth() {
    try {
        const response = await fetch(`${API_BASE_URL}/health`);
        if (response.ok) {
            const data = await response.json();
            console.log('✅ Backend health check:', data);
            setStatus('Ready to commune with the spirit');
        } else {
            throw new Error('Backend unhealthy');
        }
    } catch (error) {
        console.warn('⚠️ Backend not reachable:', error.message);
        setStatus('Spirit realm not yet awakened (start backend server)');
    }
}

// Run health check when page loads
setTimeout(checkBackendHealth, 1000); // Wait 1 second for page to fully load

console.log('Spirit communication ready! Click the button to commune.');
