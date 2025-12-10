"""
Simple analytics for Genius Loci.
Calculates basic statistics from existing database snapshots.
"""
import numpy as np
from typing import Dict, List, Optional
from datetime import datetime
from air_quality import AirQualityMapper


class LocationAnalytics:
    """Simple analytics for a location's environmental data"""

    def __init__(self, db_connection):
        self.db = db_connection

    def get_visit_summary(self, location_id: int, days: int = 30) -> Dict:
        """
        Get summary statistics for all visits to a location.

        Args:
            location_id: Database location ID
            days: How many days back to look

        Returns:
            Dictionary with statistics and time-series data
        """
        # Fetch all environmental readings for this location
        readings = self._fetch_environmental_readings(location_id, days)

        if not readings:
            return {
                'error': 'No data available for this location',
                'location_id': location_id
            }

        # Helper function to safely convert to float
        def safe_float(value):
            if value is None:
                return None
            try:
                return float(value)
            except (ValueError, TypeError):
                return None

        # Calculate statistics (convert to float, filter out invalid values)
        temps = [v for v in (safe_float(r['temperature']) for r in readings) if v is not None]
        humidities = [v for v in (safe_float(r['humidity']) for r in readings) if v is not None]
        pressures = [v for v in (safe_float(r['pressure']) for r in readings) if v is not None]
        air_qualities = [v for v in (safe_float(r['air_quality']) for r in readings) if v is not None]

        # Helper function to convert timestamp to ISO string
        def to_iso_string(timestamp):
            if timestamp is None:
                return None
            if isinstance(timestamp, str):
                return timestamp
            return timestamp.isoformat()

        result = {
            'location_id': location_id,
            'period_days': days,
            'total_visits': len(readings),
            'date_range': {
                'start': to_iso_string(readings[0]['timestamp']) if readings else None,
                'end': to_iso_string(readings[-1]['timestamp']) if readings else None
            },
            'statistics': {},
            'time_series': []
        }

        # Temperature statistics
        if temps:
            result['statistics']['temperature'] = {
                'mean': round(float(np.mean(temps)), 2),
                'median': round(float(np.median(temps)), 2),
                'min': round(float(np.min(temps)), 2),
                'max': round(float(np.max(temps)), 2),
                'std': round(float(np.std(temps)), 2),
                'unit': '°C'
            }

        # Humidity statistics
        if humidities:
            result['statistics']['humidity'] = {
                'mean': round(float(np.mean(humidities)), 2),
                'median': round(float(np.median(humidities)), 2),
                'min': round(float(np.min(humidities)), 2),
                'max': round(float(np.max(humidities)), 2),
                'std': round(float(np.std(humidities)), 2),
                'unit': '%'
            }

        # Pressure statistics
        if pressures:
            result['statistics']['pressure'] = {
                'mean': round(float(np.mean(pressures)), 2),
                'median': round(float(np.median(pressures)), 2),
                'min': round(float(np.min(pressures)), 2),
                'max': round(float(np.max(pressures)), 2),
                'std': round(float(np.std(pressures)), 2),
                'unit': 'hPa'
            }

        # Air quality statistics (raw resistance + IAQ)
        if air_qualities:
            # Calculate IAQ values for all readings
            iaq_values = [AirQualityMapper.resistance_to_iaq(aq) for aq in air_qualities]
            mean_iaq = int(np.mean(iaq_values))
            iaq_category = AirQualityMapper.get_category(mean_iaq)

            result['statistics']['air_quality'] = {
                'mean': round(float(np.mean(air_qualities)), 2),
                'median': round(float(np.median(air_qualities)), 2),
                'min': round(float(np.min(air_qualities)), 2),
                'max': round(float(np.max(air_qualities)), 2),
                'std': round(float(np.std(air_qualities)), 2),
                'unit': 'kΩ',
                # Add IAQ information
                'iaq': {
                    'mean': mean_iaq,
                    'category': iaq_category['category'],
                    'emoji': iaq_category['emoji'],
                    'color': iaq_category['color'],
                    'description': iaq_category['description']
                }
            }

        # Time series data for charting (with IAQ enrichment)
        result['time_series'] = []
        for r in readings:
            data_point = {
                'timestamp': to_iso_string(r['timestamp']),
                'temperature': r['temperature'],
                'humidity': r['humidity'],
                'pressure': r['pressure'],
                'air_quality': r['air_quality']
            }

            # Add IAQ if air_quality is present
            if r['air_quality'] is not None:
                iaq = AirQualityMapper.resistance_to_iaq(r['air_quality'])
                data_point['iaq'] = iaq
                data_point['iaq_category'] = AirQualityMapper.get_category(iaq)['category']

            result['time_series'].append(data_point)

        return result

    def get_biodiversity_summary(self, location_id: int, days: int = 30) -> Dict:
        """
        Get biodiversity summary (separate from environmental data).

        Args:
            location_id: Database location ID
            days: How many days back to look

        Returns:
            Dictionary with biodiversity statistics
        """
        import logging
        logger = logging.getLogger(__name__)

        bio_data = self._fetch_biodiversity_snapshots(location_id, days)

        logger.info(f"🔍 _fetch_biodiversity_snapshots returned {len(bio_data) if bio_data else 0} records for location {location_id}")
        if bio_data:
            logger.debug(f"First record: {bio_data[0] if bio_data else None}")

        if not bio_data:
            logger.warning(f"❌ Query returned empty list for location {location_id}")
            return {
                'error': 'No biodiversity data available',
                'location_id': location_id
            }

        # Filter out any header rows that got inserted as data (column names stored as values)
        bio_data = [b for b in bio_data if b.get('species_count') not in ['species_count', None, '']]

        logger.info(f"After filtering header rows: {len(bio_data)} valid records remain")

        # Helper function to safely convert to int
        def safe_int(value):
            if value is None:
                return None
            try:
                return int(value)
            except (ValueError, TypeError):
                return None

        species_counts = [v for v in (safe_int(b['species_count']) for b in bio_data) if v is not None and v > 0]

        # If no valid species data, return early
        if not species_counts:
            return {
                'error': 'No biodiversity data available',
                'location_id': location_id,
                'total_observations': 0
            }

        # Count class distribution (skip invalid/placeholder values and headers)
        class_distribution = {}
        for snapshot in bio_data:
            dominant_class = snapshot.get('dominant_class', 'Unknown')
            # Skip if it's a column header, placeholder, or invalid
            if dominant_class and dominant_class not in ['dominant_class', 'Unknown', '', None]:
                class_distribution[dominant_class] = class_distribution.get(dominant_class, 0) + 1

        return {
            'location_id': location_id,
            'total_observations': len(bio_data),
            'species_count': {
                'mean': round(float(np.mean(species_counts)), 2) if species_counts else 0,
                'min': int(np.min(species_counts)) if species_counts else 0,
                'max': int(np.max(species_counts)) if species_counts else 0
            },
            'class_distribution': class_distribution,
            'dominant_class': max(class_distribution, key=class_distribution.get) if class_distribution else 'Unknown'
        }

    def _fetch_environmental_readings(self, location_id: int, days: int) -> List[Dict]:
        """Fetch environmental readings from database"""
        with self.db.get_connection() as conn:
            with conn.cursor() as cur:
                # Use string formatting for INTERVAL since PostgreSQL doesn't support parameter substitution there
                cur.execute(f"""
                    SELECT
                        timestamp,
                        temperature,
                        humidity,
                        pressure,
                        air_quality
                    FROM environmental_readings
                    WHERE location_id = %s
                    AND timestamp > NOW() - INTERVAL '{days} days'
                    ORDER BY timestamp ASC
                """, (location_id,))

                rows = cur.fetchall()

                # RealDictCursor already returns dicts, no need to manually construct them
                return rows

    def _fetch_biodiversity_snapshots(self, location_id: int, days: int) -> List[Dict]:
        """Fetch biodiversity snapshots from database"""
        import logging
        logger = logging.getLogger(__name__)

        try:
            with self.db.get_connection() as conn:
                with conn.cursor() as cur:
                    # Use string formatting for INTERVAL since PostgreSQL doesn't support parameter substitution there
                    query = f"""
                        SELECT
                            timestamp,
                            species_count,
                            dominant_class,
                            species_data
                        FROM biodiversity_snapshots
                        WHERE location_id = %s
                        AND timestamp > NOW() - INTERVAL '{days} days'
                        ORDER BY timestamp ASC
                    """
                    logger.debug(f"Executing query: {query} with location_id={location_id}")

                    cur.execute(query, (location_id,))

                    rows = cur.fetchall()

                    logger.info(f"Query returned {len(rows)} rows")
                    if rows:
                        logger.debug(f"Sample row type: {type(rows[0])}, keys: {rows[0].keys() if hasattr(rows[0], 'keys') else 'N/A'}")

                    # RealDictCursor already returns dicts, no need to manually construct them
                    return rows
        except Exception as e:
            logger.error(f"❌ Database query error: {e}", exc_info=True)
            return []
