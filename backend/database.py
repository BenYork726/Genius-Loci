"""
Database operations for Genius Loci.
Handles PostgreSQL connection and all data storage/retrieval.
"""
import psycopg2
from psycopg2.extras import RealDictCursor, Json
from datetime import datetime, timedelta
from typing import Optional, Dict, List, Tuple
import hashlib
import json
from config import Config


class Database:
    """PostgreSQL database manager for Genius Loci"""

    def __init__(self):
        self.database_url = Config.DATABASE_URL

    def get_connection(self):
        """Create a new database connection"""
        return psycopg2.connect(self.database_url, cursor_factory=RealDictCursor)

    def initialize_schema(self):
        """Create all necessary tables if they don't exist"""
        with self.get_connection() as conn:
            with conn.cursor() as cur:
                # Locations table
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS locations (
                        id SERIAL PRIMARY KEY,
                        latitude REAL NOT NULL,
                        longitude REAL NOT NULL,
                        location_hash TEXT UNIQUE NOT NULL,
                        first_reading TIMESTAMP NOT NULL DEFAULT NOW(),
                        last_reading TIMESTAMP NOT NULL DEFAULT NOW()
                    )
                """)

                # Environmental readings table
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS environmental_readings (
                        id SERIAL PRIMARY KEY,
                        location_id INTEGER REFERENCES locations(id) ON DELETE CASCADE,
                        timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
                        temperature REAL,
                        humidity REAL,
                        pressure REAL,
                        air_quality REAL
                    )
                """)

                # Create index for faster time-based queries
                cur.execute("""
                    CREATE INDEX IF NOT EXISTS idx_env_timestamp
                    ON environmental_readings(location_id, timestamp DESC)
                """)

                # Biodiversity snapshots table
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS biodiversity_snapshots (
                        id SERIAL PRIMARY KEY,
                        location_id INTEGER REFERENCES locations(id) ON DELETE CASCADE,
                        timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
                        species_data JSONB NOT NULL,
                        species_count INTEGER NOT NULL,
                        dominant_class TEXT
                    )
                """)

                # Spirit observations table
                cur.execute("""
                    CREATE TABLE IF NOT EXISTS spirit_observations (
                        id SERIAL PRIMARY KEY,
                        location_id INTEGER REFERENCES locations(id) ON DELETE CASCADE,
                        timestamp TIMESTAMP NOT NULL DEFAULT NOW(),
                        observation TEXT NOT NULL,
                        context_snapshot JSONB NOT NULL
                    )
                """)

                conn.commit()

    def hash_location(self, lat: float, lon: float) -> str:
        """
        Create a hash for a location based on rounded coordinates.
        Locations within ~100m will have the same hash.
        """
        precision = Config.LOCATION_PRECISION
        rounded_lat = round(lat, precision)
        rounded_lon = round(lon, precision)
        location_str = f"{rounded_lat},{rounded_lon}"
        return hashlib.md5(location_str.encode()).hexdigest()

    def get_or_create_location(self, lat: float, lon: float) -> int:
        """Get location_id for coordinates, creating if necessary"""
        location_hash = self.hash_location(lat, lon)

        with self.get_connection() as conn:
            with conn.cursor() as cur:
                # Try to find existing location
                cur.execute(
                    "SELECT id FROM locations WHERE location_hash = %s",
                    (location_hash,)
                )
                result = cur.fetchone()

                if result:
                    # Update last_reading timestamp
                    cur.execute(
                        "UPDATE locations SET last_reading = NOW() WHERE id = %s",
                        (result['id'],)
                    )
                    conn.commit()
                    return result['id']
                else:
                    # Create new location
                    cur.execute(
                        """
                        INSERT INTO locations (latitude, longitude, location_hash)
                        VALUES (%s, %s, %s)
                        RETURNING id
                        """,
                        (lat, lon, location_hash)
                    )
                    conn.commit()
                    return cur.fetchone()['id']

    def store_environmental_reading(self, location_id: int, sensor_data: Dict) -> int:
        """Store environmental sensor reading"""
        with self.get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO environmental_readings
                    (location_id, temperature, humidity, pressure, air_quality)
                    VALUES (%s, %s, %s, %s, %s)
                    RETURNING id
                    """,
                    (
                        location_id,
                        sensor_data.get('temperature'),
                        sensor_data.get('humidity'),
                        sensor_data.get('pressure'),
                        sensor_data.get('air_quality')
                    )
                )
                conn.commit()
                return cur.fetchone()['id']

    def store_biodiversity_snapshot(self, location_id: int, bio_data: Dict) -> int:
        """Store biodiversity snapshot"""
        species_list = bio_data.get('species', [])
        species_count = len(species_list)

        # Determine dominant class
        dominant_class = None
        if species_list:
            class_counts = {}
            for species in species_list:
                class_name = species.get('class', 'Unknown')
                class_counts[class_name] = class_counts.get(class_name, 0) + 1
            dominant_class = max(class_counts, key=class_counts.get)

        with self.get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO biodiversity_snapshots
                    (location_id, species_data, species_count, dominant_class)
                    VALUES (%s, %s, %s, %s)
                    RETURNING id
                    """,
                    (location_id, Json(species_list), species_count, dominant_class)
                )
                conn.commit()
                return cur.fetchone()['id']

    def store_spirit_observation(self, location_id: int, observation: str, context: Dict) -> int:
        """Store spirit's observation"""
        with self.get_connection() as conn:
            with conn.cursor() as cur:
                cur.execute(
                    """
                    INSERT INTO spirit_observations
                    (location_id, observation, context_snapshot)
                    VALUES (%s, %s, %s)
                    RETURNING id
                    """,
                    (location_id, observation, Json(context))
                )
                conn.commit()
                return cur.fetchone()['id']

    def get_recent_environmental_data(self, location_id: int, days: int = 7) -> List[Dict]:
        """Get environmental readings from the last N days"""
        with self.get_connection() as conn:
            with conn.cursor() as cur:
                # Use f-string for INTERVAL since PostgreSQL doesn't support parameter substitution there
                cur.execute(
                    f"""
                    SELECT temperature, humidity, pressure, air_quality, timestamp
                    FROM environmental_readings
                    WHERE location_id = %s
                    AND timestamp > NOW() - INTERVAL '{days} days'
                    ORDER BY timestamp DESC
                    """,
                    (location_id,)
                )
                return cur.fetchall()

    def get_recent_biodiversity_data(self, location_id: int, days: int = 7) -> List[Dict]:
        """Get biodiversity snapshots from the last N days"""
        with self.get_connection() as conn:
            with conn.cursor() as cur:
                # Use f-string for INTERVAL since PostgreSQL doesn't support parameter substitution there
                cur.execute(
                    f"""
                    SELECT species_data, species_count, dominant_class, timestamp
                    FROM biodiversity_snapshots
                    WHERE location_id = %s
                    AND timestamp > NOW() - INTERVAL '{days} days'
                    ORDER BY timestamp DESC
                    """,
                    (location_id,)
                )
                return cur.fetchall()

    def calculate_environmental_trends(self, location_id: int, days: int = 7) -> Dict:
        """Calculate trends in environmental data"""
        readings = self.get_recent_environmental_data(location_id, days)

        if not readings or len(readings) < 2:
            return {
                'temperature_trend': 'stable',
                'humidity_trend': 'stable',
                'air_quality_trend': 'stable',
                'has_history': False
            }

        # Compare recent average to older average
        mid_point = len(readings) // 2
        recent = readings[:mid_point]
        older = readings[mid_point:]

        def avg(data, key):
            values = [r[key] for r in data if r.get(key) is not None]
            return sum(values) / len(values) if values else None

        def trend(recent_avg, older_avg):
            if recent_avg is None or older_avg is None:
                return 'unknown'
            diff = recent_avg - older_avg
            if abs(diff) < 0.5:  # Threshold for "stable"
                return 'stable'
            return 'rising' if diff > 0 else 'falling'

        return {
            'temperature_trend': trend(avg(recent, 'temperature'), avg(older, 'temperature')),
            'humidity_trend': trend(avg(recent, 'humidity'), avg(older, 'humidity')),
            'air_quality_trend': trend(avg(recent, 'air_quality'), avg(older, 'air_quality')),
            'has_history': True,
            'days_of_data': days,
            'reading_count': len(readings)
        }

    def get_species_changes(self, location_id: int, days: int = 7) -> Dict:
        """Detect species arrivals and departures"""
        snapshots = self.get_recent_biodiversity_data(location_id, days)

        if not snapshots or len(snapshots) < 2:
            return {
                'new_species': [],
                'departed_species': [],
                'has_history': False
            }

        # Most recent snapshot
        current_species = set(s['scientificName'] for s in snapshots[0]['species_data'])

        # Aggregate older snapshots
        older_species = set()
        for snapshot in snapshots[1:]:
            older_species.update(s['scientificName'] for s in snapshot['species_data'])

        new = current_species - older_species
        departed = older_species - current_species

        return {
            'new_species': list(new)[:5],  # Limit to 5 for brevity
            'departed_species': list(departed)[:5],
            'has_history': True
        }
