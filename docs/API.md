# API Reference - Genius Loci

Complete documentation of all REST API endpoints exposed by the Genius Loci backend.

---

## Base URL

**Local Development:**
```
http://localhost:5001
```

**Production (Render.com):**
```
https://genius-loci.onrender.com/
```

---

## Endpoints Overview

| Endpoint | Method | Description | Auth Required |
|----------|--------|-------------|---------------|
| `/health` | GET | Health check | No |
| `/api/speak` | POST | Submit reading, get AI observation | No |
| `/api/history/<location_id>` | GET | Historical observations | No |
| `/api/analytics/<location_id>` | GET | Statistical analysis | No |

---

## Authentication

**Current:** None (public demo)

**Future:** JWT token authentication
```http
Authorization: Bearer <token>
```

---

## Endpoints

### 1. Health Check

Check if the backend service is running.

**Endpoint:**
```http
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2025-12-09T14:30:00.123456",
  "service": "genius-loci-backend"
}
```

**Status Codes:**
- `200 OK` - Service is healthy
- `500 Internal Server Error` - Service is down

**Example:**
```bash
curl http://localhost:5001/health
```

---

### 2. Speak with Spirit

Submit sensor reading with location and biodiversity data, receive AI-generated environmental observation.

**Endpoint:**
```http
POST /api/speak
```

**Request Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "location": {
    "latitude": 51.4988,
    "longitude": -0.1749
  },
  "sensors": {
    "temperature": 22.5,
    "humidity": 48.0,
    "pressure": 1013.25,
    "air_quality": 127.4
  },
  "biodiversity": {
    "species": [
      {
        "scientificName": "Parus major",
        "commonName": "Great Tit",
        "class": "Aves",
        "observedOn": "2025-12-09"
      },
      {
        "scientificName": "Quercus robur",
        "commonName": "English Oak",
        "class": "Plantae",
        "observedOn": "2025-12-08"
      }
    ],
    "count": 15,
    "dominant_class": "Aves"
  }
}
```

**Field Descriptions:**

| Field | Type | Required | Description | Validation |
|-------|------|----------|-------------|------------|
| `location.latitude` | float | ✅ Yes | GPS latitude | -90 to 90 |
| `location.longitude` | float | ✅ Yes | GPS longitude | -180 to 180 |
| `sensors.temperature` | float | ⚠️ Optional | Temperature in °C | -50 to 100 |
| `sensors.humidity` | float | ⚠️ Optional | Relative humidity in % | 0 to 100 |
| `sensors.pressure` | float | ⚠️ Optional | Atmospheric pressure in hPa | 800 to 1200 |
| `sensors.air_quality` | float | ⚠️ Optional | Gas resistance in kΩ | 0 to 500 |
| `biodiversity.species` | array | ⚠️ Optional | Array of species objects | Max 100 species |
| `biodiversity.count` | integer | ⚠️ Optional | Total species count | >= 0 |
| `biodiversity.dominant_class` | string | ⚠️ Optional | Most common taxonomic class | Any string |

**Response:**
```json
{
  "message": "The air feels crisp and alive today, with temperature hovering at a comfortable 22.5°C and humidity at 48%—ideal conditions for both human comfort and the thriving ecosystem around you. The gas resistance reading of 127.4 kΩ indicates excellent indoor air quality, suggesting good ventilation and minimal pollutants. The presence of 15 species in your vicinity, dominated by birds like the Great Tit, speaks to a healthy local biodiversity that benefits from the clean air.",
  "timestamp": "2025-12-09T14:30:15.789012",
  "location_id": 42,
  "has_history": true
}
```

**Response Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `message` | string | AI-generated environmental observation (200-500 words) |
| `timestamp` | string | ISO 8601 timestamp of response generation |
| `location_id` | integer | Database ID for this location (for history queries) |
| `has_history` | boolean | Whether historical data exists for trend analysis |

**Status Codes:**
- `200 OK` - Successful observation generated
- `400 Bad Request` - Missing or invalid parameters
- `500 Internal Server Error` - Server error (database, API failure)

**Example:**
```bash
curl -X POST http://localhost:5001/api/speak \
  -H "Content-Type: application/json" \
  -d '{
    "location": {"latitude": 51.4988, "longitude": -0.1749},
    "sensors": {"temperature": 22.5, "humidity": 48.0, "pressure": 1013.25, "air_quality": 127.4},
    "biodiversity": {"species": [], "count": 15}
  }'
```

**Error Response:**
```json
{
  "error": "Location (latitude, longitude) required",
  "details": "Missing required field: latitude"
}
```

---

### 3. Historical Observations

Retrieve past AI-generated observations for a specific location.

**Endpoint:**
```http
GET /api/history/<location_id>
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `location_id` | integer | Location ID from `/api/speak` response |

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `days` | integer | 30 | Number of days to look back (1-365) |

