# System Architecture - Genius Loci

Comprehensive documentation of the Genius Loci system design, data flow, and technical implementation.

---

## Table of Contents

1. [Overview](#overview)
2. [Five-Tier Architecture](#five-tier-architecture)
3. [Data Flow](#data-flow)
4. [Component Details](#component-details)
5. [Security Architecture](#security-architecture)
6. [Database Schema](#database-schema)
7. [Communication Protocols](#communication-protocols)
8. [Scalability Considerations](#scalability-considerations)

---

## Overview

Genius Loci implements a **five-tier IoT architecture** that balances edge processing (real-time local feedback) with cloud capabilities (AI synthesis, historical analysis). The system processes data from multiple heterogeneous sources and fuses them into meaningful environmental observations.

### Design Principles

- **Edge Intelligence**: Local emotion engine runs on ESP32 for immediate feedback
- **Security by Design**: BLE Security Mode 1 Level 4 with encrypted connections
- **Privacy First**: Location fuzzing + hashing, no PII storage
- **Scalability**: Stateless REST API enables horizontal scaling
- **Data Fusion**: Multi-modal integration (environmental, geospatial, biological, AI)

---

## Five-Tier Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        TIER 5: DATA                             │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │           PostgreSQL Database (Time-Series)              │  │
│  │  • locations (id, location_hash, coordinates)            │  │
│  │  • environmental_readings (temp, humidity, pressure, gas)│  │
│  │  • biodiversity_snapshots (species_data JSONB)           │  │
│  │  • spirit_observations (AI observations)                 │  │
│  │  Indexes: timestamp, location_id (btree)                 │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────────┘
                             │ SQL Queries
┌────────────────────────────┴────────────────────────────────────┐
│                    TIER 4: APPLICATION                          │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                  Flask Backend (Python)                   │  │
│  │  ┌────────────┬─────────────┬──────────────┬──────────┐  │  │
│  │  │ app.py     │ analytics.py│ air_quality  │ database │  │  │
│  │  │ REST API   │ NumPy stats │ IAQ 0-500    │ pg conn  │  │  │
│  │  └────────────┴─────────────┴──────────────┴──────────┘  │  │
│  │                                                            │  │
│  │  External APIs:                                           │  │
│  │  • Claude AI (Anthropic) - Environmental observations     │  │
│  │  • iNaturalist - Biodiversity data (5km radius)           │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTPS REST
                             │ POST /api/speak
                             │ GET /api/analytics
┌────────────────────────────┴────────────────────────────────────┐
│                     TIER 3: CLIENT                              │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              Web Application (JavaScript)                 │  │
│  │  ┌────────────┬─────────────┬──────────────┬──────────┐  │  │
│  │  │ script.js  │ ble.js      │ analytics.js │ spirit.js│  │  │
│  │  │ Main logic │ Web Bluetooth│ Chart.js viz │ AI mode  │  │  │
│  │  └────────────┴─────────────┴──────────────┴──────────┘  │  │
│  │                                                            │  │
│  │  Browser APIs:                                            │  │
│  │  • Web Bluetooth API - BLE GATT communication             │  │
│  │  • Geolocation API - GPS coordinates                      │  │
│  │  • Fetch API - HTTP REST calls                            │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────────┘
                             │ BLE GATT (Encrypted)
                             │ 4 Characteristics (2s updates)
┌────────────────────────────┴────────────────────────────────────┐
│                      TIER 2: EDGE                               │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │           ESP32-S3 Firmware (Arduino C++)                 │  │
│  │  ┌──────────────────┬───────────────────────────────┐    │  │
│  │  │ BLE GATT Server  │ Emotion Engine                │    │  │
│  │  │ • 4 chars        │ • 6 states (CONTENT, ALERT...)│    │  │
│  │  │ • Notify every 2s│ • Gas >50kΩ = good            │    │  │
│  │  │ • Passkey auth   │ • Rapid Δ = ALERT             │    │  │
│  │  │ • AES-128 encrypt│ • Gas <10kΩ = OVERWHELMED     │    │  │
│  │  └──────────────────┴───────────────────────────────┘    │  │
│  │                                                            │  │
│  │  Display Driver (Adafruit_ST7789):                        │  │
│  │  • 135×240 TFT rendering                                  │  │
│  │  • ASCII art emotions ('o o', 'x x', etc.)                │  │
│  │  • Color-coded states (green/red/blue)                    │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────────────┬────────────────────────────────────┘
                             │ I2C (SCL, SDA)
┌────────────────────────────┴────────────────────────────────────┐
│                    TIER 1: HARDWARE                             │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              Bosch BME680 Sensor (0x76)                   │  │
│  │  • Temperature: ±1°C, 8x oversampling                     │  │
│  │  • Humidity: ±3%, 2x oversampling                         │  │
│  │  • Pressure: ±1hPa, 4x oversampling                       │  │
│  │  • Gas resistance: 10-200kΩ (MOx sensor, 320°C, 150ms)    │  │
│  │  • IIR Filter Size 3 (noise reduction)                    │  │
│  └──────────────────────────────────────────────────────────┘  │
│                                                                 │
│  Adafruit Feather ESP32-S3 TFT:                                │
│  • CPU: Xtensa dual-core 240MHz                                │
│  • Flash: 2.9MB available (736KB used, 25%)                    │
│  • RAM: 327KB SRAM (57KB used, 17%)                            │
│  • Bluetooth: BLE 5.0 with Secure Connections                  │
│  • Display: ST7789 135×240 16-bit color TFT                    │
└─────────────────────────────────────────────────────────────────┘
```

---

## Data Flow

### Reading Acquisition Flow

```
1. BME680 Measurement (every 2 seconds)
   ├─> ESP32 reads I2C (temperature, humidity, pressure, gas)
   ├─> Emotion engine evaluates conditions
   ├─> TFT display updates (emotion + sensor values)
   └─> BLE characteristics notify (4 separate values)

2. User Initiates Reading (via web interface)
   ├─> Click "Speak to Spirit" button
   ├─> JavaScript requests GPS coordinates
   ├─> BLE reads all 4 characteristics
   ├─> Constructs JSON payload with sensors + location
   └─> POST to /api/speak

3. Backend Processing (~13 seconds total)
   ├─> [170ms] Database operations:
   │   ├─> Hash location (MD5 of fuzzy GPS)
   │   ├─> Get or create location record
   │   ├─> Insert environmental_reading
   │   └─> Retrieve historical trends
   │
   ├─> [~1s] iNaturalist API query:
   │   ├─> Search 5km radius from fuzzy location
   │   ├─> Parse species data
   │   ├─> Store biodiversity_snapshot
   │   └─> Calculate species changes (arrivals/departures)
   │
   ├─> [10-12s] Claude AI synthesis:
   │   ├─> Format prompt with all context:
   │   │   • Current sensor readings
   │   │   • Historical trends (7 days)
   │   │   • Biodiversity data
   │   │   • Species changes
   │   ├─> API call to Anthropic
   │   └─> Receive natural language observation
   │
   └─> [<50ms] Response assembly:
       ├─> Store spirit_observation
       └─> Return JSON to client

4. Client Rendering
   ├─> Display AI observation (artistic mode)
   ├─> Update charts (analytical mode)
   ├─> Show emotion correlation
   └─> Enable history browsing
```

---

## Component Details

### Tier 1: Hardware Layer

**BME680 Sensor Configuration:**
```cpp
bme.setTemperatureOversampling(BME680_OS_8X);  // 8 samples averaged
bme.setHumidityOversampling(BME680_OS_2X);     // 2 samples averaged
bme.setPressureOversampling(BME680_OS_4X);     // 4 samples averaged
bme.setIIRFilterSize(BME680_FILTER_SIZE_3);    // IIR filter coefficient
bme.setGasHeater(320, 150);                     // 320°C for 150ms
```

**Measurement Timing:**
- Total conversion time: ~193ms per reading
- Actual reading interval: 2000ms (configurable)
- I2C clock speed: 100kHz (standard mode)

**Power Budget:**
| Component | Current Draw | Notes |
|-----------|--------------|-------|
| ESP32-S3 Active | ~80mA | WiFi disabled, BLE active |
| BME680 Measurement | ~3.7mA | During heating cycle |
| BME680 Standby | <1μA | Between readings |
| TFT Display | ~30mA | Backlight at 50% |
| **Total** | **~115mA** | **380mW @ 3.3V** |

### Tier 2: Edge Processing

**Emotion Engine Logic:**
```
Input: temp, humidity, gas_resistance, previous_readings
Output: Emotion state (6 possible states)

Decision Tree:
├─ IF gas < 10kΩ        → OVERWHELMED (severe pollution)
├─ ELSE IF |ΔTemp| > 2°C → ALERT (rapid change)
├─ ELSE IF temp ∈ [18-24°C] AND humidity ∈ [40-60%] AND gas > 50kΩ
│                         → CONTENT (ideal conditions)
├─ ELSE IF temp < 15°C OR humidity > 70%
│                         → CALM (cool/damp)
├─ ELSE IF discomfort_count ≥ 2
│                         → STRESSED (multiple issues)
├─ ELSE IF discomfort_count == 1
│                         → CURIOUS (one anomaly)
└─ ELSE                  → CONTENT (default)
```

**BLE GATT Profile:**
```
Service: Environmental Sensing (UUID: 0000181a-0000-1000-8000-00805f9b34fb)
├─ Characteristic: Temperature (UUID: 00002a6e...)
│  ├─ Format: int16 (value = °C × 100)
│  ├─ Properties: READ, NOTIFY
│  └─ Descriptor: CCCD (0x2902) for notifications
│
├─ Characteristic: Humidity (UUID: 00002a6f...)
│  ├─ Format: uint16 (value = % × 100)
│  ├─ Properties: READ, NOTIFY
│  └─ Descriptor: CCCD (0x2902)
│
├─ Characteristic: Pressure (UUID: 00002a6d...)
│  ├─ Format: uint32 (value = hPa × 10)
│  ├─ Properties: READ, NOTIFY
│  └─ Descriptor: CCCD (0x2902)
│
└─ Characteristic: Gas Resistance (UUID: beb5483e...)
   ├─ Format: uint32 (value = Ohms)
   ├─ Properties: READ, NOTIFY
   └─ Descriptor: CCCD (0x2902)
```

### Tier 3: Client Layer

**Web Bluetooth Connection Flow:**
```javascript
1. User clicks "Connect to Device"
   ↓
2. navigator.bluetooth.requestDevice({
     filters: [{services: [ENV_SENSING_SERVICE_UUID]}]
   })
   ↓
3. Device shows pairing dialog
   ↓
4. ESP32 displays 6-digit passkey on TFT
   ↓
5. User confirms passkey in browser
   ↓
6. BLE Security performs ECDH key exchange
   ↓
7. AES-128 encrypted connection established
   ↓
8. Client subscribes to all 4 characteristics
   ↓
9. Notifications arrive every 2 seconds
```

**Data Visualization (Chart.js):**
- Time-series line charts (temperature, humidity, gas resistance over time)
- IAQ bar chart (categorical air quality comparison)
- Biodiversity pie chart (species class distribution)
- Responsive canvas rendering with 60fps updates

### Tier 4: Application Layer

**Flask Endpoint Processing:**

`POST /api/speak` - Main data fusion endpoint
```python
1. Input validation
   ├─ Verify latitude, longitude present
   ├─ Check sensor data types
   └─ Sanitize biodiversity input

2. Location processing
   ├─ Round GPS to 3 decimals (~100m)
   ├─ Create MD5 hash: hashlib.md5(f"{lat},{lng}".encode())
   ├─ Query: SELECT id FROM locations WHERE location_hash = %s
   └─ Create new location if not exists

3. Data storage (parallel)
   ├─ INSERT INTO environmental_readings (...)
   ├─ INSERT INTO biodiversity_snapshots (...)
   └─ Both return record IDs

4. Historical analysis
   ├─ Query last 7 days of readings
   ├─ Calculate trends (rising/falling/stable)
   └─ Detect species arrivals/departures

5. AI synthesis
   ├─ Format context into prompt
   ├─ Call Anthropic API (claude-3-sonnet)
   ├─ Timeout: 30 seconds
   └─ Parse natural language response

6. Response
   └─ Return JSON with observation + metadata
```

**Analytics Calculations:**
```python
# Statistical moments (using NumPy)
stats = {
    'mean': np.mean(values),
    'median': np.median(values),
    'std': np.std(values),
    'min': np.min(values),
    'max': np.max(values)
}

# Trend detection
def trend(recent_avg, older_avg, threshold=0.5):
    diff = recent_avg - older_avg
    if abs(diff) < threshold:
        return 'stable'
    return 'rising' if diff > 0 else 'falling'
```

### Tier 5: Data Layer

**PostgreSQL Schema:**

See [Database Schema](#database-schema) section below for complete table definitions.

**Query Optimization:**
- Btree indexes on `(location_id, timestamp DESC)` for time-series queries
- JSONB columns for flexible biodiversity data storage
- Foreign key constraints with CASCADE DELETE for data integrity
- Connection pooling via psycopg2 for concurrent requests

---

## Security Architecture

### BLE Security (Layer 2)

**Security Mode 1 Level 4 Implementation:**

```cpp
BLESecurity *pSecurity = new BLESecurity();

// Require authenticated pairing with encryption
pSecurity->setAuthenticationMode(ESP_LE_AUTH_REQ_SC_MITM_BOND);
//                                 │   │   │    │     └─ Bonding (persistent pairing)
//                                 │   │   │    └─ MITM protection (passkey confirmation)
//                                 │   │   └─ Authentication required
//                                 │   └─ Encryption required
//                                 └─ Secure Connections (ECDH P-256)

// Display passkey on TFT for user confirmation
pSecurity->setCapability(ESP_IO_CAP_OUT);

// Enable encryption for all attributes
pSecurity->setInitEncryptionKey(ESP_BLE_ENC_KEY_MASK | ESP_BLE_ID_KEY_MASK);
```

**Pairing Process:**
1. Client requests connection
2. ESP32 generates random 6-digit passkey
3. Passkey displayed on TFT screen
4. User confirms passkey in browser
5. ECDH key exchange (P-256 elliptic curve)
6. Long-Term Key (LTK) derived and stored
7. All subsequent communication encrypted with AES-128-CCM
8. Bonding allows automatic reconnection without re-pairing

**Attack Resistance:**
- **Passive Eavesdropping:** ✅ Prevented (encrypted)
- **Man-in-the-Middle:** ✅ Prevented (passkey confirmation)
- **Replay Attacks:** ✅ Prevented (nonce in encrypted frames)
- **Brute Force Pairing:** ✅ Mitigated (random passkeys, rate limiting)

### Backend Security (Layer 4)

**Input Validation:**
```python
# Example from app.py
if lat is None or lon is None:
    return jsonify({'error': 'Location required'}), 400

if not isinstance(lat, (int, float)) or not isinstance(lon, (int, float)):
    return jsonify({'error': 'Invalid coordinates'}), 400

if not (-90 <= lat <= 90) or not (-180 <= lon <= 180):
    return jsonify({'error': 'Coordinates out of range'}), 400
```

**SQL Injection Prevention:**
```python
# Parameterized queries via psycopg2
cur.execute(
    "SELECT id FROM locations WHERE location_hash = %s",
    (location_hash,)  # ← Parameters passed separately, never string concatenation
)
```

**Secrets Management:**
```python
# Environment variables via python-dotenv
from dotenv import load_dotenv
load_dotenv()

ANTHROPIC_API_KEY = os.getenv('ANTHROPIC_API_KEY')  # Never hardcoded
DATABASE_URL = os.getenv('DATABASE_URL')
```

**HTTPS Transport (Production):**
- Render.com provides automatic TLS certificates
- All traffic encrypted with TLS 1.2+
- Perfect Forward Secrecy (PFS) enabled

---

## Database Schema

```sql
-- Locations table
CREATE TABLE locations (
    id SERIAL PRIMARY KEY,
    latitude REAL NOT NULL,
    longitude REAL NOT NULL,
    location_hash TEXT UNIQUE NOT NULL,  -- MD5(rounded_coords)
    first_reading TIMESTAMP NOT NULL DEFAULT NOW(),
    last_reading TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Environmental readings (time-series data)
CREATE TABLE environmental_readings (
    id SERIAL PRIMARY KEY,
    location_id INTEGER REFERENCES locations(id) ON DELETE CASCADE,
    timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
    temperature REAL,        -- °C
    humidity REAL,           -- %
    pressure REAL,           -- hPa
    air_quality REAL         -- kΩ (gas resistance)
);

CREATE INDEX idx_env_timestamp
    ON environmental_readings(location_id, timestamp DESC);

-- Biodiversity snapshots
CREATE TABLE biodiversity_snapshots (
    id SERIAL PRIMARY KEY,
    location_id INTEGER REFERENCES locations(id) ON DELETE CASCADE,
    timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
    species_data JSONB NOT NULL,     -- Array of species objects
    species_count INTEGER NOT NULL,
    dominant_class TEXT              -- e.g., "Aves", "Plantae"
);

-- Spirit observations (AI-generated)
CREATE TABLE spirit_observations (
    id SERIAL PRIMARY KEY,
    location_id INTEGER REFERENCES locations(id) ON DELETE CASCADE,
    timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
    observation TEXT NOT NULL,         -- Claude AI response
    context_snapshot JSONB NOT NULL    -- Environmental + bio context
);
```

**Data Types Rationale:**
- `REAL` for sensor values (sufficient precision, 4 bytes vs 8 for DOUBLE)
- `JSONB` for biodiversity (flexible schema, supports indexing)
- `TEXT` for observations (unlimited length)
- `SERIAL` for auto-incrementing IDs
- `TIMESTAMP` with implicit UTC timezone

---

## Communication Protocols

### BLE GATT (ESP32 ↔ Client)

**Protocol:** Bluetooth Low Energy Generic Attribute Profile
**Version:** BLE 5.0
**Security:** Mode 1 Level 4 (authenticated, encrypted, bonded)
**MTU:** 517 bytes (ESP32-S3 default)
**Connection Interval:** 7.5ms - 4s (negotiated)
**Update Rate:** 2 seconds (application layer)

**Data Encoding:**
- Temperature: `int16_t` - multiply by 100 (e.g., 22.5°C → 2250)
- Humidity: `uint16_t` - multiply by 100 (e.g., 48.0% → 4800)
- Pressure: `uint32_t` - multiply by 10 (e.g., 1013.2hPa → 10132)
- Gas: `uint32_t` - raw Ohms (e.g., 127400Ω)

**Endianness:** Little-endian (ESP32 native)

### HTTP REST (Client ↔ Backend)

**Protocol:** HTTPS (TLS 1.2+)
**Format:** JSON (application/json)
**Authentication:** None (public demo), future: JWT tokens
**CORS:** Enabled for localhost:8000 (development)

**Key Endpoints:**
```
POST   /api/speak          - Submit reading + get AI observation
GET    /api/history/:id    - Historical readings (query param: days)
GET    /api/analytics/:id  - Statistics (query param: days)
GET    /health             - Health check
```

### External APIs

**Claude AI (Anthropic):**
- Endpoint: `https://api.anthropic.com/v1/messages`
- Authentication: `x-api-key` header
- Model: `claude-3-sonnet-20240229`
- Timeout: 30 seconds
- Max tokens: 1024
- Temperature: 0.7 (balanced creativity/consistency)

**iNaturalist:**
- Endpoint: `https://api.inaturalist.org/v1/observations`
- Authentication: None (public API)
- Filters: lat, lng, radius=5000m
- Rate limit: ~60 requests/minute
- Response format: JSON with species observations

---

## Scalability Considerations

### Current Bottlenecks

1. **Claude AI API** - 10-12 seconds per request
   - **Solution:** Implement async task queue (Celery + Redis)
   - **Expected improvement:** Non-blocking, handle 10+ concurrent requests

2. **Single Flask Instance** - Limited to ~100 concurrent connections
   - **Solution:** Horizontal scaling with load balancer
   - **Implementation:** Render.com auto-scaling or AWS ELB

3. **Database Connection Pool** - Default: 20 connections
   - **Solution:** Increase pool size, implement connection pooling
   - **Implementation:** PgBouncer or pgpool-II

### Scaling Strategies

**Database Partitioning:**
```sql
-- Partition by location_hash for multi-location scaling
CREATE TABLE environmental_readings_partition_1
    PARTITION OF environmental_readings
    FOR VALUES FROM (MINVALUE) TO ('5');

CREATE TABLE environmental_readings_partition_2
    PARTITION OF environmental_readings
    FOR VALUES FROM ('5') TO ('a');
-- etc.
```

**Read Replicas:**
- Primary: Write operations (insertions)
- Replicas: Read operations (analytics, history)
- PostgreSQL streaming replication (< 1s lag)

**Caching Layer:**
- Redis cache for:
  - Recent observations (TTL: 5 minutes)
  - Analytics results (TTL: 1 hour)
  - Location metadata (TTL: 24 hours)
- Expected cache hit rate: 70-80%
- Response time improvement: 170ms → 5ms for cached queries

**CDN for Static Assets:**
- Cloudflare or CloudFront for HTML/JS/CSS
- Reduces backend load for static content
- Global edge distribution (< 50ms latency worldwide)

---

## Performance Benchmarks

**Measured with 242 Readings (3 Weeks):**

| Operation | Time | Notes |
|-----------|------|-------|
| BLE characteristic read | ~50ms | Local, no network |
| Database insert | <10ms | Single environmental_reading |
| Database query (history) | 170ms | 242 records with JOIN |
| Analytics calculation | 85ms | NumPy on 242 samples |
| iNaturalist API | ~1s | External, varies by network |
| Claude AI API | 10-12s | External, Anthropic servers |
| **Total /api/speak** | **13.2s** | End-to-end |

**Projected with 10,000 Readings (1 Year):**

| Operation | Estimated Time | Scaling Factor |
|-----------|----------------|----------------|
| Database query | ~250ms | O(log n) with indexes |
| Analytics | ~150ms | Linear with NumPy |
| Total /api/speak | ~13.5s | Minimal increase |

---

## Future Architecture Enhancements

**Mobile Application:**
```
┌─────────────┐
│ React Native│
│  Mobile App │
│  - GPS      │  ← Continuous location tracking
│  - AR View  │  ← Companion visualization
│  - Push     │  ← Air quality alerts
└──────┬──────┘
       │ BLE + HTTP
       ▼
   [Same backend architecture]
```

**AI Nature Tamagotchi Features:**
```
Additional Database Tables:
├─ companions (id, user_id, personality_state, evolution_stage)
├─ encounters (id, user1_id, user2_id, location_hash, timestamp)
├─ biome_traits (id, companion_id, biome_type, exposure_hours)
└─ achievements (id, user_id, achievement_type, unlocked_at)

Additional Backend Services:
├─ Companion state manager (evolution logic)
├─ Encounter detection (proximity matching)
├─ Achievement tracker (gamification)
└─ Generative AI for companion visuals (DALL-E, Stable Diffusion)
```

---

**Copyright © 2025 [Your Name]. All Rights Reserved.**
