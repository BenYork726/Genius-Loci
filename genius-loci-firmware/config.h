// ============================================
// GENIUS LOCI - CONFIGURATION
// ============================================

#ifndef CONFIG_H
#define CONFIG_H

// ============================================
// BLE CONFIGURATION
// ============================================

#define DEVICE_NAME "ESP32-GeniusLoci"

// Standard Environmental Sensing Service UUID
#define ENV_SENSING_SERVICE_UUID "0000181a-0000-1000-8000-00805f9b34fb"

// Characteristic UUIDs (must match ble.js on website!)
#define TEMP_CHAR_UUID     "00002a6e-0000-1000-8000-00805f9b34fb"  // Temperature
#define HUMIDITY_CHAR_UUID "00002a6f-0000-1000-8000-00805f9b34fb"  // Humidity
#define PRESSURE_CHAR_UUID "00002a6d-0000-1000-8000-00805f9b34fb"  // Pressure
#define GAS_CHAR_UUID      "beb5483e-36e1-4688-b7f5-ea07361b26a8"  // Gas/Air Quality (custom)

// ============================================
// SENSOR CONFIGURATION (BME680)
// ============================================

#define BME680_I2C_ADDR 0x77  // or 0x76, check your module
#define SENSOR_READ_INTERVAL 2000  // Read every 2 seconds (ms)

// Sensor calibration offsets (adjust if needed)
#define TEMP_OFFSET 0.0
#define HUMIDITY_OFFSET 0.0
#define PRESSURE_OFFSET 0.0

// ============================================
// DISPLAY CONFIGURATION (240x135 TFT)
// ============================================

// Display dimensions
#define SCREEN_WIDTH  240
#define SCREEN_HEIGHT 135

// TFT_eSPI uses User_Setup.h for pin configuration
// But we define layout constants here

// Color Scheme - Genius Loci Theme!
#define COLOR_BG        0x2965  // Dark forest green (#2d5016)
#define COLOR_TEXT      0xE71C  // Light gray-green (#e0e0e0)
#define COLOR_ACCENT    0xAD95  // Pale green (#a3c293)
#define COLOR_EYE       0xFFFF  // White for eyes
#define COLOR_PUPIL     0x0000  // Black for pupils

// Layout positions
#define EYES_Y          50      // Vertical center of eyes
#define EYE_SPACING     80      // Distance between eye centers
#define LEFT_EYE_X      80      // Left eye X position
#define RIGHT_EYE_X     160     // Right eye X position

// Eye sizes
#define EYE_WIDTH       30
#define EYE_HEIGHT      40

// ============================================
// EMOTION ENGINE CONFIGURATION
// ============================================

// Emotion types
enum Emotion {
  CONTENT,      // o   o  - Comfortable conditions
  ALERT,        // O   O  - Rapid changes detected
  CALM,         // -   -  - Cool, stable, calm
  CURIOUS,      // -   o  - One anomaly detected
  STRESSED,     // °   °  - Multiple uncomfortable conditions
  OVERWHELMED,  // x   x  - Very poor air quality
  BLINKING      // -   -  - Animation state
};

// Comfort thresholds
#define TEMP_MIN_COMFORT    18.0
#define TEMP_MAX_COMFORT    24.0
#define HUMIDITY_MIN_COMFORT 40.0
#define HUMIDITY_MAX_COMFORT 60.0
#define GAS_GOOD_THRESHOLD   50000  // Ohms - higher = cleaner air
#define GAS_POOR_THRESHOLD   10000  // Ohms - below this = bad air

// Change detection thresholds
#define TEMP_RAPID_CHANGE    2.0   // °C
#define PRESSURE_RAPID_CHANGE 5.0  // hPa
#define HUMIDITY_RAPID_CHANGE 10.0 // %

// Animation timing
#define BLINK_INTERVAL      5000   // Blink every 5 seconds (ms)
#define BLINK_DURATION      200    // Blink lasts 200ms
#define EMOTION_TRANSITION  300    // Smooth transition time (ms)

// ============================================
// SYSTEM CONFIGURATION
// ============================================

#define SERIAL_BAUD 115200
#define DEBUG_MODE true  // Set to false for production

// Debug macro
#if DEBUG_MODE
  #define DEBUG_PRINT(x) Serial.print(x)
  #define DEBUG_PRINTLN(x) Serial.println(x)
#else
  #define DEBUG_PRINT(x)
  #define DEBUG_PRINTLN(x)
#endif

#endif // CONFIG_H
