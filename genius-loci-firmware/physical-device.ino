#include <Wire.h>
#include <Adafruit_Sensor.h>
#include <Adafruit_BME680.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ST7789.h>
#include <SPI.h>

// BLE Headers
#include <BLEDevice.h>
#include <BLEServer.h>
#include <BLEUtils.h>
#include <BLE2902.h>

// BME680 sensor object
Adafruit_BME680 bme;

// ============================================
// HARDWARE PINS (Adafruit Feather ESP32-S3 TFT)
// ============================================
#define TFT_CS        7
#define TFT_RST       40
#define TFT_DC        39
#define TFT_BACKLIGHT 45
// Create display object (135x240 pixels)
// DECLARED HERE, DEFINED LATER
extern Adafruit_ST7789 tft;
// Create display object (135x240 pixels)

// ============================================
// BLE CONFIGURATION
// ============================================

#define DEVICE_NAME "ESP32-GeniusLoci"

// UUIDs
#define ENV_SENSING_SERVICE_UUID "0000181a-0000-1000-8000-00805f9b34fb"
#define TEMP_CHAR_UUID      "00002a6e-0000-1000-8000-00805f9b34fb"
#define HUMIDITY_CHAR_UUID  "00002a6f-0000-1000-8000-00805f9b34fb"
#define PRESSURE_CHAR_UUID  "00002a6d-0000-1000-8000-00805f9b34fb"
#define GAS_CHAR_UUID       "beb5483e-36e1-4688-b7f5-ea07361b26a8"

// BLE objects
BLEServer* pServer = nullptr;
BLEService* pService = nullptr;
BLECharacteristic* pTempChar = nullptr;
BLECharacteristic* pHumidityChar = nullptr;
BLECharacteristic* pPressureChar = nullptr;
BLECharacteristic* pGasChar = nullptr;

bool deviceConnected = false;

// ============================================
// EMOTION SYSTEM
// ============================================

enum Emotion { CONTENT, ALERT, CALM, CURIOUS, STRESSED, OVERWHELMED };
Emotion currentEmotion = CONTENT;

// Previous readings
float lastTemp = 0.0;
float lastHumidity = 0.0;
float lastPressure = 0.0;

// Comfort thresholds
#define TEMP_MIN_COMFORT    18.0
#define TEMP_MAX_COMFORT    24.0
#define HUMIDITY_MIN_COMFORT 40.0
#define HUMIDITY_MAX_COMFORT 60.0
#define GAS_GOOD_THRESHOLD   50000   // Ohms (Higher is better)
#define GAS_POOR_THRESHOLD   10000   // Ohms

// Change detection
#define TEMP_RAPID_CHANGE     2.0    // °C
#define HUMIDITY_RAPID_CHANGE 10.0   // %
#define PRESSURE_RAPID_CHANGE 5.0    // hPa

// ============================================
// FORWARD DECLARATIONS
// ============================================
void initBLE();
void updateBLE();
void displayReadings();
void drawEyes(Emotion emotion);
Emotion determineEmotion();

// ============================================
// BLE CALLBACKS
// ============================================

class MyServerCallbacks: public BLEServerCallbacks {
  void onConnect(BLEServer* pServer) {
    deviceConnected = true;
    Serial.println("BLE Client connected!");
  }

  void onDisconnect(BLEServer* pServer) {
    deviceConnected = false;
    Serial.println("BLE Client disconnected");
    delay(500); 
    pServer->startAdvertising();
  }
};

// === SECURITY CALLBACKS ===
class MySecurity : public BLESecurityCallbacks {
  uint32_t onPassKeyRequest(){
    return 123456; 
  }
  
  void onPassKeyNotify(uint32_t pass_key){
    tft.fillScreen(ST77XX_BLUE);
    tft.setTextSize(2);
    tft.setTextColor(ST77XX_WHITE);
    tft.setCursor(10, 10);
    tft.println("Pairing Req:");
    tft.setTextSize(3);
    tft.setCursor(10, 50);
    tft.println(pass_key);
  }

  bool onConfirmPIN(uint32_t pass_key){
    return true; 
  }

  bool onSecurityRequest(){
    return true;
  }
}; 

// ============================================
// SETUP
// ============================================
Adafruit_ST7789 tft = Adafruit_ST7789(TFT_CS, TFT_DC, TFT_RST);

