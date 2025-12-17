#!/usr/bin/env python3
"""
Telegram bot main configuration and initialization
"""

import os
from dotenv import load_dotenv
from pathlib import Path

# Load environment variables
env_path = Path(__file__).parent.parent / '.env'
load_dotenv(env_path)

TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN')
if not TOKEN:
    raise RuntimeError("Missing TELEGRAM_BOT_TOKEN in environment variables")

ADMIN_GROUP_ID = os.environ.get('TELEGRAM_ADMIN_GROUP_ID')
if not ADMIN_GROUP_ID:
    raise RuntimeError("Missing TELEGRAM_ADMIN_GROUP_ID in environment variables")

# Convert to int if it's a string
ADMIN_GROUP_ID = int(ADMIN_GROUP_ID) if isinstance(ADMIN_GROUP_ID, str) else ADMIN_GROUP_ID
