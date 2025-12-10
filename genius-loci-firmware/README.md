# Genius Loci - ESP32 Firmware

**Digital Animism IoT Device**
ESP32-S3 Feather + BME680 Sensor + 240x135 TFT Display

---

## Features ✨

### Core Functionality
- **Environmental Sensing:** Temperature, Humidity, Pressure, Air Quality (VOC)
- **Emotional Expression:** 6 distinct states based on environmental conditions
- **BLE Broadcasting:** Real-time sensor data via Bluetooth Low Energy
- **Color Display:** Beautiful 240x135 TFT with Genius Loci green theme
- **Blinking Animation:** Device feels "alive" with periodic blinks

### Emotional States 🎭

| Emotion | Eyes | Triggers |
|---------|------|----------|
| **CONTENT** | `o   o` | Comfortable temp (18-24°C), good humidity (40-60%), clean air |
| **ALERT** | `O   O` | Rapid temperature/pressure changes detected |
| **CALM** | `-   -` | Cool (<15°C) or very humid (>70%), stable conditions |
| **CURIOUS** | `-   o` | One uncomfortable factor detected |
| **STRESSED** | `°   °` | Multiple uncomfortable conditions |
| **OVERWHELMED** | `x   x` | Very poor air quality (VOC < 10kΩ) |

---

## Hardware Requirements

### Components
1. **ESP32-S3 Feather** (Adafruit or compatible)
2. **BME680 Sensor** (I2C breakout board)
3. **240x135 TFT Display** (ST7789 driver, SPI interface)

### Wiring

**BME680 (I2C):**
```
BME680    →  ESP32-S3
VCC       →  3.3V
GND       →  GND
SCL       →  SCL (GPIO 5 on most Feathers)
SDA       →  SDA (GPIO 4 on most Feathers)
```

**TFT Display (SPI):**
```
TFT       →  ESP32-S3
VCC       →  3.3V
GND       →  GND
SCL/SCK   →  SCK (GPIO 18)
SDA/MOSI  →  MOSI (GPIO 23)
RES       →  GPIO 33 (or as configured in User_Setup.h)
DC        →  GPIO 27 (or as configured in User_Setup.h)
CS        →  GPIO 15 (or as configured in User_Setup.h)
BL        →  GPIO 32 (backlight, or 3.3V for always-on)
```

**Note:** Pin numbers may vary. Check your specific display's documentation and adjust `User_Setup.h` accordingly.

---

## Software Setup

### 1. Install Arduino IDE
Download from: https://www.arduino.cc/en/software

### 2. Add ESP32 Board Support
1. Arduino IDE → Preferences
2. Add to "Additional Board Manager URLs":
   ```
   https://raw.githubusercontent.com/espressif/arduino-esp32/gh-pages/package_esp32_index.json
   ```
3. Tools → Board → Boards Manager
4. Search "esp32" and install "esp32 by Espressif Systems"

### 3. Install Required Libraries

**Via Library Manager (Sketch → Include Library → Manage Libraries):**

1. **Adafruit BME680 Library**
   - Search: "Adafruit BME680"
   - Install: "Adafruit BME680 Library" by Adafruit
   - Also installs dependencies: Adafruit_Sensor, Adafruit_BusIO

2. **TFT_eSPI**
   - Search: "TFT_eSPI"
   - Install: "TFT_eSPI" by Bodmer

### 4. Configure TFT_eSPI

**CRITICAL:** TFT_eSPI needs pin configuration!

**Find User_Setup.h:**
- Mac: `~/Documents/Arduino/libraries/TFT_eSPI/User_Setup.h`
- Windows: `Documents\Arduino\libraries\TFT_eSPI\User_Setup.h`

**Edit User_Setup.h** and configure for your display:

```cpp
// ========== UNCOMMENT YOUR DISPLAY DRIVER ==========
#define ST7789_DRIVER      // For 240x135 displays

// ========== DISPLAY RESOLUTION ==========
#define TFT_WIDTH  240
#define TFT_HEIGHT 135

// ========== PIN CONFIGURATION (adjust to match your wiring!) ==========
#define TFT_MOSI 23
#define TFT_SCLK 18
#define TFT_CS   15  // Chip select
#define TFT_DC   27  // Data/Command
#define TFT_RST  33  // Reset

// ========== OPTIONAL: BACKLIGHT CONTROL ==========
// #define TFT_BL   32  // Uncomment if backlight connected to GPIO

// ========== SPI FREQUENCY ==========
#define SPI_FREQUENCY  27000000  // 27 MHz (safe default)
```

**Save and close User_Setup.h**

### 5. Upload Firmware

1. **Select Board:**
   - Tools → Board → ESP32 Arduino → "Adafruit Feather ESP32-S3 No PSRAM"
   - (Or your specific board model)

