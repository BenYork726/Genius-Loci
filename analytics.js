// ===== ANALYTICS MODULE FOR GENIUS LOCI =====

console.log('Analytics module loaded');

// Backend API URL
const ANALYTICS_API_URL = window.location.hostname === 'localhost'
    ? 'http://localhost:5001'
    : '';

// Global variables
let currentLocationId = null;
let analyticsChart = null;
let iaqChart = null;

// ===== INITIALIZATION =====

function initializeAnalytics() {
    console.log('Initializing analytics module...');

    // Set up toggle buttons
    setupToggleButtons();

    // Set up refresh button
    const refreshBtn = document.getElementById('refresh-analytics-btn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', refreshAnalytics);
    }

    // Set up time range selector
    const timeRangeSelect = document.getElementById('analytics-timerange');
    if (timeRangeSelect) {
        timeRangeSelect.addEventListener('change', refreshAnalytics);
    }

    console.log('Analytics module initialized');
}

// Initialize immediately if DOM is ready, otherwise wait
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeAnalytics);
} else {
    // DOM is already ready, initialize now
    initializeAnalytics();
}

// ===== TOGGLE FUNCTIONALITY =====

function setupToggleButtons() {
    const artisticBtn = document.getElementById('artistic-toggle');
    const analyticalBtn = document.getElementById('analytical-toggle');

    if (artisticBtn) {
        artisticBtn.addEventListener('click', () => switchMode('artistic'));
    }

    if (analyticalBtn) {
        analyticalBtn.addEventListener('click', () => switchMode('analytical'));
    }
}

function switchMode(mode) {
    console.log(`Switching to ${mode} mode`);

    const artisticBtn = document.getElementById('artistic-toggle');
    const analyticalBtn = document.getElementById('analytical-toggle');
    const spiritSection = document.getElementById('spirit-section');
    const analyticsSection = document.getElementById('analytics-section');

    if (mode === 'artistic') {
        // Show artistic mode
        artisticBtn.classList.add('active');
        analyticalBtn.classList.remove('active');
        spiritSection.style.display = 'block';
        analyticsSection.style.display = 'none';

    } else if (mode === 'analytical') {
        // Show analytical mode
        artisticBtn.classList.remove('active');
        analyticalBtn.classList.add('active');
        spiritSection.style.display = 'none';
        analyticsSection.style.display = 'block';

        // Load analytics if we have location
        if (currentLocationId) {
            loadAnalytics(currentLocationId);
        } else {
            // Try to get location and load analytics
            loadAnalyticsForCurrentLocation();
        }
    }
}

// ===== ANALYTICS LOADING =====

async function loadAnalyticsForCurrentLocation() {
    try {
        // Get current location
        const location = await getCurrentLocation();

        // Hash location to get ID (same logic as backend)
        currentLocationId = await getLocationId(location);

        // Load analytics
        await loadAnalytics(currentLocationId);

    } catch (error) {
        console.error('Error loading analytics:', error);
        showAnalyticsError('Could not load analytics. Please ensure location access is enabled.');
    }
}

async function loadAnalytics(locationId) {
    console.log(`Loading analytics for location ${locationId}`);

    // Show loading state
    showAnalyticsLoading(true);

    try {
        // Get selected time range
        const days = document.getElementById('analytics-timerange').value;

        // Fetch analytics data
        const response = await fetch(`${ANALYTICS_API_URL}/api/analytics/${locationId}?days=${days}`);

        if (!response.ok) {
            throw new Error(`API returned ${response.status}`);
        }

        const data = await response.json();
        console.log('Analytics data received:', data);

        // Render visualizations
        renderAnalytics(data);

    } catch (error) {
        console.error('Error fetching analytics:', error);
        showAnalyticsError('Failed to load analytics data. Please try again.');
    } finally {
        showAnalyticsLoading(false);
    }
}

async function refreshAnalytics() {
    if (currentLocationId) {
        await loadAnalytics(currentLocationId);
    } else {
        await loadAnalyticsForCurrentLocation();
    }
}

// ===== RENDERING FUNCTIONS =====

function renderAnalytics(data) {
    // Render time series chart
    renderTimeSeriesChart(data.environmental);

    // Render IAQ vs WHO chart
    renderIAQChart(data.environmental);

    // Render statistics table
    renderStatisticsTable(data.environmental);

    // Render biodiversity summary
    renderBiodiversitySummary(data.biodiversity);
}