**Response:**
```json
{
  "location_id": 42,
  "days": 30,
  "observations": [
    {
      "observation": "The air feels crisp and alive today...",
      "timestamp": "2025-12-09T14:30:15.789012",
      "context_snapshot": {
        "sensors": {
          "temperature": 22.5,
          "humidity": 48.0,
          "pressure": 1013.25,
          "air_quality": 127.4
        },
        "biodiversity": {
          "species_count": 15,
          "dominant_class": "Aves"
        },
        "trends": {
          "temperature_trend": "stable",
          "humidity_trend": "falling",
          "air_quality_trend": "rising"
        }
      }
    },
    {
      "observation": "A shift in the atmosphere...",
      "timestamp": "2025-12-08T16:45:32.123456",
      "context_snapshot": { ... }
    }
  ]
}
```

**Response Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `observations` | array | Array of observation objects (most recent first) |
| `observations[].observation` | string | AI-generated text |
| `observations[].timestamp` | string | ISO 8601 timestamp |
| `observations[].context_snapshot` | object | Environmental context at time of observation |

**Status Codes:**
- `200 OK` - Success (may return empty array if no history)
- `400 Bad Request` - Invalid location_id or days parameter
- `500 Internal Server Error` - Database error

---

### 4. Analytics

Retrieve statistical analysis and time-series data for a location.

**Endpoint:**
```http
GET /api/analytics/<location_id>
```

**Path Parameters:**

| Parameter | Type | Description |
|-----------|------|-------------|
| `location_id` | integer | Location ID from `/api/speak` response |

**Query Parameters:**

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `days` | integer | 30 | Number of days to analyze (1-365) |

**Response:**
```json
{
  "location_id": 42,
  "period_days": 30,
  "environmental": {
    "total_visits": 242,
    "date_range": {
      "start": "2025-11-18T10:15:00Z",
      "end": "2025-12-09T14:30:15Z"
    },
    "statistics": {
      "temperature": {
        "mean": 22.3,
        "median": 22.1,
        "min": 18.5,
        "max": 26.8,
        "std": 2.1,
        "unit": "°C"
      },
      "humidity": {
        "mean": 48.2,
        "median": 47.5,
        "min": 35.0,
        "max": 62.0,
        "std": 6.3,
        "unit": "%"
      },
      "pressure": {
        "mean": 1013.2,
        "median": 1013.0,
        "min": 1005.8,
        "max": 1020.5,
        "std": 3.8,
        "unit": "hPa"
      },
      "air_quality": {
        "mean": 127.4,
        "median": 125.0,
        "min": 11.1,
        "max": 204.2,
        "std": 45.2,
        "unit": "kΩ",
        "iaq": {
          "mean": 95,
          "category": "Good",
          "emoji": "🟡",
          "color": "#8BC34A",
          "description": "Air quality is good. Suitable for everyone."
        }
      }
    },
    "time_series": [
      {
        "timestamp": "2025-11-18T10:15:00Z",
        "temperature": 21.2,
        "humidity": 52.0,
        "pressure": 1015.3,
        "air_quality": 135.7,
        "iaq": 85,
        "iaq_category": "Good"
      },
      // ... 241 more readings
    ]
  },
  "biodiversity": {
    "total_observations": 18,
    "species_count": {
      "mean": 12.5,
      "min": 5,
      "max": 24
    },
    "class_distribution": {
      "Aves": 12,
      "Plantae": 4,
      "Insecta": 2
    },
    "dominant_class": "Aves"
  },
  "generated_at": "2025-12-09T14:30:20.456789"
}
```

**Response Fields:**

| Field | Type | Description |
|-------|------|-------------|
| `environmental.total_visits` | integer | Number of readings in period |
| `environmental.statistics` | object | Statistical moments for each sensor |
| `environmental.statistics.*.mean` | float | Arithmetic mean |
| `environmental.statistics.*.median` | float | Median value |
| `environmental.statistics.*.min` | float | Minimum value |
| `environmental.statistics.*.max` | float | Maximum value |
| `environmental.statistics.*.std` | float | Standard deviation |
| `environmental.statistics.air_quality.iaq` | object | Indoor Air Quality index (0-500 scale) |
| `environmental.time_series` | array | All readings with timestamps (for charting) |
| `biodiversity.class_distribution` | object | Count of observations by taxonomic class |

**Status Codes:**
- `200 OK` - Success
- `400 Bad Request` - Invalid parameters
- `404 Not Found` - No data for location_id
- `500 Internal Server Error` - Database error

**Example:**
```bash
# Get analytics for location 42, last 7 days
curl http://localhost:5001/api/analytics/42?days=7
```

**Error Response (No Data):**
```json
{
  "environmental": {
    "error": "No data available for this location",
    "location_id": 99
  },
  "biodiversity": {
    "error": "No biodiversity data available",
    "location_id": 99,
    "total_observations": 0
  }
}
```

---

## Rate Limiting

**Current:** None

**Planned:**
- 60 requests per minute per IP
- 1000 requests per day per user (with authentication)
- Burst allowance: 10 requests

**Rate Limit Headers (Future):**
```
X-RateLimit-Limit: 60
X-RateLimit-Remaining: 42
X-RateLimit-Reset: 1670598000
```

---

## Error Handling

All endpoints return consistent error format:

```json
{
  "error": "Human-readable error message",
  "details": "Additional technical details (optional)"
}
```