void setup() {
  Serial.begin(115200);
  delay(1000); 
  
  // 1. Initialize TFT
  pinMode(TFT_BACKLIGHT, OUTPUT);
  digitalWrite(TFT_BACKLIGHT, HIGH); 
  
  tft.init(135, 240); 
  tft.setRotation(1); 
  tft.fillScreen(ST77XX_BLACK);
  
  // Splash Screen
  tft.setTextSize(2);
  tft.setTextColor(ST77XX_WHITE);
  tft.setCursor(10, 10);
  tft.println("Genius Loci");
  tft.setTextSize(1);
  tft.setCursor(10, 35);
  tft.println("Initializing sensor...");

  // 2. Initialize Sensor
  if (!bme.begin(0x76)) {
    tft.setTextColor(ST77XX_RED);
    tft.setCursor(10, 55);
    tft.println("Sensor missing!");
    delay(2000);
  } else {
    // Configure BME680
    bme.setTemperatureOversampling(BME680_OS_8X);
    bme.setHumidityOversampling(BME680_OS_2X);
    bme.setPressureOversampling(BME680_OS_4X);
    bme.setIIRFilterSize(BME680_FILTER_SIZE_3);
    bme.setGasHeater(320, 150);
    tft.setTextColor(ST77XX_GREEN);
    tft.setCursor(10, 55);
    tft.println("Sensor Ready!");
  }
  
  delay(1000);

  // 3. Initialize BLE
  initBLE();

  tft.fillScreen(ST77XX_BLACK);
}

// ============================================
// LOOP
// ============================================

void loop() {
  // Save previous readings for change detection *before* reading the new values
  lastTemp = bme.temperature;
  lastHumidity = bme.humidity;
  lastPressure = bme.pressure / 100.0;

  // Only perform the new reading, do NOT re-initialize the sensor
  if (!bme.performReading()) {
      Serial.println("Failed to perform reading");
  }

  currentEmotion = determineEmotion();
  updateBLE();
  displayReadings();

  delay(2000);
}

// ============================================
// HELPER FUNCTIONS
// ============================================

void initBLE() {
  BLEDevice::init(DEVICE_NAME);
  
  // === BLE SECURITY SETUP ===
  BLEDevice::setSecurityCallbacks(new MySecurity());

  BLESecurity *pSecurity = new BLESecurity();
  pSecurity->setAuthenticationMode(ESP_LE_AUTH_REQ_SC_MITM_BOND);
  pSecurity->setCapability(ESP_IO_CAP_OUT); 
  pSecurity->setInitEncryptionKey(ESP_BLE_ENC_KEY_MASK | ESP_BLE_ID_KEY_MASK);
  // ==========================

  pServer = BLEDevice::createServer();
  pServer->setCallbacks(new MyServerCallbacks());

  pService = pServer->createService(ENV_SENSING_SERVICE_UUID);

  // Add Characteristics
  pTempChar = pService->createCharacteristic(TEMP_CHAR_UUID, BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY);
  pTempChar->addDescriptor(new BLE2902());

  pHumidityChar = pService->createCharacteristic(HUMIDITY_CHAR_UUID, BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY);
  pHumidityChar->addDescriptor(new BLE2902());

  pPressureChar = pService->createCharacteristic(PRESSURE_CHAR_UUID, BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY);
  pPressureChar->addDescriptor(new BLE2902());

  pGasChar = pService->createCharacteristic(GAS_CHAR_UUID, BLECharacteristic::PROPERTY_READ | BLECharacteristic::PROPERTY_NOTIFY);
  pGasChar->addDescriptor(new BLE2902());

  pService->start();

  BLEAdvertising* pAdvertising = BLEDevice::getAdvertising();
  pAdvertising->addServiceUUID(ENV_SENSING_SERVICE_UUID);
  pAdvertising->setScanResponse(true);
  pAdvertising->setMinPreferred(0x06); 
  pAdvertising->setMinPreferred(0x12);
  BLEDevice::startAdvertising();
}

void updateBLE() {
  if (!deviceConnected) return;

  int16_t tempValue = (int16_t)(bme.temperature * 100);
  pTempChar->setValue((uint8_t*)&tempValue, 2);
  pTempChar->notify();

  uint16_t humidityValue = (uint16_t)(bme.humidity * 100);
  pHumidityChar->setValue((uint8_t*)&humidityValue, 2);
  pHumidityChar->notify();

  uint32_t pressureValue = (uint32_t)((bme.pressure / 100.0) * 10);
  pPressureChar->setValue((uint8_t*)&pressureValue, 4);
  pPressureChar->notify();

  uint32_t gasValue = (uint32_t)bme.gas_resistance;
  pGasChar->setValue((uint8_t*)&gasValue, 4);
  pGasChar->notify();
}

