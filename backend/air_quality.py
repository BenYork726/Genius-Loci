"""
Air Quality Index (IAQ) calculation from BME680 gas resistance.

The BME680 sensor measures gas resistance in kΩ (kilohms). This resistance
is inversely proportional to the concentration of Volatile Organic Compounds (VOCs).

Higher resistance = Cleaner air
Lower resistance = More polluted air

This module provides conversion from raw gas resistance to standardized
Indoor Air Quality (IAQ) index and categories.

IMPORTANT NOTES:
- This is a SIMPLIFIED conversion calibrated to empirical sensor data
- Does NOT use Bosch's proprietary BSEC algorithm (which requires sensor fusion)
- Resistance breakpoints are based on actual readings from deployed sensors
- Calibration date: December 2025, based on 242 readings (range: 11-204 kΩ)
- For production use, consider BSEC library on microcontroller for official IAQ
"""

from typing import Dict, Tuple


class AirQualityMapper:
    """
    Maps BME680 gas resistance to IAQ (Indoor Air Quality) index.

    IAQ Scale (follows BSEC standard):
        0-50:   Excellent
        51-100: Good
        101-150: Lightly polluted
        151-200: Moderately polluted
        201-250: Heavily polluted
        251-350: Severely polluted
        351-500: Extremely polluted

    Gas Resistance Ranges (calibrated from actual sensor data, Dec 2025):
        >200 kΩ:    Excellent air quality (top 2% of readings)
        170-200 kΩ: Excellent (top 10%)
        130-170 kΩ: Good (typical clean indoor air, 50-90th percentile)
        100-130 kΩ: Lightly polluted (25-50th percentile)
        50-100 kΩ:  Moderately polluted (10-25th percentile)
        25-50 kΩ:   Heavily polluted (bottom 10%)
        10-25 kΩ:   Severely polluted (bottom 2%)
        <10 kΩ:     Extremely polluted (hazardous)

    NOTE: Calibration based on 242 readings with range 11.1-204.2 kΩ
    """

    # Resistance breakpoints (kΩ) -> (IAQ_min, IAQ_max)
    # Calibrated Dec 2025 based on 242 actual sensor readings
    RESISTANCE_TO_IAQ = [
        (200, 0, 25),      # >200 kΩ = Excellent (0-25) - cleanest air observed
        (170, 25, 50),     # 170-200 kΩ = Excellent (25-50) - top 10% of readings
        (130, 50, 100),    # 130-170 kΩ = Good - typical clean indoor air
        (100, 100, 150),   # 100-130 kΩ = Lightly polluted
        (50, 150, 200),    # 50-100 kΩ = Moderately polluted
        (25, 200, 250),    # 25-50 kΩ = Heavily polluted
        (10, 250, 350),    # 10-25 kΩ = Severely polluted
        (0, 350, 500),     # <10 kΩ = Extremely polluted (hazardous)
    ]

    # IAQ categories (follows BSEC standard)
    CATEGORIES = [
        (0, 50, "Excellent", "🟢", "#4CAF50"),
        (51, 100, "Good", "🟡", "#8BC34A"),
        (101, 150, "Lightly Polluted", "🟡", "#FFC107"),
        (151, 200, "Moderately Polluted", "🟠", "#FF9800"),
        (201, 250, "Heavily Polluted", "🟠", "#FF5722"),
        (251, 350, "Severely Polluted", "🔴", "#F44336"),
        (351, 500, "Extremely Polluted", "🔴", "#B71C1C"),
    ]

    @staticmethod
    def resistance_to_iaq(resistance_kohms: float) -> int:
        """
        Convert gas resistance (kΩ) to Indoor Air Quality Index (0-500).

        Args:
            resistance_kohms: Gas resistance in kilohms (kΩ)

        Returns:
            IAQ index (0-500), where lower is better
        """
        if resistance_kohms is None:
            return None

        # Find the appropriate range
        for min_resistance, iaq_min, iaq_max in AirQualityMapper.RESISTANCE_TO_IAQ:
            if resistance_kohms >= min_resistance:
                # Handle top range (>200 kΩ) - cleanest air possible
                if min_resistance == 200:
                    return iaq_min

                # Find the previous breakpoint for interpolation
                next_breakpoint = None
                for i, (r, _, _) in enumerate(AirQualityMapper.RESISTANCE_TO_IAQ):
                    if r == min_resistance and i > 0:
                        next_breakpoint = AirQualityMapper.RESISTANCE_TO_IAQ[i-1][0]
                        break

                if next_breakpoint:
                    # Linear interpolation
                    resistance_range = next_breakpoint - min_resistance
                    iaq_range = iaq_max - iaq_min

                    normalized = (resistance_kohms - min_resistance) / resistance_range
                    normalized = min(1.0, max(0.0, normalized))  # Clamp to [0, 1]

                    iaq = iaq_min + (1 - normalized) * iaq_range  # Invert: higher R = lower IAQ
                    return int(round(iaq))

        # If resistance is extremely low (<0), cap at worst IAQ
        return 500

    @staticmethod
    def get_category(iaq: int) -> Dict[str, any]:
        """
        Get air quality category information for an IAQ value.

        Args:
            iaq: Indoor Air Quality index (0-500)

        Returns:
            Dictionary with category details:
            {
                'category': str,      # e.g., "Good"
                'emoji': str,         # e.g., "🟢"
                'color': str,         # e.g., "#4CAF50"
                'description': str,   # Detailed description
                'recommendations': list  # Health recommendations
            }
        """
        if iaq is None:
            return {
                'category': 'Unknown',
                'emoji': '❓',
                'color': '#9E9E9E',
                'description': 'Air quality data not available',
                'recommendations': ['Ensure sensor is connected and calibrated']
            }

        for min_iaq, max_iaq, category, emoji, color in AirQualityMapper.CATEGORIES:
            if min_iaq <= iaq <= max_iaq:
                return {
                    'category': category,
                    'emoji': emoji,
                    'color': color,
                    'description': AirQualityMapper._get_description(category),
                    'recommendations': AirQualityMapper._get_recommendations(category)
                }

        # Handle out of range
        if iaq > 500:
            return {
                'category': 'Hazardous',
                'emoji': '☠️',
                'color': '#000000',
                'description': 'Air quality is hazardous',
                'recommendations': ['Evacuate area immediately', 'Seek fresh air']
            }

        return AirQualityMapper.CATEGORIES[0]  # Default to Excellent

    @staticmethod
    def _get_description(category: str) -> str:
        """Get detailed description for category."""
        descriptions = {
            'Excellent': 'Air quality is excellent. No health concerns.',
            'Good': 'Air quality is good. Suitable for everyone.',
            'Lightly Polluted': 'Air quality is acceptable. Sensitive individuals should consider limiting prolonged outdoor activities.',
            'Moderately Polluted': 'Air quality is moderate. Sensitive groups may experience minor health effects.',
            'Heavily Polluted': 'Air quality is unhealthy. Everyone may begin to experience health effects.',
            'Severely Polluted': 'Air quality is very unhealthy. Health alert: serious health effects for everyone.',
            'Extremely Polluted': 'Air quality is hazardous. Health warnings of emergency conditions.',
        }
        return descriptions.get(category, 'Air quality data unavailable.')

    @staticmethod
    def _get_recommendations(category: str) -> list:
        """Get health recommendations for category."""
        recommendations = {
            'Excellent': [
                'Great conditions for outdoor activities',
                'No special precautions needed'
            ],
            'Good': [
                'Suitable for all outdoor activities',
                'Good ventilation recommended'
            ],
            'Lightly Polluted': [
                'Sensitive individuals should limit prolonged outdoor activities',
                'Consider opening windows for ventilation'
            ],
            'Moderately Polluted': [
                'Reduce prolonged outdoor exertion',
                'Sensitive groups should stay indoors',
                'Use air purifier if available'
            ],
            'Heavily Polluted': [
                'Avoid outdoor activities',
                'Everyone should limit time outside',
                'Use air purifier and keep windows closed'
            ],
            'Severely Polluted': [
                'Stay indoors',
                'Avoid all outdoor activities',
                'Use N95 mask if you must go outside'
            ],
            'Extremely Polluted': [
                'Health emergency - stay indoors',
                'Seek medical attention if experiencing symptoms',
                'Evacuate to cleaner air if possible'
            ],
        }
        return recommendations.get(category, ['Monitor air quality closely'])

    @staticmethod
    def enrich_reading(reading: Dict) -> Dict:
        """
        Enrich environmental reading with IAQ calculation and category.

        Args:
            reading: Dict with 'air_quality' in kΩ

        Returns:
            Enhanced dict with 'iaq', 'iaq_category', etc.
        """
        gas_resistance = reading.get('air_quality')

        if gas_resistance is None:
            reading['iaq'] = None
            reading['iaq_category'] = AirQualityMapper.get_category(None)
            return reading

        # Calculate IAQ
        iaq = AirQualityMapper.resistance_to_iaq(gas_resistance)
        category_info = AirQualityMapper.get_category(iaq)

        # Add to reading
        reading['iaq'] = iaq
        reading['iaq_category'] = category_info['category']
        reading['iaq_emoji'] = category_info['emoji']
        reading['iaq_color'] = category_info['color']
        reading['iaq_description'] = category_info['description']
        reading['iaq_recommendations'] = category_info['recommendations']

        return reading


def test_mapping():
    """Test the air quality mapping with various resistance values."""
    print("BME680 Gas Resistance to IAQ Mapping Test")
    print("=" * 80)

    test_values = [600, 500, 450, 400, 350, 300, 250, 200, 150, 100, 75, 50, 25, 10]

    for resistance in test_values:
        iaq = AirQualityMapper.resistance_to_iaq(resistance)
        category = AirQualityMapper.get_category(iaq)

        print(f"\n{resistance:>4} kΩ → IAQ {iaq:>3} | {category['emoji']} {category['category']}")
        print(f"         {category['description']}")

    print("\n" + "=" * 80)


if __name__ == '__main__':
    test_mapping()