**Common HTTP Status Codes:**

| Code | Meaning | Cause |
|------|---------|-------|
| 200 | OK | Request successful |
| 400 | Bad Request | Invalid parameters, missing required fields |
| 404 | Not Found | Resource not found (invalid location_id) |
| 500 | Internal Server Error | Database error, external API failure |
| 503 | Service Unavailable | Database connection failed |

---

## Data Types Reference

### IAQ (Indoor Air Quality) Scale

Gas resistance (kΩ) → IAQ index (0-500):

| Gas Resistance | IAQ Range | Category | Color | Emoji |
|----------------|-----------|----------|-------|-------|
| >130 kΩ | 0-50 | Excellent | #4CAF50 | 🟢 |
| 130-170 kΩ | 51-100 | Good | #8BC34A | 🟡 |
| 100-130 kΩ | 101-150 | Lightly Polluted | #FFC107 | 🟡 |
| 50-100 kΩ | 151-200 | Moderately Polluted | #FF9800 | 🟠 |
| 25-50 kΩ | 201-250 | Heavily Polluted | #FF5722 | 🟠 |
| 10-25 kΩ | 251-350 | Severely Polluted | #F44336 | 🔴 |
| <10 kΩ | 351-500 | Extremely Polluted | #B71C1C | 🔴 |

### Trend Detection

Values: `"rising"`, `"stable"`, `"falling"`, `"unknown"`

Algorithm:
```python
recent_avg = mean(last_50%_of_readings)
older_avg = mean(first_50%_of_readings)
diff = recent_avg - older_avg

if abs(diff) < 0.5:
    return "stable"
elif diff > 0:
    return "rising"
else:
    return "falling"
```

---

## Example Workflows

### Workflow 1: Initial Reading

```bash
# 1. Submit first reading
curl -X POST http://localhost:5001/api/speak \
  -H "Content-Type: application/json" \
  -d '{
    "location": {"latitude": 51.4988, "longitude": -0.1749},
    "sensors": {"temperature": 22.5, "humidity": 48.0, "air_quality": 127.4}
  }'

# Response includes location_id: 42

# 2. Check analytics (will be minimal with 1 reading)
curl http://localhost:5001/api/analytics/42?days=7
```

### Workflow 2: Monitoring Over Time

```bash
# Collect readings every few hours for a week...

# Then analyze trends
curl http://localhost:5001/api/analytics/42?days=7 | jq '.environmental.statistics.air_quality.iaq'

# View historical AI observations
curl http://localhost:5001/api/history/42?days=7 | jq '.observations[].observation'
```

### Workflow 3: Multi-Location Comparison

```bash
# Location 1 (home)
curl http://localhost:5001/api/analytics/42 > home.json

# Location 2 (office)
curl http://localhost:5001/api/analytics/17 > office.json

# Compare air quality
jq '.environmental.statistics.air_quality.iaq.mean' home.json
jq '.environmental.statistics.air_quality.iaq.mean' office.json
```

---

## WebSocket Support (Future)

**Planned:** Real-time updates for live monitoring

```javascript
const ws = new WebSocket('ws://localhost:5001/ws/live/<location_id>');

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
  console.log('New reading:', data);
  // Update charts in real-time
};
```

---

## SDK Examples

### JavaScript (Browser)

```javascript
class GeniusLociClient {
  constructor(baseURL = 'http://localhost:5001') {
    this.baseURL = baseURL;
  }

  async speak(location, sensors, biodiversity = {}) {
    const response = await fetch(`${this.baseURL}/api/speak`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({location, sensors, biodiversity})
    });
    return response.json();
  }

  async getAnalytics(locationId, days = 30) {
    const response = await fetch(
      `${this.baseURL}/api/analytics/${locationId}?days=${days}`
    );
    return response.json();
  }

  async getHistory(locationId, days = 30) {
    const response = await fetch(
      `${this.baseURL}/api/history/${locationId}?days=${days}`
    );
    return response.json();
  }
}

// Usage
const client = new GeniusLociClient();
const result = await client.speak(
  {latitude: 51.4988, longitude: -0.1749},
  {temperature: 22.5, humidity: 48.0, air_quality: 127.4}
);
console.log(result.message);
```

### Python

```python
import requests

class GeniusLociClient:
    def __init__(self, base_url='http://localhost:5001'):
        self.base_url = base_url

    def speak(self, location, sensors, biodiversity=None):
        payload = {
            'location': location,
            'sensors': sensors,
            'biodiversity': biodiversity or {}
        }
        response = requests.post(f'{self.base_url}/api/speak', json=payload)
        return response.json()

    def get_analytics(self, location_id, days=30):
        response = requests.get(
            f'{self.base_url}/api/analytics/{location_id}',
            params={'days': days}
        )
        return response.json()

# Usage
client = GeniusLociClient()
result = client.speak(
    location={'latitude': 51.4988, 'longitude': -0.1749},
    sensors={'temperature': 22.5, 'humidity': 48.0, 'air_quality': 127.4}
)
print(result['message'])
```

---

**Copyright © 2025 [Your Name]. All Rights Reserved.**
