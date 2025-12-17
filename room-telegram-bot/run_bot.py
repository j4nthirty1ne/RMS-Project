#!/usr/bin/env python3
"""
Main bot runner - starts both the Telegram bot and FastAPI server for admin notifications.
"""

import asyncio
import os
import sys
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables from .env
env_path = Path(__file__).parent / '.env'
load_dotenv(env_path)

# Add current directory to path for imports
current_dir = Path(__file__).parent
sys.path.insert(0, str(current_dir))

from telegram.ext import Application, CommandHandler, CallbackQueryHandler, MessageHandler, filters
import uvicorn
import threading

# Import from local modules using direct file paths
from bot.main import TOKEN
from bot.keyboard import main_menu, report_type_menu
from bot.handlers import start, button_callback, handle_message
from api_notify import app as notify_app

# Create main app with handlers
application = Application.builder().token(TOKEN).build()

# Store keyboard data in bot_data for handlers to access
application.bot_data['main_menu'] = main_menu()
application.bot_data['report_menu'] = report_type_menu()

# Add handlers
application.add_handler(CommandHandler('start', start))
application.add_handler(CallbackQueryHandler(button_callback))
application.add_handler(MessageHandler(filters.TEXT | filters.PHOTO | filters.VOICE | filters.VIDEO | filters.Document.ALL, handle_message))

# Merge FastAPI app with bot
def run_bot():
    """Run the Telegram bot"""
    print("Telegram bot initializing...")
    application.run_polling()


def run_api():
    """Run the FastAPI server"""
    uvicorn.run(notify_app, host="0.0.0.0", port=8000)


if __name__ == "__main__":
    # Run API server in background thread
    api_thread = threading.Thread(target=run_api, daemon=True)
    api_thread.start()
    print("Starting API server on http://0.0.0.0:8000")
    
    # Run bot polling in main thread (blocks)
    print("Starting Telegram bot polling...")
    run_bot()