function renderTimeSeriesChart(envData) {
    if (envData.error || !envData.time_series || envData.time_series.length === 0) {
        document.getElementById('env-timeseries-chart').parentElement.innerHTML =
            '<p style="color: #a3c293; text-align: center; padding: 20px;">No environmental data available for this location yet. Visit a location and click "Speak with the Spirit" to collect data.</p>';
        return;
    }

    const ctx = document.getElementById('env-timeseries-chart');

    // Destroy existing chart if it exists
    if (analyticsChart) {
        analyticsChart.destroy();
    }

    // Prepare data
    const labels = envData.time_series.map(d => new Date(d.timestamp));
    const temperatures = envData.time_series.map(d => d.temperature);
    const humidities = envData.time_series.map(d => d.humidity);

    // Create chart
    analyticsChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Temperature (°C)',
                    data: temperatures,
                    borderColor: '#ff6384',
                    backgroundColor: 'rgba(255, 99, 132, 0.1)',
                    yAxisID: 'y-temp',
                    tension: 0.3,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    spanGaps: true  // Skip null values
                },
                {
                    label: 'Humidity (%)',
                    data: humidities,
                    borderColor: '#36a2eb',
                    backgroundColor: 'rgba(54, 162, 235, 0.1)',
                    yAxisID: 'y-humidity',
                    tension: 0.3,
                    pointRadius: 4,
                    pointHoverRadius: 6,
                    spanGaps: true  // Skip null values
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    labels: {
                        color: '#e0e0e0',
                        font: {
                            family: 'monospace',
                            size: 12
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#a3c293',
                    bodyColor: '#e0e0e0',
                    borderColor: '#4a7c2c',
                    borderWidth: 1,
                    callbacks: {
                        afterBody: function(context) {
                            // Add IAQ info to tooltip if available
                            const dataIndex = context[0].dataIndex;
                            const dataPoint = envData.time_series[dataIndex];

                            if (dataPoint && dataPoint.iaq) {
                                return [
                                    '',
                                    `Air Quality Index: ${dataPoint.iaq}`,
                                    `Status: ${dataPoint.iaq_category}`
                                ];
                            }
                            return [];
                        }
                    }
                }
            },
            scales: {
                x: {
                    type: 'time',
                    time: {
                        unit: 'day',
                        displayFormats: {
                            day: 'MMM dd'
                        }
                    },
                    title: {
                        display: true,
                        text: 'Date',
                        color: '#a3c293',
                        font: {
                            family: 'monospace',
                            size: 12
                        }
                    },
                    ticks: {
                        color: '#e0e0e0'
                    },
                    grid: {
                        color: 'rgba(163, 194, 147, 0.1)'
                    }
                },
                'y-temp': {
                    type: 'linear',
                    position: 'left',
                    title: {
                        display: true,
                        text: 'Temperature (°C)',
                        color: '#ff6384',
                        font: {
                            family: 'monospace',
                            size: 12
                        }
                    },
                    ticks: {
                        color: '#e0e0e0'
                    },
                    grid: {
                        color: 'rgba(163, 194, 147, 0.1)'
                    }
                },
                'y-humidity': {
                    type: 'linear',
                    position: 'right',
                    title: {
                        display: true,
                        text: 'Humidity (%)',
                        color: '#36a2eb',
                        font: {
                            family: 'monospace',
                            size: 12
                        }
                    },
                    ticks: {
                        color: '#e0e0e0'
                    },
                    grid: {
                        drawOnChartArea: false,
                        color: 'rgba(163, 194, 147, 0.1)'
                    }
                }
            }
        }
    });
}