2. **Select Port:**
   - Tools → Port → (select your ESP32's USB port)

3. **Open Sketch:**
   - Open `genius-loci-firmware.ino`

4. **Verify Configuration:**
   - Check `config.h` for BME680 I2C address (0x77 or 0x76)
   - Adjust color scheme if desired

5. **Upload:**
   - Click Upload button (→)
   - Wait for compilation and upload
   - Open Serial Monitor (Tools → Serial Monitor, 115200 baud) to see debug output

---

## Testing

### 1. Power On
- ESP32 should boot and show "GENIUS LOCI" splash screen
- After 2 seconds, displays emotion + sensor readings

### 2. Check Display
- **Top:** Emotion name (e.g., "CONTENT")
- **Center:** Eyes expressing emotion
- **Bottom:** Sensor readings (temp, humidity, pressure, gas)
- **Top-left:** Green dot when BLE connected

### 3. Test BLE Connection
1. Ensure ESP32 is running
2. Open your website: `http://localhost:8000/index2.html`
3. Scroll to "📡 ESP32 Sensor Connection" section
4. Click "Connect to ESP32"
5. Select "ESP32-GeniusLoci" from browser picker
6. Should say "Connected!" and show live sensor data

### 4. Test Emotions
Try triggering different emotions:
- **CONTENT:** Normal room conditions
- **ALERT:** Breathe warm air near sensor (rapid temp change)
- **CALM:** Put in fridge (cold temp)
- **STRESSED:** Hot room + low humidity
- **OVERWHELMED:** Very close to solvent/alcohol (poor air quality)
- **CURIOUS:** One unusual condition

Watch the eyes change!

---

## Troubleshooting

### Display Issues

**Screen is blank:**
- Check wiring (especially power)
- Verify `User_Setup.h` pin configuration matches your wiring
- Try different SPI_FREQUENCY in User_Setup.h (try 20000000 or 40000000)
- Check display rotation: change `tft.setRotation(3)` in code (try 0, 1, 2, 3)

**Colors are wrong:**
- Display might be RGB vs BGR
- In User_Setup.h, try adding: `#define TFT_RGB_ORDER TFT_BGR`

**Display is upside down:**
- Change rotation value in `initDisplay()` function

### BME680 Issues

**"Could not find BME680 sensor!"**
- Check I2C wiring (SCL, SDA, VCC, GND)
- Verify I2C address in config.h (try changing 0x77 to 0x76 or vice versa)
- Run I2C scanner sketch to detect address

**Sensor readings seem wrong:**
- BME680 needs 5-10 minutes to stabilize after power-on
- Adjust offsets in config.h if needed
- Gas sensor reading depends on air quality (higher = cleaner air)

### BLE Issues

**Can't find device on phone:**
- Check Serial Monitor - should say "BLE advertising started!"
- Ensure Bluetooth is enabled on phone
- Try restarting ESP32
- Check device name in config.h

**Connects but no data:**
- Check web browser console (F12) for errors
- Verify UUIDs in config.h match ble.js
- Ensure BLE characteristics are being updated (check Serial Monitor)

---

## Customization

### Change Colors
Edit `config.h`:
```cpp
#define COLOR_BG        0x2965  // Background color
#define COLOR_TEXT      0xE71C  // Text color
#define COLOR_ACCENT    0xAD95  // Accent color
```

Use this tool to convert colors: http://www.barth-dev.de/online/rgb565-color-picker/

### Adjust Emotion Thresholds
Edit `config.h`:
```cpp
#define TEMP_MIN_COMFORT    18.0  // Lower = more tolerant of cold
#define TEMP_MAX_COMFORT    24.0  // Higher = more tolerant of heat
// etc.
```

### Change Blink Frequency
Edit `config.h`:
```cpp
#define BLINK_INTERVAL      5000  // Time between blinks (ms)
#define BLINK_DURATION      200   // How long blink lasts (ms)
```

### Disable Debug Output
Edit `config.h`:
```cpp
#define DEBUG_MODE false  // Set to false for production
```

---

## File Structure

```
genius-loci-firmware/
├── genius-loci-firmware.ino  // Main sketch (774 lines)
├── config.h                   // Configuration & constants
└── README.md                  // This file
```

---

## Performance

- **Sensor read rate:** Every 2 seconds
- **BLE update rate:** Every 2 seconds (when connected)
- **Display refresh:** On sensor read + during blink
- **Current draw:** ~80-120mA (depending on display brightness)
- **Battery life:** ~8-10 hours on 1000mAh LiPo (estimate)

---

## Next Steps

1. ✅ Upload firmware to ESP32
2. ✅ Test display and sensor readings
3. ✅ Test BLE connection to website
4. ⬜ Add to larger system (backend, Claude API)
5. ⬜ Deploy for field testing

---

## License & Credits

**Genius Loci Project**
Created for Imperial College London - Sensing & IoT Module
ᛒᚱ studios - 2025

Digital animism • IoT sensors • Re-enchantment

---

## Support

**Common Questions:**

**Q: Can I use a different display?**
A: Yes! Just update `User_Setup.h` with correct driver and pins. Screen size can vary.

**Q: Can I use ESP32 (not S3)?**
A: Yes, but check. Code should work on any ESP32. Just select correct board in Arduino IDE.

**Q: Battery power?**
A: Connect LiPo to JST connector on Feather. Add power management code if needed.

**Q: How do I change the device name?**
A: Edit `DEVICE_NAME` in config.h

**Q: Emotions not changing?**
A: Check thresholds in config.h. Room conditions might be too stable. Try manual tests.
