"""
API endpoint for admin dashboard to send messages to users via Telegram bot.
This allows admins to send fees, alerts, and notifications to rooms/users.
"""

import sys
from pathlib import Path

# Add parent directory to path for relative imports
sys.path.insert(0, str(Path(__file__).parent))

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import Optional
import os
import asyncio
from telegram import Bot
from supabase_client import supabase, append_message_to_conversation

app = FastAPI()

TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN')
if not TOKEN:
    raise RuntimeError('Missing TELEGRAM_BOT_TOKEN env')

bot = Bot(token=TOKEN)


@app.get("/health")
async def health():
    """Health check endpoint"""
    try:
        # Try to connect to Supabase
        users = supabase.table('users').select('count', count='exact').execute()
        user_count = users.count if hasattr(users, 'count') else 0
    except:
        user_count = -1
    
    return {
        "status": "healthy",
        "bot_token_exists": bool(TOKEN),
        "supabase_configured": bool(os.environ.get('SUPABASE_URL')),
        "users_in_database": user_count
    }


@app.get("/debug/users")
async def debug_users():
    """Debug endpoint - list all users"""
    try:
        resp = supabase.table('users').select('*').execute()
        return {
            "count": len(resp.data) if resp.data else 0,
            "users": resp.data if resp.data else []
        }
    except Exception as e:
        return {
            "error": str(e),
            "count": 0,
            "users": []
        }


class MessagePayload(BaseModel):
    """Payload for sending messages to users"""
    user_ids: Optional[list[str]] = None  # Specific telegram IDs
    room_numbers: Optional[list[str]] = None  # Specific rooms
    message_type: str  # 'fee', 'alert', 'notification', 'emergency'
    content: str
    amount: Optional[float] = None  # For fee messages


@app.post("/send-message")
async def send_message(payload: MessagePayload):
    """
    Send message from admin to users.
    
    Args:
        payload: Message details including recipient selection and content
    
    Returns:
        Success/failure status with count of sent messages
    """
    try:
        telegram_ids = []
        user_mapping = {}  # Map telegram_id to user_id

        # Get telegram IDs from specific user IDs or telegram IDs
        if payload.user_ids:
            for user_id in payload.user_ids:
                try:
                    # Check if it's a telegram_id (string of digits) or user id
                    if isinstance(user_id, str) and user_id.isdigit() and len(user_id) > 5:
                        # It's likely a telegram_id
                        print(f"Treating {user_id} as telegram_id")
                        telegram_ids.append(user_id)
                        # Try to find the user_id in database
                        resp = supabase.table('users').select('id').eq('telegram_id', user_id).single().execute()
                        if resp.data:
                            user_mapping[user_id] = resp.data['id']
                    else:
                        # It's a user ID, fetch the telegram_id
                        resp = supabase.table('users').select('telegram_id, id').eq('id', user_id).single().execute()
                        if resp.data:
                            tg_id = resp.data['telegram_id']
                            telegram_ids.append(tg_id)
                            user_mapping[tg_id] = resp.data['id']
                except Exception as e:
                    print(f"Error fetching user {user_id}: {str(e)}")

        # Get telegram IDs from room numbers
        if payload.room_numbers:
            for room_num in payload.room_numbers:
                try:
                    # Fetch all users and filter locally for flexible room matching
                    resp = supabase.table('users').select('id, telegram_id, room_number').execute()
                    if resp.data:
                        for row in resp.data:
                            user_room = str(row.get('room_number', '')).strip().upper()
                            search_room = str(room_num).strip().upper()
                            # Match if exact or if room number is contained in user's room (handles A101 vs 101)
                            if user_room == search_room or search_room in user_room:
                                tg_id = row['telegram_id']
                                telegram_ids.append(tg_id)
                                user_mapping[tg_id] = row['id']
                    else:
                        print(f"No users found in room {room_num}")
                except Exception as e:
                    print(f"Error fetching users in room {room_num}: {str(e)}")
                    # Continue instead of failing - allow partial success

        if not telegram_ids:
            raise HTTPException(status_code=404, detail="No users found for the specified criteria")

        # Format message based on type
        formatted_message = format_message(payload.message_type, payload.content, payload.amount)

        # Send message to all recipients
        sent_count = 0
        failed_count = 0
        for telegram_id in telegram_ids:
            try:
                await bot.send_message(chat_id=int(telegram_id), text=formatted_message)
                sent_count += 1
                
                # Save message to database using JSON structure
                try:
                    user_id = user_mapping.get(telegram_id)
                    if user_id:
                        append_message_to_conversation(
                            user_id=user_id,
                            sender='admin',
                            content=payload.content,
                            message_type=payload.message_type,
                            amount=payload.amount
                        )
                except Exception as e:
                    print(f"Failed to save message to database: {str(e)}")
                    
            except Exception as e:
                print(f"Failed to send message to {telegram_id}: {str(e)}")
                failed_count += 1

        # Log the notification in database (optional - skip if table doesn't exist)
        try:
            supabase.table('notifications').insert({
                'message_type': payload.message_type,
                'content': payload.content,
                'recipients_count': sent_count,
                'failed_count': failed_count
            }).execute()
        except Exception as e:
            print(f"Failed to log notification: {str(e)}")

        return {
            "status": "success",
            "sent": sent_count,
            "failed": failed_count,
            "total": len(telegram_ids)
        }

    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in send_message: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


def format_message(msg_type: str, content: str, amount: Optional[float] = None) -> str:
    """Format message based on type"""
    if msg_type == 'fee':
        return f"💰 **Fee Notification**\n\nAmount: ${amount}\n\nDetails:\n{content}"
    elif msg_type == 'alert':
        return f"⚠️ **Alert**\n\n{content}"
    elif msg_type == 'notification':
        return f"📢 **Notification**\n\n{content}"
    elif msg_type == 'emergency':
        return f"🚨 **EMERGENCY**\n\n{content}"
    else:
        return content