Emotion determineEmotion() {
  float temp = bme.temperature;
  float humidity = bme.humidity;
  float gas = bme.gas_resistance;

  bool tempComfy = (temp >= TEMP_MIN_COMFORT && temp <= TEMP_MAX_COMFORT);
  bool humidityComfy = (humidity >= HUMIDITY_MIN_COMFORT && humidity <= HUMIDITY_MAX_COMFORT);
  bool airGood = (gas > GAS_GOOD_THRESHOLD);
  bool airPoor = (gas < GAS_POOR_THRESHOLD);

  bool rapidTempChange = abs(temp - lastTemp) > TEMP_RAPID_CHANGE;
  
  if (airPoor) return OVERWHELMED;
  if (rapidTempChange) return ALERT;
  if (tempComfy && humidityComfy && airGood) return CONTENT;
  if (temp < 15 || humidity > 70) return CALM;

  int discomfortCount = 0;
  if (!tempComfy) discomfortCount++;
  if (!humidityComfy) discomfortCount++;
  if (!airGood) discomfortCount++;

  if (discomfortCount >= 2) return STRESSED;
  if (discomfortCount == 1) return CURIOUS;

  return CONTENT;
}

void drawEyes(Emotion emotion) {
  tft.setTextSize(2);
  tft.setCursor(10, 110);

  switch(emotion) {
    case CONTENT:
      tft.setTextColor(ST77XX_GREEN);
      tft.println("o     ____      o");
      break;
    case ALERT:
      tft.setTextColor(ST77XX_RED);
      tft.println("O     ____      O");
      break;
    case CALM:
      tft.setTextColor(ST77XX_BLUE);
      tft.println("-     ____      -");
      break;
    case CURIOUS:
      tft.setTextColor(ST77XX_YELLOW);
      tft.println("-     ____      o");
      break;
    case STRESSED:
      tft.setTextColor(ST77XX_ORANGE);
      tft.println(".     ____      .");
      break;
    case OVERWHELMED:
      tft.setTextColor(ST77XX_MAGENTA);
      tft.println("x     ____      x");
      break;
  }
}

// ============================================
// UPDATED DISPLAY LOGIC
// ============================================
void displayReadings() {
  tft.fillScreen(ST77XX_BLACK);
  
  tft.setTextSize(2);
  tft.setTextColor(ST77XX_CYAN);
  tft.setCursor(10, 5);
  tft.println("Genius Loci");
  
  // === Temperature ===
  tft.setTextSize(1);
  tft.setTextColor(ST77XX_WHITE);
  tft.setCursor(10, 35);
  tft.print("Temperature:");
  
  tft.setTextSize(2);
  // CHECK: Is temp in comfort zone?
  if (bme.temperature >= TEMP_MIN_COMFORT && bme.temperature <= TEMP_MAX_COMFORT) {
    tft.setTextColor(ST77XX_GREEN);
  } else {
    tft.setTextColor(ST77XX_RED);
  }
  
  tft.setCursor(10, 50);
  tft.print(bme.temperature, 1);
  tft.print(" C");
  
  // === Humidity ===
  tft.setTextSize(1);
  tft.setTextColor(ST77XX_WHITE);
  tft.setCursor(10, 75);
  tft.print("Humidity:");
  
  tft.setTextSize(2);
  // CHECK: Is humidity in comfort zone?
  if (bme.humidity >= HUMIDITY_MIN_COMFORT && bme.humidity <= HUMIDITY_MAX_COMFORT) {
    tft.setTextColor(ST77XX_GREEN);
  } else {
    tft.setTextColor(ST77XX_RED);
  }
  
  tft.setCursor(10, 90);
  tft.print(bme.humidity, 1);
  tft.print(" %");
  
  // === Air Quality (Gas) ===
  tft.setTextSize(1);
  tft.setTextColor(ST77XX_WHITE);
  tft.setCursor(130, 75);
  tft.print("Air Quality:");
  
  tft.setTextSize(2);
  // CHECK: Is Gas Resistance Good? (Higher is better)
  if (bme.gas_resistance >= GAS_GOOD_THRESHOLD) {
    tft.setTextColor(ST77XX_GREEN);
  } else {
    tft.setTextColor(ST77XX_RED);
  }
  
  tft.setCursor(130, 90);
  tft.print(bme.gas_resistance / 1000.0, 0);
  tft.print("k");

  drawEyes(currentEmotion);
}