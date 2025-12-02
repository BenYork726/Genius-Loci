// ===== WEB BLUETOOTH API FOR ESP32 + BME680 =====

// BLE Service and Characteristic UUIDs
// IMPORTANT: These must match your ESP32 firmware!
// Standard Environmental Sensing Service
const ENV_SENSING_SERVICE = '0000181a-0000-1000-8000-00805f9b34fb';

// Custom UUIDs for BME680 (you'll need to match these in ESP32 code)
const TEMP_CHAR_UUID = '00002a6e-0000-1000-8000-00805f9b34fb';  // Temperature
const HUMIDITY_CHAR_UUID = '00002a6f-0000-1000-8000-00805f9b34fb';  // Humidity
const PRESSURE_CHAR_UUID = '00002a6d-0000-1000-8000-00805f9b34fb';  // Pressure
const GAS_CHAR_UUID = 'beb5483e-36e1-4688-b7f5-ea07361b26a8';  // Gas/Air Quality (custom)

let bluetoothDevice = null;
let gattServer = null;
let sensorCharacteristics = {};

// Connect to ESP32
document.getElementById('connect-btn').addEventListener('click', async () => {
    try {
        updateStatus('Requesting Bluetooth device...');

        // Check if Web Bluetooth is supported
        if (!navigator.bluetooth) {
            alert('Web Bluetooth API is not supported in this browser. Please use Chrome or Edge on Android.');
            updateStatus('Web Bluetooth not supported');
            return;
        }

        // Request device (this shows browser's device picker)
        bluetoothDevice = await navigator.bluetooth.requestDevice({
            // Option 1: Filter by name (if your ESP32 broadcasts a specific name)
            filters: [
                { namePrefix: 'ESP32' },  // Matches any device starting with "ESP32"
                { namePrefix: 'Genius' }, // Or your custom name
            ],
            optionalServices: [ENV_SENSING_SERVICE]  // Allow access to this service

            // Option 2: Accept any device (use this for testing if filter doesn't work)
            // acceptAllDevices: true,
            // optionalServices: [ENV_SENSING_SERVICE]
        });

        console.log('Device selected:', bluetoothDevice.name);
        updateStatus(`Connecting to ${bluetoothDevice.name}...`);

        // Connect to GATT server
        gattServer = await bluetoothDevice.gatt.connect();
        console.log('Connected to GATT server');
        updateStatus('Connected!', true);

        // Get service
        const service = await gattServer.getPrimaryService(ENV_SENSING_SERVICE);
        console.log('Got service');

        // Get all characteristics
        try {
            sensorCharacteristics.temperature = await service.getCharacteristic(TEMP_CHAR_UUID);
            sensorCharacteristics.humidity = await service.getCharacteristic(HUMIDITY_CHAR_UUID);
            sensorCharacteristics.pressure = await service.getCharacteristic(PRESSURE_CHAR_UUID);
            sensorCharacteristics.gas = await service.getCharacteristic(GAS_CHAR_UUID);
            console.log('Got all characteristics');
        } catch (charError) {
            console.warn('Some characteristics not found:', charError);
            updateStatus('Connected, but some sensors unavailable');
        }

        // Enable buttons
        document.getElementById('connect-btn').disabled = true;
        document.getElementById('disconnect-btn').disabled = false;

        // Start reading sensor data
        startReadingSensors();

    } catch (error) {
        console.error('Connection failed:', error);
        updateStatus(`Error: ${error.message}`);
        alert(`Connection failed: ${error.message}\n\nMake sure:\n- ESP32 is powered on\n- Bluetooth is enabled on your device\n- You're using Chrome/Edge on Android`);
    }
});

// Disconnect from ESP32
document.getElementById('disconnect-btn').addEventListener('click', () => {
    if (bluetoothDevice && bluetoothDevice.gatt.connected) {
        bluetoothDevice.gatt.disconnect();
        console.log('Disconnected');
        updateStatus('Disconnected');

        // Reset UI
        document.getElementById('connect-btn').disabled = false;
        document.getElementById('disconnect-btn').disabled = true;
        clearSensorReadings();
    }
});

// Handle disconnection
function handleDisconnection(event) {
    console.log('Device disconnected');
    updateStatus('Device disconnected');
    document.getElementById('connect-btn').disabled = false;
    document.getElementById('disconnect-btn').disabled = true;
    clearSensorReadings();
}

// Read sensor data continuously
async function startReadingSensors() {
    // Read sensors every 2 seconds
    const readInterval = setInterval(async () => {
        if (!gattServer || !gattServer.connected) {
            clearInterval(readInterval);
            return;
        }

        try {
            // Read temperature
            if (sensorCharacteristics.temperature) {
                const tempValue = await sensorCharacteristics.temperature.readValue();
                const temperature = tempValue.getInt16(0, true) / 100; // Assuming temp sent as int16 * 100
                document.getElementById('temp-value').textContent = temperature.toFixed(1);
            }

            // Read humidity
            if (sensorCharacteristics.humidity) {
                const humValue = await sensorCharacteristics.humidity.readValue();
                const humidity = humValue.getUint16(0, true) / 100; // Assuming humidity sent as uint16 * 100
                document.getElementById('humidity-value').textContent = humidity.toFixed(1);
            }

            // Read pressure
            if (sensorCharacteristics.pressure) {
                const pressValue = await sensorCharacteristics.pressure.readValue();
                const pressure = pressValue.getUint32(0, true) / 10; // Assuming pressure sent as uint32 * 10
                document.getElementById('pressure-value').textContent = pressure.toFixed(1);
            }

            // Read gas resistance
            if (sensorCharacteristics.gas) {
                const gasValue = await sensorCharacteristics.gas.readValue();
                const gas = gasValue.getUint32(0, true) / 1000; // Convert to kΩ
                document.getElementById('gas-value').textContent = gas.toFixed(1);
            }

        } catch (readError) {
            console.error('Error reading sensors:', readError);
            // Don't stop the interval, just log the error
        }
    }, 2000);  // Read every 2 seconds

    // Store interval ID so we can clear it on disconnect
    bluetoothDevice.addEventListener('gattserverdisconnected', () => {
        clearInterval(readInterval);
        handleDisconnection();
    });
}

// Update connection status display
function updateStatus(message, isConnected = false) {
    const statusElement = document.getElementById('connection-status');
    statusElement.textContent = message;

    if (isConnected) {
        statusElement.classList.add('connected');
    } else {
        statusElement.classList.remove('connected');
    }
}

// Clear sensor readings
function clearSensorReadings() {
    document.getElementById('temp-value').textContent = '--';
    document.getElementById('humidity-value').textContent = '--';
    document.getElementById('pressure-value').textContent = '--';
    document.getElementById('gas-value').textContent = '--';
}

console.log('BLE script loaded. Ready to connect to ESP32!');
