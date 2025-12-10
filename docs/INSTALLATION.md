# Installation Guide - Genius Loci

Complete setup instructions for deploying the Genius Loci environmental monitoring system.

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Hardware Setup](#hardware-setup)
3. [Backend Setup](#backend-setup)
4. [Database Configuration](#database-configuration)
5. [Firmware Installation](#firmware-installation)
6. [Frontend Deployment](#frontend-deployment)
7. [Testing & Verification](#testing--verification)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Hardware
- **Adafruit Feather ESP32-S3 TFT** (with integrated 135×240 ST7789 display)
- **BME680 Environmental Sensor** (I2C breakout board)
- **USB-C Cable** (for programming and power)
- **Jumper Wires** (for BME680 connection)

**Optional:**
- LiPo battery (3.7V, 500-2000mAh) for portable operation

### Required Software
- **Arduino IDE** 2.0+ or Arduino CLI
- **Python** 3.9 or higher
- **PostgreSQL** 14+ (or cloud database like Render)
- **Git** (for cloning repository)
- **Modern Web Browser** with Web Bluetooth support (Chrome, Edge, Opera)

### Required API Keys
- **Anthropic Claude API Key** - Get from [console.anthropic.com](https://console.anthropic.com/)
- **iNaturalist API** - Public API, no key required

---

## Hardware Setup

### 1. BME680 Wiring to ESP32-S3

Connect the BME680 sensor to the ESP32-S3 via I2C:

| BME680 Pin | ESP32-S3 Pin | Description |
|------------|--------------|-------------|
| VCC | 3.3V | Power (3.3V only, NOT 5V!) |
| GND | GND | Ground |
| SCL | SCL (GPIO 4) | I2C Clock |
| SDA | SDA (GPIO 3) | I2C Data |

**Important Notes:**
- BME680 is **3.3V only** - do not use 5V or you'll damage the sensor
- The ESP32-S3 has internal pull-up resistors on I2C pins
- Default I2C address: `0x76` (some modules use `0x77`)

### 2. Physical Assembly

```
┌─────────────────┐
│   ESP32-S3 TFT  │
│  ┌───────────┐  │
│  │ 135×240   │  │ ← Integrated display
│  │  Display  │  │
│  └───────────┘  │
│                 │
│  [USB-C Port]   │ ← Programming/Power
└────┬────────────┘
     │
     │ I2C Connection (4 wires)
     │
┌────▼────────────┐
│    BME680       │
│   Sensor        │
└─────────────────┘
```

### 3. Power Options

**USB Power (Development):**
- Connect USB-C cable to computer
- Provides 5V, regulated to 3.3V onboard
- Suitable for programming and testing

**Battery Power (Portable):**
- Connect 3.7V LiPo battery to JST connector
- Built-in charging when USB connected
- Runtime: 8-10 hours with 1000mAh battery at 380mW consumption

---

## Backend Setup

### 1. Clone Repository

```bash
git clone https://github.com/yourusername/genius-loci.git
cd genius-loci
```

### 2. Create Python Virtual Environment

```bash
# Create virtual environment
python3 -m venv venv

# Activate virtual environment
# On macOS/Linux:
source venv/bin/activate
# On Windows:
venv\Scripts\activate
```

### 3. Install Python Dependencies

```bash
cd backend
pip install --upgrade pip
pip install -r requirements.txt
```

**Expected packages:**
- Flask 3.0+
- Flask-CORS
- psycopg2-binary (PostgreSQL adapter)
- numpy (analytics)
- anthropic (Claude AI SDK)
- requests (iNaturalist API)
- python-dotenv (environment variables)

### 4. Configure Environment Variables

```bash
# Create .env file from template
cp .env.example .env

# Edit .env with your credentials
nano .env  # or use your preferred editor
```

**Required .env contents:**

```bash
# Database Configuration
DATABASE_URL=postgresql://username:password@host:port/database_name
# Example for Render.com:
# DATABASE_URL=postgresql://user:pass@dpg-xxxxx.oregon-postgres.render.com/dbname

# API Keys
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxxxxxxx

# Application Settings
FLASK_ENV=development  # Use 'production' for deployment
DEBUG=True  # Set to False in production
PORT=5001

# Data Retention
MEMORY_DAYS=7  # How many days of history for trend analysis
LOCATION_PRECISION=3  # GPS decimal places (3 = ~100m)
```

---

## Database Configuration

### Option A: Local PostgreSQL

#### Install PostgreSQL

**macOS (Homebrew):**
```bash
brew install postgresql@14
brew services start postgresql@14
```

**Ubuntu/Debian:**
```bash
sudo apt update
sudo apt install postgresql-14 postgresql-contrib
sudo systemctl start postgresql
```

**Windows:**
Download from [postgresql.org](https://www.postgresql.org/download/windows/)

#### Create Database

```bash
# Connect to PostgreSQL
psql postgres

# Create database and user
CREATE DATABASE genius_loci;
CREATE USER genius_user WITH PASSWORD 'your_password_here';
GRANT ALL PRIVILEGES ON DATABASE genius_loci TO genius_user;

# Exit
\q
```

#### Update .env

```bash
DATABASE_URL=postgresql://genius_user:your_password_here@localhost:5432/genius_loci
```

### Option B: Render.com (Cloud Database)

1. Go to [dashboard.render.com](https://dashboard.render.com)
2. Click "New +" → "PostgreSQL"
3. Configure:
   - Name: `genius-loci-db`
   - Region: Choose closest to you
   - PostgreSQL Version: 14
   - Plan: Free tier (sufficient for development)
4. Click "Create Database"
5. Copy "External Database URL" from dashboard
6. Paste into `.env` as `DATABASE_URL`

---

## Firmware Installation

### 1. Install Arduino IDE

Download from [arduino.cc](https://www.arduino.cc/en/software)

### 2. Add ESP32 Board Support

1. **Open Arduino IDE**
2. **File → Preferences**
3. **Additional Board Manager URLs:**
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
4. **Tools → Board → Boards Manager**
5. Search "esp32"
6. Install **"esp32 by Espressif Systems"** (version 2.0.11+)

### 3. Install Required Libraries

**Tools → Manage Libraries** - Search and install:

| Library | Version | Author |
|---------|---------|--------|
| Adafruit BME680 Library | Latest | Adafruit |
| Adafruit ST7789 | Latest | Adafruit |
| Adafruit GFX Library | Latest | Adafruit |
| Adafruit BusIO | Latest | Adafruit |

**Note:** Arduino will auto-install dependencies

### 4. Configure Board Settings

**Tools → Board → ESP32 Arduino:**
- Board: **"Adafruit Feather ESP32-S3 TFT"**
- USB CDC On Boot: **"Enabled"**
- Flash Size: **"4MB (32Mb)"**
- Partition Scheme: **"Default 4MB with spiffs"**
- Upload Speed: **"921600"**

### 5. Upload Firmware

1. **Connect ESP32** via USB-C
2. **Open firmware file:**
   ```
   File → Open → genius-loci-firmware/physical-device.ino
   ```
3. **Select Port:**
   - Tools → Port → Select your ESP32 port
   - macOS: `/dev/cu.usbmodem...`
   - Windows: `COM3` (or similar)
   - Linux: `/dev/ttyUSB0` (or similar)
4. **Upload:**
   - Click upload button (→) or Sketch → Upload
   - Wait for "Done uploading" message

### 6. Verify Operation

**Open Serial Monitor** (Tools → Serial Monitor, 115200 baud):

Expected output:
```
=== GENIUS LOCI STARTING ===
Initializing display...
Initializing BME680...
BME680 initialized successfully!
BLE advertising started!
Device name: ESP32-GeniusLoci
=== INITIALIZATION COMPLETE ===

Temp: 22.5°C  Humidity: 48.0%  Pressure: 1013.2hPa  Gas: 127400Ω
Emotion: CONTENT (all comfortable)
```

**TFT Display** should show:
- "Genius Loci" header
- Temperature and humidity values
- Air quality in kΩ
- Emotion state with ASCII eyes

---

## Frontend Deployment

### Option A: Local Development

```bash
# Navigate to root directory
cd /path/to/genius-loci

# Start simple HTTP server
python3 -m http.server 8000

# Open browser
open http://localhost:8000/index2.html
```

### Option B: Production (Render.com)

Backend serves frontend automatically when deployed. No separate frontend hosting needed.

---

## Testing & Verification

### 1. Start Backend Server

```bash
cd backend
source venv/bin/activate  # If not already activated
python app.py
```

Expected output:
```
 * Running on http://0.0.0.0:5001
Database schema initialized successfully
Press CTRL+C to quit
```

### 2. Test Database Connection

```bash
# In another terminal
cd backend
python database.py

# Expected: Database connection successful
```

### 3. Test Web Interface

1. **Open browser:** http://localhost:5001
2. **Click "Connect to Device"**
3. **Select:** "ESP32-GeniusLoci" from Bluetooth dialog
4. **Confirm:** 6-digit passkey shown on ESP32 screen
5. **Click "Speak to Spirit"**
6. **Verify:**
   - Sensor values displayed
   - ~13 second wait
   - AI observation appears
   - Charts populate (if historical data exists)

### 4. Test API Endpoints

```bash
# Health check
curl http://localhost:5001/health

# Expected: {"status":"healthy","timestamp":"...","service":"genius-loci-backend"}
```

---

## Troubleshooting

### ESP32 Not Detected

**Problem:** Arduino IDE doesn't see ESP32 port

**Solutions:**
1. Install USB driver: [Adafruit drivers](https://learn.adafruit.com/adafruit-feather-esp32-s3/install-drivers)
2. Try different USB cable (some are charge-only)
3. Press and hold **BOOT** button while connecting USB
4. Check Device Manager (Windows) or `ls /dev/tty*` (macOS/Linux)

### BME680 Not Found

**Problem:** "Could not find BME680 sensor!" on serial monitor

**Solutions:**
1. **Check wiring:** Ensure VCC→3.3V, GND→GND, SCL→SCL, SDA→SDA
2. **Check I2C address:**
   ```cpp
   // In physical-device.ino, try changing:
   if (!bme.begin(0x76)) { // Try 0x77 if 0x76 fails
   ```
3. **Test I2C scan:**
   ```
   File → Examples → Wire → i2c_scanner
   Upload and check Serial Monitor for detected addresses
   ```
4. **Check power:** BME680 LED should light (if present)

### BLE Connection Fails

**Problem:** Can't connect via Web Bluetooth

**Solutions:**
1. **Check browser:** Use Chrome, Edge, or Opera (Safari doesn't support Web Bluetooth)
2. **Enable Bluetooth:** Settings → Bluetooth → On
3. **Reset ESP32:** Press RESET button
4. **Clear bonding:** Forget device in system Bluetooth settings
5. **Check distance:** Stay within 10m of ESP32

### Database Connection Error

**Problem:** "Failed to initialize database"

**Solutions:**
1. **Check PostgreSQL running:**
   ```bash
   # macOS/Linux
   pg_isready
   # Windows
   pg_ctl status
   ```
2. **Verify DATABASE_URL:** Check username, password, host, port
3. **Test connection:**
   ```bash
   psql $DATABASE_URL
   ```
4. **Check firewall:** Ensure port 5432 open (local) or cloud database accessible

### Claude API Error

**Problem:** "Failed to commune with spirit" after 13 seconds

**Solutions:**
1. **Verify API key:** Check `.env` has valid `ANTHROPIC_API_KEY`
2. **Test API:**
   ```bash
   curl https://api.anthropic.com/v1/messages \
     -H "x-api-key: $ANTHROPIC_API_KEY" \
     -H "anthropic-version: 2023-06-01" \
     -H "content-type: application/json" \
     -d '{"model":"claude-3-sonnet-20240229","max_tokens":100,"messages":[{"role":"user","content":"Hello"}]}'
   ```
3. **Check quota:** Log into console.anthropic.com to verify credits
4. **Check logs:** `backend/app.py` logs show detailed error

### Import Errors

**Problem:** `ModuleNotFoundError: No module named 'flask'`

**Solutions:**
1. **Activate virtual environment:**
   ```bash
   source venv/bin/activate  # macOS/Linux
   venv\Scripts\activate     # Windows
   ```
2. **Reinstall requirements:**
   ```bash
   pip install -r requirements.txt
   ```
3. **Check Python version:**
   ```bash
   python --version  # Must be 3.9+
   ```

---

## Next Steps

Once installation is complete:

1. **Collect Data:** Leave ESP32 running for several days to build historical dataset
2. **Explore Analytics:** View trends at `/api/analytics/<location_id>`
3. **Test Multiple Locations:** Take device to different places (parks, home, office)
4. **Review Documentation:** See [ARCHITECTURE.md](ARCHITECTURE.md) for system design
5. **API Reference:** See [API.md](API.md) for endpoint documentation

---

## Support

For issues or questions:
- **Check:** [Troubleshooting](#troubleshooting) section above
- **Review:** [GitHub Issues](https://github.com/yourusername/genius-loci/issues)
- **Contact:** [Your Email]

---

**Copyright © 2025 [Your Name]. All Rights Reserved.**
