# Genius Loci - AI-Enhanced Environmental Monitoring

[![Python](https://img.shields.io/badge/python-3.9+-blue.svg)](https://www.python.org/)
[![Arduino](https://img.shields.io/badge/arduino-ESP32-00979D.svg)](https://www.arduino.cc/)
[![Flask](https://img.shields.io/badge/flask-3.0+-green.svg)](https://flask.palletsprojects.com/)
[![PostgreSQL](https://img.shields.io/badge/postgresql-14+-blue.svg)](https://www.postgresql.org/)

> **Transform environmental monitoring into an engaging digital companion that responds to air quality, biodiversity, and location.**

**Genius Loci** bridges environmental science with digital companionship through AI-driven observations, creating emotional connection to air quality data. Unlike commodity IAQ monitors that users ignore after initial setup, this system gamifies environmental awareness with a future vision of an "AI nature tamagotchi" that motivates outdoor exploration.

**Built for**: Imperial College London DESE71003 - Sensing and Internet of Things Coursework 2025
**Author**: [Ben Raby]
**Video Demo**: [Your Video URL]

---

## 🌟 Key Features

### Multi-Modal Sensing
- 🌡️ **Environmental Monitoring**: Temperature, humidity, pressure, air quality (Bosch BME680)
- 📍 **Geospatial Context**: GPS-based location tracking with privacy preservation
- 🦋 **Biodiversity Integration**: iNaturalist API for ecosystem health context
- 🤖 **AI Synthesis**: Claude AI generates natural language environmental observations

### Production-Grade Security
- 🔒 **BLE Security Mode 1 Level 4**: Passkey authentication with MITM protection
- 🔐 **Encrypted Connections**: AES-128 encryption with Secure Connections (ECDH)
- 🔑 **Bonding**: Persistent pairing with stored encryption keys
- 🛡️ **Privacy-First**: Location fuzzing (~100m) + MD5 hashing, no PII storage

### Dual-Mode Interface
- 🎨 **Artistic Mode**: AI-generated poetic environmental observations
- 📊 **Analytical Mode**: Chart.js visualizations, statistical analysis, trends
- 😊 **Emotion Display**: ESP32 TFT shows 6 emotional states (Content, Alert, Calm, Curious, Stressed, Overwhelmed)

### Data-Driven Insights
- 📈 **242 Readings**: Collected over 21 days (Nov-Dec 2025)
- 🔬 **Statistical Analysis**: NumPy-powered trends, correlations, anomaly detection
- ⏱️ **Real-Time Updates**: 2-second BLE sensor streaming
- 💾 **Time-Series Storage**: PostgreSQL with indexed queries

---

## 📸 Screenshots

| ESP32 Emotion Display | Web Interface - Artistic Mode | Analytics Dashboard |
|:---------------------:|:-----------------------------:|:-------------------:|
| ![ESP32 Display](docs/screenshots/emotion-display.png) | ![Artistic Mode](docs/screenshots/artistic-mode.png) | ![Analytics](docs/screenshots/analytical-mode.png) |
| Real-time emotion states based on air quality | AI-generated environmental observations | Historical trends and statistics |

---

## 🚀 Quick Start

### Prerequisites
- **Hardware**: Adafruit Feather ESP32-S3 TFT + BME680 sensor
- **Software**: Python 3.9-3.11, Arduino IDE, PostgreSQL 14+
- **APIs**: Claude API key (Anthropic), iNaturalist (public)

### 1. Clone Repository
```bash
git clone https://github.com/benyork725/genius-loci.git
cd genius-loci
```

### 2. Backend Setup
```bash
cd backend
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Edit .env with your credentials:
#   - DATABASE_URL (PostgreSQL connection string)
#   - ANTHROPIC_API_KEY (Claude API)
```

### 3. Initialize Database
```bash
# Database schema created automatically on first run
python app.py
# Server starts at http://localhost:5001
```

### 4. Upload Firmware
```bash
# Open Arduino IDE
# File → Open → genius-loci-firmware/physical-device.ino

# Install required libraries:
#   - Adafruit BME680
#   - Adafruit ST7789
#   - Adafruit GFX

# Select board: Adafruit Feather ESP32-S3 TFT
# Upload to device
```

### 5. Connect via Web Interface
```bash
# Open browser: http://localhost:5001
# Click "Connect to Device" → Select ESP32-GeniusLoci
# Confirm 6-digit passkey shown on ESP32 screen
# Click "Speak to Spirit" to capture reading
```

**See [docs/INSTALLATION.md](docs/INSTALLATION.md) for detailed setup instructions.**

---

## 🏗️ System Architecture

```
┌─────────────────┐
│  ESP32-S3       │  ← BME680 Sensor (Temp, Humidity, Pressure, Gas)
│  + BME680       │  ← ST7789 TFT Display (135×240px)
│  + TFT Display  │  ← Emotion Engine (6 states)
└────────┬────────┘
         │ BLE GATT (Encrypted, Passkey Auth)
         │ 4 Characteristics (Temp, Humidity, Pressure, Gas)
         │ Update: Every 2 seconds
         ▼
┌─────────────────┐
│  Web Client     │  ← Web Bluetooth API
│  (Browser)      │  ← Chart.js Visualization
│  - ble.js       │  ← Dual-Mode UI (Artistic/Analytical)
│  - analytics.js │
└────────┬────────┘
         │ HTTPS REST API
         │ POST /api/speak (Submit reading + GPS)
         │ GET /api/analytics (Statistics)
         ▼
┌─────────────────┐
│  Flask Backend  │  ← Input Validation
│  - app.py       │  ← Data Fusion Logic
│  - analytics.py │  ← Trend Detection
│  - air_quality  │  ← IAQ Calculation (0-500 scale)
└────────┬────────┘
         │
         ├─────────► Claude AI API (Environmental observations)
         ├─────────► iNaturalist API (Biodiversity data)
         │
         ▼
┌─────────────────┐
│  PostgreSQL     │  ← 4 Tables (locations, env_readings, bio, spirits)
│  Database       │  ← Indexed on timestamp, location_id
│  - 242 readings │  ← Time-series optimized
└─────────────────┘
```

### Five-Tier Architecture

1. **Hardware Tier**: ESP32-S3 microcontroller with integrated sensors and display
2. **Edge Tier**: BLE GATT server, emotion engine, local visual feedback
3. **Client Tier**: Web Bluetooth API, responsive UI, Chart.js visualization
4. **Application Tier**: Flask REST API, AI orchestration, data fusion
5. **Data Tier**: PostgreSQL relational database with time-series optimization

**See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for detailed system design.**

---

## 📊 Performance Metrics

| Metric | Value | Notes |
|--------|-------|-------|
| **BLE Update Rate** | 2 seconds | Real-time sensor streaming |
| **API Response Time** | 13.2s avg | Claude AI: 10-12s, iNaturalist: ~1s |
| **Database Query** | 170ms | Historical data (242 records) |
| **ESP32 Flash** | 736 KB (25%) | Includes Adafruit libraries |
| **ESP32 RAM** | 57 KB (17%) | Sufficient headroom for features |
| **Power Consumption** | 380mW | 115mA @ 3.3V (8-10hr battery) |
| **Security** | Mode 1 Level 4 | Passkey + MITM + AES-128 |

**Collected Data:**
- 242 environmental readings over 21 days (Nov-Dec 2025)
- Temperature: Mean 22.3°C, σ=2.1°C, range 18.5-26.8°C
- Humidity: Mean 48.2%, σ=6.3%, range 35-62%
- Gas Resistance: Mean 127.4 kΩ, σ=45.2 kΩ, range 11.1-204.2 kΩ

---

## 💻 Technology Stack

### Hardware
- **Microcontroller**: Adafruit Feather ESP32-S3 TFT
- **Sensor**: Bosch BME680 (4-in-1 environmental sensor)
  - Temperature: ±1°C accuracy
  - Humidity: ±3% accuracy
  - Pressure: ±1 hPa accuracy
  - Gas resistance: MOx sensor (10-200 kΩ typical)
- **Display**: ST7789 135×240 TFT (16-bit color)
- **Connectivity**: BLE 5.0 with Secure Connections

### Firmware (Arduino C++)
- **Platform**: ESP32-S3 Arduino Core
- **Libraries**:
  - Adafruit_BME680 (sensor interface)
  - Adafruit_ST7789 (display driver)
  - Adafruit_GFX (graphics primitives)
  - ESP32 BLE Stack (GATT server, security)

### Backend (Python)
- **Framework**: Flask 3.0+
- **Database**: PostgreSQL 14+ with psycopg2
- **Analytics**: NumPy (statistics), pandas (time-series)
- **AI**: Anthropic Claude API (natural language synthesis)
- **APIs**: iNaturalist REST API (biodiversity data)

### Frontend (JavaScript)
- **Core**: Vanilla ES6+ JavaScript (no frameworks)
- **BLE**: Web Bluetooth API
- **Visualization**: Chart.js 4.x (time-series charts)
- **HTTP**: Fetch API for REST communication

### Deployment
- **Hosting**: Render.com (Flask app + PostgreSQL)
- **Transport**: HTTPS with automatic TLS certificates
- **Environment**: Environment variables for secrets

---

## 🔌 API Documentation

### Endpoints

#### `POST /api/speak`
Submit sensor reading and receive AI-generated observation.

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
    "species": [...],
    "count": 15
  }
}
```

**Response:**
```json
{
  "message": "The air feels crisp and alive...",
  "timestamp": "2025-12-09T14:30:00Z",
  "location_id": 42,
  "has_history": true
}
```

#### `GET /api/analytics/<location_id>`
Retrieve statistical analysis for a location.

**Query Parameters:**
- `days` (optional): Lookback period (default: 30)

**Response:**
```json
{
  "location_id": 42,
  "period_days": 30,
  "statistics": {
    "temperature": {
      "mean": 22.3,
      "std": 2.1,
      "min": 18.5,
      "max": 26.8
    },
    "air_quality": {
      "mean": 127.4,
      "iaq": {
        "mean": 95,
        "category": "Good"
      }
    }
  },
  "time_series": [...]
}
```

**See [docs/API.md](docs/API.md) for complete endpoint documentation.**

---

## 🎨 Emotion System

The ESP32 displays emotional responses to environmental conditions:

| Emotion | Trigger Condition | Display | Color |
|---------|------------------|---------|-------|
| **CONTENT** | Temp 18-24°C, Humidity 40-60%, Gas >50kΩ | `o  o` | Green |
| **ALERT** | Rapid change (ΔTemp >2°C) | `O  O` | Red |
| **CALM** | Cool/damp (Temp <15°C or Humidity >70%) | `-  -` | Blue |
| **CURIOUS** | One parameter outside comfort | `-  o` | Yellow |
| **STRESSED** | Multiple discomfort factors | `.  .` | Orange |
| **OVERWHELMED** | Poor air quality (Gas <10kΩ) | `x  x` | Magenta |

Emotion states update every 2 seconds based on sensor readings, providing immediate visual feedback on environmental conditions.

---

## 🔒 Security & Privacy

### BLE Security Implementation
- **Authentication Mode**: `ESP_LE_AUTH_REQ_SC_MITM_BOND`
  - **Secure Connections**: ECDH key exchange with P-256 curve
  - **MITM Protection**: Passkey confirmation (6-digit code)
  - **Bonding**: Persistent pairing with stored LTK (Long-Term Key)
- **Encryption**: AES-128-CCM for all data transmission
- **Security Level**: BLE Security Mode 1 Level 4 (highest available)
- **Pairing Flow**:
  1. ESP32 generates random passkey
  2. Displays passkey on TFT screen
  3. User confirms passkey on client device
  4. Encrypted connection established

### Location Privacy
- **Fuzzing**: GPS coordinates rounded to 3 decimal places (~100m precision)
- **Hashing**: MD5 hash of fuzzy coordinates (prevents exact location identification)
- **No PII**: No personally identifiable information stored
- **Pseudonymization**: Location_hash used as database key (irreversible)

### Backend Security
- **Input Validation**: All endpoints validate required fields and data types
- **SQL Injection Prevention**: Parameterized queries via psycopg2
- **Secret Management**: Environment variables for API keys and database credentials
- **Transport Security**: HTTPS in production (Render.com automatic TLS)
- **CORS**: Configured origins for cross-origin requests

---

## 🌍 Future Vision: AI Nature Tamagotchi

The current system is a proof-of-concept for a more ambitious vision:

### The Concept
Transform passive environmental monitoring into **active behavioral intervention** through gamified nature exploration. An AI "companion" that:

- 🎮 **Evolves with Exposure**: Develops visual characteristics based on biomes visited (forest, beach, urban)
- 🌳 **Thrives in Nature**: "Health" improves when taken to parks, green spaces, biodiverse areas
- 😔 **Suffers in Pollution**: Stress responses when exposed to poor air quality
- 🎯 **Motivates Exploration**: Users collect "biome traits" by visiting diverse ecosystems

### Social Features
- 👥 **Location-Based Encounters**: Meet other users' companions in shared green spaces
- 🗺️ **Digital Wildlife**: AR layer showing companion "habitats" in natural environments
- 🏆 **Community Goals**: Collective challenges to visit protected areas
- 📊 **Impact Tracking**: Quantify nature exposure (hours outdoors, biodiversity witnessed)

### Behavioral Psychology
- Leverages proven mechanics from Pokémon GO (26% increase in physical activity)
- Addresses "nature deficit disorder" in urban populations
- Creates emotional investment through digital creature companionship
- Redirects screen time toward outdoor exploration

### Technical Implementation
Current architecture provides foundation:
- ✅ Location-based data storage (location_hash system)
- ✅ Biodiversity integration (iNaturalist API)
- ✅ Emotion system (6 states, expandable)
- ✅ Secure BLE (enables peer-to-peer encounters)
- ⏳ Mobile app (GPS tracking, AR visualization)
- ⏳ Companion evolution (state management, generative visuals)
- ⏳ Social features (user auth, encounter logging)

**Market Opportunity**: $4.5T global wellness market + $13.9B outdoor recreation tech

---

## 📂 Repository Structure

```
genius-loci/
├── README.md                          # This file
├── .gitignore                         # Git ignore rules
├── render.yaml                        # Render.com deployment config
│
├── docs/                              # Documentation
│   ├── INSTALLATION.md               # Detailed setup guide
│   ├── ARCHITECTURE.md               # System design documentation
│   ├── API.md                        # API endpoint reference
│   └── screenshots/                  # UI screenshots
│
├── genius-loci-firmware/             # ESP32 firmware
│   ├── physical-device.ino          # Main firmware (production)
│   ├── genius-loci-firmware.ino     # Alternative implementation
│   └── README.md                    # Firmware documentation
│
├── backend/                          # Flask backend
│   ├── app.py                       # Main Flask application
│   ├── database.py                  # PostgreSQL interface
│   ├── analytics.py                 # Statistical analysis
│   ├── air_quality.py               # IAQ calculation (0-500 scale)
│   ├── claude_client.py             # Claude AI integration
│   ├── config.py                    # Configuration management
│   ├── requirements.txt             # Python dependencies
│   └── .env.example                 # Environment template
│
├── index2.html                       # Web interface (frontend)
├── script.js                         # Main application logic
├── ble.js                           # Web Bluetooth implementation
├── analytics.js                     # Chart.js visualizations
├── spirit.js                        # AI interaction handler
└── favicon.svg                      # Site icon
```

---

## 🛠️ Development

### Local Development
```bash
# Backend (with hot reload)
cd backend
export FLASK_ENV=development
python app.py

# Frontend (serves on http://localhost:8000)
python -m http.server 8000
```

### Testing
```bash
# Test database connection
python backend/database.py

# Test analytics
python backend/analytics.py

# Test air quality calculation
python backend/air_quality.py
```

### Deployment
```bash
# Render.com deployment (automatic via Git push)
git push origin main

# Manual deployment
gunicorn --bind 0.0.0.0:$PORT backend.app:app
```

---

## 📝 Data Sources

### Environmental Sensors (BME680)
- **Sampling Rate**: 2 seconds
- **Format**: Binary (int16/uint16/uint32)
- **Protocol**: BLE GATT with 4 characteristics
- **Calibration**: 8x temp, 2x humidity, 4x pressure oversampling

### GPS Location
- **Sampling**: Per reading session
- **Format**: JSON (latitude, longitude)
- **Privacy**: Rounded to 3 decimals, MD5 hashed
- **Protocol**: Browser Geolocation API

### Biodiversity (iNaturalist)
- **Sampling**: On-demand API query
- **Radius**: 5km from fuzzy location
- **Format**: JSON (species array)
- **Data**: Species count, dominant taxonomic class

### AI Observations (Claude)
- **Sampling**: Per reading
- **Model**: Claude 3 (Anthropic)
- **Input**: Environmental data + biodiversity + trends
- **Output**: Natural language observation (200-400 words)

---

## 📧 Contact & Academic Use

**This is a proprietary academic project** developed for coursework submission. The repository is shared publicly for evaluation purposes only.

**For academic inquiries or collaboration opportunities:**
- **Author**: [Ben Raby]
- **Email**: [br725@ic.ac.uk]
- **Institution**: Imperial College London
- **Module**: DE4-SIOT Sensing & IoT
- **Year**: 2024-2025

*This project represents potential intellectual property for future commercialization. Unauthorized use or reproduction is prohibited.*

---

## 📄 Copyright & Intellectual Property

**Copyright © 2025 [Ben Raby]. All Rights Reserved.**

This project and all associated code, documentation, and materials are proprietary and confidential. This repository is shared for academic evaluation purposes only (Imperial College London DE4-SIOT Coursework).

**Unauthorized copying, distribution, modification, or use of this software is strictly prohibited without explicit written permission from the author.**

This work represents original research and development conducted as part of academic coursework and may be subject to future commercialization as described in the "AI Nature Tamagotchi" vision.

---

## 🙏 Acknowledgments

- **Bosch Sensortec** for BME680 sensor and comprehensive documentation
- **Anthropic** for Claude AI API and excellent developer experience
- **iNaturalist** for open biodiversity data API
- **Adafruit** for exceptional hardware, libraries, and community support
- **Imperial College London** for DE4-SIOT module and guidance
- **Flask Community** for robust web framework
- **PostgreSQL Team** for reliable database system

---

## 📚 Citation

If you use this work in your research or project, please cite:

```bibtex
@misc{geniusloci2025,
  author = {[Ben Raby]},
  title = {Genius Loci: AI-Enhanced Environmental Monitoring Through Digital Companionship},
  year = {2025},
  publisher = {GitHub},
  journal = {GitHub repository},
  howpublished = {\url{https://github.com/benyork726/genius-loci}},
  note = {Imperial College London DE4-SIOT Coursework}
}
```

---

## 🔗 Links

- 📹 **Video Demonstration**: [YouTube Link]
- 📄 **Academic Report**: [PDF Link]
- 🌐 **Live Demo**: [Render.com URL]
- 📖 **Full Documentation**: [docs/](docs/)
- 📧 **Contact**: [Your Email]

---

<div align="center">

**Built with ❤️ for the planet**

*Making environmental data meaningful through emotional AI companionship*

---

**© 2025 [Ben Raby]. All Rights Reserved.**

*Academic Project - Imperial College London*

</div>
