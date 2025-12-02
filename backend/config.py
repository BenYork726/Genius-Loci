"""
Configuration management for Genius Loci backend.
Handles environment variables and settings for local dev and production.
"""
import os
from dotenv import load_dotenv

# Load .env file if it exists (for local development)
load_dotenv()

class Config:
    """Application configuration"""

    # Flask settings
    SECRET_KEY = os.getenv('SECRET_KEY', 'dev-secret-key-change-in-production')
    DEBUG = os.getenv('DEBUG', 'False').lower() == 'true'

    # Database
    # Render.com automatically provides DATABASE_URL for PostgreSQL
    DATABASE_URL = os.getenv('DATABASE_URL')

    # Claude API
    CLAUDE_API_KEY = os.getenv('CLAUDE_API_KEY')
    if not CLAUDE_API_KEY:
        raise ValueError("CLAUDE_API_KEY environment variable is required")

    # Spirit settings
    MEMORY_DAYS = int(os.getenv('MEMORY_DAYS', '7'))  # How many days to remember
    LOCATION_PRECISION = int(os.getenv('LOCATION_PRECISION', '3'))  # Decimal places for location hashing
    MAX_OBSERVATION_LENGTH = int(os.getenv('MAX_OBSERVATION_LENGTH', '1000'))  # Max chars in spirit response

    # Rate limiting (optional, for future)
    RATE_LIMIT_PER_HOUR = int(os.getenv('RATE_LIMIT_PER_HOUR', '60'))

    @staticmethod
    def validate():
        """Validate required configuration"""
        if not Config.CLAUDE_API_KEY:
            raise ValueError("CLAUDE_API_KEY is required")
        if not Config.DATABASE_URL:
            raise ValueError("DATABASE_URL is required (provided by Render.com in production)")
        return True