function renderIAQChart(envData) {
    const canvas = document.getElementById('iaq-chart');

    if (envData.error || !envData.time_series || envData.time_series.length === 0) {
        canvas.parentElement.innerHTML =
            '<p style="color: #a3c293; text-align: center; padding: 20px;">No air quality data available for this location yet.</p>';
        return;
    }

    // Filter time series to only entries with IAQ data
    const iaqData = envData.time_series.filter(d => d.iaq !== undefined && d.iaq !== null);

    if (iaqData.length === 0) {
        canvas.parentElement.innerHTML =
            '<p style="color: #a3c293; text-align: center; padding: 20px;">No air quality measurements available. Connect BME680 sensor to collect data.</p>';
        return;
    }

    // Destroy existing chart if it exists
    if (iaqChart) {
        iaqChart.destroy();
    }

    const labels = iaqData.map(d => new Date(d.timestamp));
    const iaqValues = iaqData.map(d => d.iaq);

    // Create background zone datasets (using area charts)
    const backgroundZones = [
        {
            label: '🟢 Safe (WHO Guideline)',
            data: labels.map(() => 100),
            borderColor: 'rgba(76, 175, 80, 0.5)',
            backgroundColor: 'rgba(76, 175, 80, 0.1)',
            fill: 'origin',
            pointRadius: 0,
            borderWidth: 1,
            borderDash: [5, 5]
        },
        {
            label: '🟡 Moderate',
            data: labels.map(() => 150),
            borderColor: 'rgba(255, 193, 7, 0.5)',
            backgroundColor: 'rgba(255, 193, 7, 0.05)',
            fill: '-1',
            pointRadius: 0,
            borderWidth: 1,
            borderDash: [5, 5]
        },
        {
            label: '🟠 Unhealthy',
            data: labels.map(() => 250),
            borderColor: 'rgba(255, 87, 34, 0.5)',
            backgroundColor: 'rgba(255, 87, 34, 0.05)',
            fill: '-1',
            pointRadius: 0,
            borderWidth: 1,
            borderDash: [5, 5]
        }
    ];

    iaqChart = new Chart(canvas, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                ...backgroundZones,
                {
                    label: 'Your Air Quality',
                    data: iaqValues,
                    borderColor: '#00bcd4',
                    backgroundColor: 'rgba(0, 188, 212, 0.2)',
                    tension: 0.3,
                    pointRadius: 5,
                    pointHoverRadius: 7,
                    borderWidth: 3,
                    fill: false,
                    order: 0 // Draw on top
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            interaction: {
                mode: 'index',
                intersect: false,
            },
            plugins: {
                legend: {
                    labels: {
                        color: '#e0e0e0',
                        font: {
                            family: 'monospace',
                            size: 12
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    titleColor: '#a3c293',
                    bodyColor: '#e0e0e0',
                    borderColor: '#4a7c2c',
                    borderWidth: 1,
                    callbacks: {
                        label: function(context) {
                            const iaq = context.parsed.y;
                            let category = '';

                            if (iaq <= 100) category = '🟢 Safe';
                            else if (iaq <= 150) category = '🟡 Moderate';
                            else if (iaq <= 250) category = '🟠 Unhealthy';
                            else category = '🔴 Hazardous';

                            return [
                                `IAQ: ${iaq}`,
                                `Status: ${category}`
                            ];
                        },
                        afterBody: function(context) {
                            const iaq = context[0].parsed.y;

                            if (iaq <= 100) {
                                return ['', '✓ Within WHO safe guidelines'];
                            } else if (iaq <= 150) {
                                return ['', '⚠ Above WHO safe limit', 'Consider improving ventilation'];
                            } else if (iaq <= 250) {
                                return ['', '⚠ Unhealthy air quality', 'Increase ventilation immediately'];
                            } else {
                                return ['', '🚨 Hazardous conditions', 'Evacuate or seek fresh air'];
                            }
                        }
                    }
                }
            },
            scales: {
                x: {
                    type: 'time',
                    time: {
                        unit: 'day',
                        displayFormats: {
                            day: 'MMM dd'
                        }
                    },
                    title: {
                        display: true,
                        text: 'Date',
                        color: '#a3c293',
                        font: {
                            family: 'monospace',
                            size: 12
                        }
                    },
                    ticks: {
                        color: '#e0e0e0'
                    },
                    grid: {
                        color: 'rgba(163, 194, 147, 0.1)'
                    }
                },
                y: {
                    beginAtZero: true,
                    max: 500,
                    title: {
                        display: true,
                        text: 'Indoor Air Quality Index (IAQ)',
                        color: '#00bcd4',
                        font: {
                            family: 'monospace',
                            size: 12
                        }
                    },
                    ticks: {
                        color: '#e0e0e0',
                        callback: function(value) {
                            if (value === 0) return '0 - Excellent';
                            if (value === 100) return '100 - Safe Limit';
                            if (value === 150) return '150 - Unhealthy';
                            if (value === 250) return '250 - Hazardous';
                            if (value === 500) return '500 - Extreme';
                            return value;
                        }
                    },
                    grid: {
                        color: function(context) {
                            // Highlight WHO threshold lines
                            if (context.tick.value === 100 || context.tick.value === 150) {
                                return 'rgba(255, 193, 7, 0.3)';
                            }
                            return 'rgba(163, 194, 147, 0.1)';
                        }
                    }
                }
            }
        }
    });
}

function renderStatisticsTable(envData) {
    const tbody = document.getElementById('statistics-table-body');

    if (envData.error || !envData.statistics) {
        tbody.innerHTML = '<tr><td colspan="5" style="text-align: center;">No data available</td></tr>';
        return;
    }

    tbody.innerHTML = '';

    // Render each metric
    const stats = envData.statistics;

    Object.keys(stats).forEach(metric => {
        const data = stats[metric];
        const row = tbody.insertRow();

        // Metric name
        const nameCell = row.insertCell(0);
        let metricName = metric.charAt(0).toUpperCase() + metric.slice(1).replace('_', ' ');

        // Special handling for air quality - show IAQ info
        if (metric === 'air_quality' && data.iaq) {
            metricName = `${metricName} (IAQ)`;
            nameCell.innerHTML = `${metricName}<br><small style="color: ${data.iaq.color};">${data.iaq.emoji} ${data.iaq.category}</small>`;
        } else {
            nameCell.textContent = metricName;
        }

        // Mean - show IAQ value for air quality
        const meanCell = row.insertCell(1);
        if (metric === 'air_quality' && data.iaq) {
            meanCell.innerHTML = `${data.mean} ${data.unit}<br><small>(IAQ: ${data.iaq.mean})</small>`;
        } else {
            meanCell.textContent = `${data.mean} ${data.unit}`;
        }

        // Min
        const minCell = row.insertCell(2);
        minCell.textContent = `${data.min} ${data.unit}`;

        // Max
        const maxCell = row.insertCell(3);
        maxCell.textContent = `${data.max} ${data.unit}`;

        // Std Dev
        const stdCell = row.insertCell(4);
        stdCell.textContent = `${data.std} ${data.unit}`;
    });
}

function renderBiodiversitySummary(bioData) {
    const container = document.getElementById('biodiversity-summary');

    if (bioData.error || bioData.total_observations === 0) {
        container.innerHTML = '<p>No biodiversity data available for this location yet.</p>';
        return;
    }

    let html = `
        <p><strong>Total Observations:</strong> ${bioData.total_observations}</p>
        <p><strong>Species Count Range:</strong> ${bioData.species_count.min} - ${bioData.species_count.max} species</p>
        <p><strong>Average Species Count:</strong> ${bioData.species_count.mean} species</p>
        <p><strong>Dominant Class:</strong> ${bioData.dominant_class}</p>
    `;

    if (bioData.class_distribution && Object.keys(bioData.class_distribution).length > 0) {
        html += '<p><strong>Class Distribution:</strong></p><ul>';
        Object.entries(bioData.class_distribution).forEach(([className, count]) => {
            html += `<li>${className}: ${count} observations</li>`;
        });
        html += '</ul>';
    }

    container.innerHTML = html;
}

// ===== HELPER FUNCTIONS =====

function showAnalyticsLoading(show) {
    const loading = document.getElementById('analytics-loading');
    const content = document.getElementById('analytics-content');

    if (show) {
        loading.style.display = 'block';
        content.style.display = 'none';
    } else {
        loading.style.display = 'none';
        content.style.display = 'block';
    }
}

function showAnalyticsError(message) {
    const content = document.getElementById('analytics-content');
    content.innerHTML = `
        <div style="text-align: center; padding: 30px; color: #ff6b6b;">
            <p><strong>Error:</strong> ${message}</p>
        </div>
    `;
}

async function getCurrentLocation() {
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

async function getLocationId(location) {
    // Call backend to get/create location ID
    try {
        const response = await fetch(`${ANALYTICS_API_URL}/api/speak`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                location: location,
                sensors: {},
                biodiversity: {}
            })
        });

        if (response.ok) {
            const data = await response.json();
            return data.location_id || 1;
        }
        return 1; // Fallback
    } catch (error) {
        console.error('Error getting location ID:', error);
        return 1; // Fallback
    }
}

console.log('Analytics functions ready');
