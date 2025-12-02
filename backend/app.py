"""
Genius Loci Flask Backend
Main application server for spirit communication.
"""
from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import os
import logging
from datetime import datetime

from config import Config
from database import Database
from claude_client import SpiritVoice

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Initialize Flask app
app = Flask(__name__, static_folder='../.')
app.config.from_object(Config)

# Enable CORS for development (Render will handle this in production)
# Allow requests from localhost:8000 (frontend) to localhost:5001 (backend)
CORS(app, resources={
    r"/api/*": {
        "origins": ["http://localhost:8000", "http://127.0.0.1:8000"],
        "methods": ["GET", "POST", "OPTIONS"],
        "allow_headers": ["Content-Type"]
    },
    r"/health": {
        "origins": "*"
    }
})

# Initialize database and Claude client
db = Database()
spirit = SpiritVoice()

# Initialize database schema on startup
try:
    db.initialize_schema()
    logger.info("Database schema initialized successfully")
except Exception as e:
    logger.error(f"Failed to initialize database: {e}")
    raise


@app.route('/')
def index():
    """Serve the main HTML file"""
    return send_from_directory('..', 'index2.html')


@app.route('/<path:path>')
def serve_static(path):
    """Serve static files (JS, CSS, images)"""
    return send_from_directory('..', path)


@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint for monitoring"""
    return jsonify({
        'status': 'healthy',
        'timestamp': datetime.utcnow().isoformat(),
        'service': 'genius-loci-backend'
    })


@app.route('/api/speak', methods=['POST'])
def speak_with_spirit():
    """
    Main endpoint for spirit communication.

    Expected JSON payload:
    {
        "location": {
            "latitude": 40.7128,
            "longitude": -74.0060
        },
        "sensors": {
            "temperature": 22.5,
            "humidity": 65.0,
            "pressure": 1013.25,
            "air_quality": 150.0
        },
        "biodiversity": {
            "species": [...],  // Array of species objects
            "count": 42
        }
    }

    Returns:
    {
        "message": "The spirit's observation...",
        "timestamp": "2025-01-15T12:00:00Z",
        "location_id": 123
    }
    """
    try:
        # Parse request data
        data = request.get_json()

        if not data:
            return jsonify({'error': 'No data provided'}), 400

        # Extract location
        location = data.get('location', {})
        lat = location.get('latitude')
        lon = location.get('longitude')

        if lat is None or lon is None:
            return jsonify({'error': 'Location (latitude, longitude) required'}), 400

        # Extract sensor data
        sensors = data.get('sensors', {})

        # Extract biodiversity data
        biodiversity = data.get('biodiversity', {})
        species_list = biodiversity.get('species', [])

        logger.info(f"Spirit invocation at ({lat}, {lon}) with {len(species_list)} species")

        # Get or create location in database
        location_id = db.get_or_create_location(lat, lon)

        # Store environmental reading (if sensor data provided)
        if sensors:
            db.store_environmental_reading(location_id, sensors)

        # Store biodiversity snapshot (if species data provided)
        if species_list:
            db.store_biodiversity_snapshot(location_id, biodiversity)

        # Retrieve recent history and calculate trends
        trends = db.calculate_environmental_trends(location_id, Config.MEMORY_DAYS)
        species_changes = db.get_species_changes(location_id, Config.MEMORY_DAYS)

        # Prepare biodiversity context for Claude
        bio_context = {
            'species_count': len(species_list),
            'dominant_class': biodiversity.get('dominant_class', 'Unknown'),
            'species': species_list
        }

        # Generate spirit's observation
        observation = spirit.quick_speak(
            lat=lat,
            lon=lon,
            sensors=sensors,
            biodiversity=bio_context,
            trends=trends,
            species_changes=species_changes
        )

        # Store the observation
        context_snapshot = {
            'sensors': sensors,
            'biodiversity': bio_context,
            'trends': trends,
            'species_changes': species_changes
        }
        db.store_spirit_observation(location_id, observation, context_snapshot)

        logger.info(f"Spirit spoke: {observation[:50]}...")

        # Return response
        return jsonify({
            'message': observation,
            'timestamp': datetime.utcnow().isoformat(),
            'location_id': location_id,
            'has_history': trends.get('has_history', False)
        })

    except Exception as e:
        logger.error(f"Error in speak_with_spirit: {e}", exc_info=True)
        return jsonify({
            'error': 'Failed to commune with spirit',
            'details': str(e)
        }), 500


@app.route('/api/history/<int:location_id>', methods=['GET'])
def get_location_history(location_id):
    """
    Get historical observations for a location.

    Optional query params:
    - days: Number of days to look back (default: 30)
    """
    try:
        days = request.args.get('days', 30, type=int)

        with db.get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    SELECT observation, timestamp, context_snapshot
                    FROM spirit_observations
                    WHERE location_id = %s
                    AND timestamp > NOW() - INTERVAL '%s days'
                    ORDER BY timestamp DESC
                    LIMIT 50
                    """,
                    (location_id, days)
                )
                observations = cur.fetchall()

        return jsonify({
            'location_id': location_id,
            'days': days,
            'observations': observations
        })

    except Exception as e:
        logger.error(f"Error fetching history: {e}")
        return jsonify({'error': str(e)}), 500


@app.errorhandler(404)
def not_found(e):
    """Handle 404 errors"""
    return jsonify({'error': 'Endpoint not found'}), 404


@app.errorhandler(500)
def server_error(e):
    """Handle 500 errors"""
    logger.error(f"Server error: {e}")
    return jsonify({'error': 'Internal server error'}), 500


if __name__ == '__main__':
    # This block only runs for local development
    # Render will use gunicorn to run the app in production
    port = int(os.getenv('PORT', 5000))
    app.run(host='0.0.0.0', port=port, debug=Config.DEBUG)
