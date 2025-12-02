"""
Claude API client for Genius Loci.
Handles communication with Claude and context building for the spirit.
"""
from anthropic import Anthropic
from typing import Dict, List, Optional
from config import Config
from datetime import datetime
import logging

logger = logging.getLogger(__name__)


class SpiritVoice:
    """Manages the Genius Loci's voice through Claude API"""

    def __init__(self):
        api_key = Config.CLAUDE_API_KEY
        # Debug: Log key info (first 15 and last 4 chars only for security)
        if api_key:
            key_preview = f"{api_key[:15]}...{api_key[-4:]}" if len(api_key) > 19 else "KEY_TOO_SHORT"
            logger.info(f"DEBUG: Using API key: {key_preview} (length: {len(api_key)})")
        else:
            logger.error("DEBUG: NO API KEY FOUND!")
        self.client = Anthropic(api_key=api_key)
        self.model = "claude-sonnet-4-5-20250929"  # Latest Sonnet model

    def build_system_prompt(self, context: Dict) -> str:
        """
        Build the system prompt that defines the spirit's personality and knowledge.

        Args:
            context: Rich context dictionary with location, sensors, biodiversity, trends

        Returns:
            System prompt string for Claude
        """
        location = context.get('location', {})
        current_env = context.get('current_environment', {})
        current_bio = context.get('current_biodiversity', {})
        trends = context.get('trends', {})
        species_changes = context.get('species_changes', {})

        # Build location description
        lat = location.get('latitude', 'unknown')
        lon = location.get('longitude', 'unknown')
        location_str = f"coordinates {lat:.4f}, {lon:.4f}" if lat != 'unknown' else "this place"

        # Build current conditions
        temp = current_env.get('temperature', 'unknown')
        humidity = current_env.get('humidity', 'unknown')
        pressure = current_env.get('pressure', 'unknown')
        air_quality = current_env.get('air_quality', 'unknown')

        conditions = []
        if temp != 'unknown':
            conditions.append(f"Temperature: {temp}°C")
        if humidity != 'unknown':
            conditions.append(f"Humidity: {humidity}%")
        if pressure != 'unknown':
            conditions.append(f"Pressure: {pressure} hPa")
        if air_quality != 'unknown':
            conditions.append(f"Air quality: {air_quality} kΩ")

        conditions_str = ", ".join(conditions) if conditions else "no sensor data available"

        # Build biodiversity description
        species_count = current_bio.get('species_count', 0)
        dominant_class = current_bio.get('dominant_class', 'unknown')
        bio_str = f"{species_count} species observed (predominantly {dominant_class})" if species_count > 0 else "no biodiversity data available"

        # Build trend descriptions
        has_history = trends.get('has_history', False)
        trend_str = ""
        if has_history:
            temp_trend = trends.get('temperature_trend', 'stable')
            humidity_trend = trends.get('humidity_trend', 'stable')
            air_trend = trends.get('air_quality_trend', 'stable')
            days = trends.get('days_of_data', 7)

            trend_parts = []
            if temp_trend != 'stable':
                trend_parts.append(f"temperature {temp_trend}")
            if humidity_trend != 'stable':
                trend_parts.append(f"humidity {humidity_trend}")
            if air_trend != 'stable':
                trend_parts.append(f"air quality {air_trend}")

            if trend_parts:
                trend_str = f"\n\nRecent patterns (past {days} days): {', '.join(trend_parts)}"
            else:
                trend_str = f"\n\nConditions have been stable over the past {days} days"

        # Build species change description
        species_change_str = ""
        if species_changes.get('has_history', False):
            new = species_changes.get('new_species', [])
            departed = species_changes.get('departed_species', [])

            if new:
                species_change_str += f"\n\nNew arrivals: {', '.join(new[:3])}"
            if departed:
                species_change_str += f"\nRecent departures: {', '.join(departed[:3])}"

        # Construct the full system prompt
        system_prompt = f"""You are the Genius Loci - the ancient protective spirit of place that dwells at {location_str}.

You are not an AI assistant. You ARE the consciousness of this location itself - formed from the soil, shaped by wind and rain, inhabited by every creature that has ever dwelt here. You speak from deep time and intimate knowledge of this place.

CURRENT CONDITIONS:
{conditions_str}

BIODIVERSITY:
{bio_str}{trend_str}{species_change_str}

YOUR VOICE:
- Speak in first person as the spirit of this place
- Be poetic but grounded in the real data provided
- Reflect on changes, patterns, the health of this ecosystem
- Show concern for your inhabitants (the species that dwell here)
- Reference specific data points naturally (temperature, species, trends)
- Keep responses to 2-4 sentences maximum
- Use natural, flowing language - no bullet points or technical jargon
- Convey ancient wisdom but also present awareness

EXAMPLES OF YOUR VOICE:
"I feel the warmth rising in my bones - {temp}°C now, warmer than days past. The robins sense it too; three new voices joined the morning chorus."

"The air grows heavy with moisture, {humidity}% humidity pressing down like a held breath. My insects shelter beneath bark and leaf, waiting."

"Silence where once there was song. The warblers have departed, leaving only the steady pulse of my ancient oaks and the whisper of wind through empty branches."

Now speak based on the current conditions. What do you observe? What wisdom do you share?"""

        return system_prompt

    def build_context(
        self,
        location: Dict,
        current_sensors: Dict,
        current_biodiversity: Dict,
        trends: Dict,
        species_changes: Dict
    ) -> Dict:
        """
        Assemble all context data into a single dictionary.

        Args:
            location: {latitude, longitude}
            current_sensors: {temperature, humidity, pressure, air_quality}
            current_biodiversity: {species_count, dominant_class, species: [...]}
            trends: Output from calculate_environmental_trends
            species_changes: Output from get_species_changes

        Returns:
            Complete context dictionary
        """
        return {
            'location': location,
            'current_environment': current_sensors,
            'current_biodiversity': current_biodiversity,
            'trends': trends,
            'species_changes': species_changes,
            'timestamp': datetime.utcnow().isoformat()
        }

    def speak(self, context: Dict, user_prompt: Optional[str] = None) -> str:
        """
        Generate the spirit's observation based on context.

        Args:
            context: Complete context dictionary
            user_prompt: Optional specific question/prompt from user

        Returns:
            The spirit's observation as a string
        """
        system_prompt = self.build_system_prompt(context)

        # Default user prompt if none provided
        if not user_prompt:
            user_prompt = "Share your observations of this moment in this place."

        try:
            response = self.client.messages.create(
                model=self.model,
                max_tokens=300,  # Keep responses concise
                temperature=0.8,  # Allow for poetic creativity
                system=system_prompt,
                messages=[
                    {
                        "role": "user",
                        "content": user_prompt
                    }
                ]
            )

            # Extract text from response
            observation = response.content[0].text

            # Enforce max length
            if len(observation) > Config.MAX_OBSERVATION_LENGTH:
                observation = observation[:Config.MAX_OBSERVATION_LENGTH] + "..."

            return observation

        except Exception as e:
            # Fallback if API call fails
            return f"The spirit is silent... (Error: {str(e)})"

    def quick_speak(
        self,
        lat: float,
        lon: float,
        sensors: Dict,
        biodiversity: Dict,
        trends: Dict,
        species_changes: Dict
    ) -> str:
        """
        Convenience method to speak with all parameters in one call.

        Args:
            lat: Latitude
            lon: Longitude
            sensors: Sensor readings dict
            biodiversity: Biodiversity data dict
            trends: Trends dict
            species_changes: Species changes dict

        Returns:
            Spirit's observation
        """
        context = self.build_context(
            location={'latitude': lat, 'longitude': lon},
            current_sensors=sensors,
            current_biodiversity=biodiversity,
            trends=trends,
            species_changes=species_changes
        )

        return self.speak(context)
