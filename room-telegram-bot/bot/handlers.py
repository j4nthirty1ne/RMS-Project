"""
Telegram bot message and command handlers
"""

import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parent.parent))

from telegram import Update
from telegram.ext import ContextTypes
from telegram.constants import ParseMode
from bot.main import ADMIN_GROUP_ID
from bot.keyboard import main_menu, report_type_menu
from supabase_client import get_user_by_telegram_id, save_report, upload_file_to_storage, append_message_to_conversation
import io

# Import Supabase client for message saving
sys.path.insert(0, str(Path(__file__).parent.parent))
from supabase_client import supabase


async def start(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle /start command"""
    user = update.effective_user
    telegram_id = user.id
    
    print(f"[START] User {telegram_id} ({user.first_name}) started the bot")
    
    # Check if user exists in database
    db_user = get_user_by_telegram_id(telegram_id)
    
    if db_user:
        await update.message.reply_text(
            f"Welcome back, {db_user.get('name', 'User')}! 👋\n\nWhat would you like to do?",
            reply_markup=main_menu()
        )
    else:
        await update.message.reply_text(
            "Hello! 👋\n\n"
            "You're not registered in our system yet.\n"
            "Please contact the building management to register your account."
        )


async def button_callback(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle button presses"""
    query = update.callback_query
    await query.answer()
    
    data = query.data
    user = update.effective_user
    
    if data == "send_report":
        await query.edit_message_text(
            "Select report type:",
            reply_markup=report_type_menu()
        )
    
    elif data == "report_normal":
        context.user_data['report_type'] = 'normal'
        await query.edit_message_text(
            "📝 Please send your report.\n\n"
            "You can send:\n"
            "- Text message\n"
            "- Photo\n"
            "- Voice message\n"
            "- Video\n"
            "- Document"
        )
    
    elif data == "report_emergency":
        context.user_data['report_type'] = 'emergency'
        await query.edit_message_text(
            "🚨 Emergency Report\n\n"
            "Please describe the emergency.\n\n"
            "You can send:\n"
            "- Text message\n"
            "- Photo\n"
            "- Voice message\n"
            "- Video\n"
            "- Document"
        )
    
    elif data == "back_to_menu":
        db_user = get_user_by_telegram_id(user.id)
        await query.edit_message_text(
            f"Welcome back, {db_user.get('name', 'User')}! 👋\n\nWhat would you like to do?",
            reply_markup=main_menu()
        )


async def handle_message(update: Update, context: ContextTypes.DEFAULT_TYPE):
    """Handle all messages (text, photo, voice, video, document)"""
    user = update.effective_user
    telegram_id = user.id
    
    # Get user from database
    db_user = get_user_by_telegram_id(telegram_id)
    if not db_user:
        await update.message.reply_text("You are not registered in the system.")
        return
    
    user_id = db_user['id']
    report_type = context.user_data.get('report_type', 'normal')
    
    # Determine message type and handle accordingly
    file_url = None
    content = None
    message_type = 'text'
    
    if update.message.text:
        message_type = 'text'
        content = update.message.text
    
    elif update.message.photo:
        message_type = 'photo'
        content = "[Photo]"
        # Download and upload photo
        photo = update.message.photo[-1]  # Get highest quality
        file = await context.bot.get_file(photo.file_id)
        file_bytes = await file.download_as_bytearray()
        file_url = upload_file_to_storage(bytes(file_bytes), f"photo_{photo.file_id}.jpg", 'messages')
    
    elif update.message.video:
        message_type = 'video'
        content = "[Video]"
        video = update.message.video
        file = await context.bot.get_file(video.file_id)
        file_bytes = await file.download_as_bytearray()
        file_url = upload_file_to_storage(bytes(file_bytes), f"video_{video.file_id}.mp4", 'messages')
    
    elif update.message.voice:
        message_type = 'voice'
        content = "[Voice Message]"
        voice = update.message.voice
        file = await context.bot.get_file(voice.file_id)
        file_bytes = await file.download_as_bytearray()
        file_url = upload_file_to_storage(bytes(file_bytes), f"voice_{voice.file_id}.ogg", 'messages')
    
    elif update.message.document:
        message_type = 'document'
        doc = update.message.document
        content = doc.file_name or "[Document]"
        file = await context.bot.get_file(doc.file_id)
        file_bytes = await file.download_as_bytearray()
        file_url = upload_file_to_storage(bytes(file_bytes), content, 'messages')
    
    else:
        await update.message.reply_text("Unsupported message type.")
        return
    
    # Always save message to database using new JSON-based storage
    try:
        append_message_to_conversation(
            user_id=user_id,
            sender='user',
            content=content,
            message_type=message_type,
            file_url=file_url
        )
        print(f"[MESSAGE] Saved message from {telegram_id} ({message_type})")
    except Exception as e:
        print(f"[ERROR] Failed to save message: {e}")
    
    # Save report if in report mode
    if context.user_data.get('report_type'):
        try:
            save_report(
                user_id=user_id,
                telegram_id=str(telegram_id),
                report_type=report_type,
                content=content,
                media_url=file_url
            )
            print(f"[REPORT] Saved {report_type} report from {telegram_id}")
            
            # Send to admin group
            if report_type == 'emergency':
                await context.bot.send_message(
                    chat_id=ADMIN_GROUP_ID,
                    text=f"🚨 **EMERGENCY REPORT**\n\nFrom: {db_user.get('name', 'Unknown')} (Room {db_user.get('room_number', 'Unknown')})\n\n{content}"
                )
            
            await update.message.reply_text(
                f"✅ {report_type.upper()} report received!\n\n"
                "Thank you for your report.",
                reply_markup=main_menu()
            )
            context.user_data.pop('report_type', None)
        
        except Exception as e:
            print(f"[ERROR] Failed to save report: {e}")
            await update.message.reply_text("Error saving report. Please try again.")
            return
