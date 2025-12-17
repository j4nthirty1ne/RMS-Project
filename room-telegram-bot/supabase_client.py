from supabase import create_client
import os
import uuid


url = os.environ.get('SUPABASE_URL')
key = os.environ.get('SUPABASE_SERVICE_ROLE_KEY')
if not url or not key:
    raise RuntimeError('Missing Supabase env')


supabase = create_client(url, key)


def get_user_by_telegram_id(telegram_id):
    print(f"[DB] Querying user with telegram_id={telegram_id} (type: {type(telegram_id).__name__})")
    try:
        # telegram_id is stored as integer in database
        resp = supabase.table('users').select('*').eq('telegram_id', int(telegram_id)).maybe_single().execute()
        print(f"[DB] Query response: data={resp.data}")
        if not resp.data:
            print(f"[DB] No user found with telegram_id={telegram_id}")
        return resp.data
    except Exception as e:
        print(f"[DB] Exception in get_user_by_telegram_id: {str(e)}")
        raise


def save_report(user_id: str, telegram_id: str, report_type: str, content: str, media_url: str = None):
    """Save a report from a user to the database"""
    report_data = {
        'user_id': user_id,
        'report_type': report_type,
        'message': content,
    }
    if media_url:
        report_data['media_url'] = media_url
    resp = supabase.table('reports').insert(report_data).execute()
    if not resp.data:
        raise RuntimeError('Failed to insert report')
    return resp.data


def get_user_by_room(room_number: str):
    """Get user by room number"""
    resp = supabase.table('users').select('*').eq('room_number', str(room_number)).maybe_single().execute()
    if resp.error:
        raise RuntimeError(resp.error.message)
    return resp.data


def update_user_telegram_id(user_id: str, telegram_id: str):
    """Update telegram ID for a user after they start the bot"""
    resp = supabase.table('users').update({'telegram_id': str(telegram_id)}).eq('id', user_id).execute()
    if resp.error:
        raise RuntimeError(resp.error.message)
    return resp.data


def upload_file_to_storage(file_data: bytes, file_name: str, file_type: str = 'reports'):
    """Upload a file to Supabase storage and return the public URL"""
    try:
        # Create a unique filename to avoid collisions
        unique_name = f"{uuid.uuid4()}_{file_name}"
        path = f"{file_type}/{unique_name}"
        
        # Upload file
        supabase.storage.from_bucket('files').upload(path, file_data)
        
        # Get public URL
        url = supabase.storage.from_bucket('files').get_public_url(path)
        print(f"[UPLOAD] File uploaded to {url}")
        return url
    except Exception as e:
        print(f"[UPLOAD ERROR] Failed to upload file: {str(e)}")
        raise


# ===== NEW JSON-BASED MESSAGE FUNCTIONS =====

def append_message_to_conversation(user_id: int, sender: str, content: str, message_type: str = 'text', 
                                   amount: float = None, file_url: str = None):
    """Append a message to user's conversation JSON"""
    try:
        from datetime import datetime
        
        # Create message object
        new_message = {
            'id': str(uuid.uuid4()),
            'sender': sender,
            'content': content,
            'message_type': message_type,
            'amount': amount,
            'file_url': file_url,
            'created_at': datetime.utcnow().isoformat()
        }
        
        # First, check if conversation exists
        resp = supabase.table('conversations').select('*').eq('user_id', user_id).single().execute()
        
        if resp.data:
            # Conversation exists - append to messages array
            messages = resp.data.get('messages', [])
            messages.append(new_message)
            
            # Update the conversation
            supabase.table('conversations').update({
                'messages': messages,
                'updated_at': datetime.utcnow().isoformat()
            }).eq('user_id', user_id).execute()
            
            print(f"[DB] Appended message to user {user_id} conversation ({len(messages)} total)")
        else:
            # Create new conversation
            supabase.table('conversations').insert({
                'user_id': user_id,
                'messages': [new_message],
                'updated_at': datetime.utcnow().isoformat()
            }).execute()
            
            print(f"[DB] Created new conversation for user {user_id}")
        
        return new_message
    
    except Exception as e:
        print(f"[DB ERROR] Failed to append message: {str(e)}")
        raise


def get_conversation_messages(user_id: int, limit: int = 100):
    """Get all messages for a user from their conversation JSON"""
    try:
        resp = supabase.table('conversations').select('messages').eq('user_id', user_id).single().execute()
        
        if resp.data and resp.data.get('messages'):
            messages = resp.data['messages']
            # Return latest N messages
            return messages[-limit:] if len(messages) > limit else messages
        
        return []
    
    except Exception as e:
        print(f"[DB ERROR] Failed to get conversation: {str(e)}")
        return []


def get_all_conversations():
    """Get all conversations with latest message preview"""
    try:
        resp = supabase.table('conversations').select('*').order('updated_at', desc=True).execute()
        
        if resp.data:
            conversations = []
            for conv in resp.data:
                messages = conv.get('messages', [])
                latest_msg = messages[-1] if messages else None
                
                conversations.append({
                    'user_id': conv['user_id'],
                    'message_count': len(messages),
                    'latest_message': latest_msg.get('content', '') if latest_msg else 'No messages',
                    'latest_message_time': latest_msg.get('created_at', conv['updated_at']) if latest_msg else conv['updated_at'],
                    'latest_message_sender': latest_msg.get('sender', '') if latest_msg else None,
                    'updated_at': conv['updated_at']
                })
            
            return conversations
        
        return []
    
    except Exception as e:
        print(f"[DB ERROR] Failed to get conversations: {str(e)}")
        return []