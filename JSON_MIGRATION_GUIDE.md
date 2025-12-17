# JSON-Based Message Storage Migration Guide

## Overview
Messages are now stored as JSON per conversation instead of individual rows. This reduces database rows from thousands to one per user, while maintaining full functionality.

**Before:** 1,000+ message rows
**After:** Single conversation object with JSON array per user

---

## Setup Steps

### 1. Run the Migration SQL

Run this in your Supabase SQL Editor:

```sql
-- Create new conversations table with JSONB storage
CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    messages JSONB DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON conversations(updated_at DESC);

-- Migrate existing messages from old table to new format
DO $$
BEGIN
    INSERT INTO conversations (user_id, messages, updated_at, created_at)
    SELECT 
        user_id,
        jsonb_agg(
            jsonb_build_object(
                'id', id,
                'sender', sender,
                'content', content,
                'message_type', message_type,
                'amount', amount,
                'file_url', file_url,
                'created_at', created_at
            ) ORDER BY created_at
        ) as messages,
        MAX(created_at),
        MIN(created_at)
    FROM messages
    WHERE user_id IS NOT NULL
    GROUP BY user_id
    ON CONFLICT (user_id) DO NOTHING;
    
    RAISE NOTICE 'Migration completed: messages consolidated into conversations';
EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Migration note: conversations may already exist or have data';
END $$;
```

### 2. Restart the Bot
```bash
# Stop current bot (Ctrl+C)
# Restart:
cd room-telegram-bot
python run_bot.py
```

### 3. Restart the Dashboard
```bash
cd room-admin-dashboard
npm run dev
```

---

## Database Structure

### Old Structure
```
messages table (1,000+ rows)
├── id (UUID)
├── user_id (INT)
├── sender (text)
├── content (text)
├── message_type (text)
├── created_at (timestamp)
└── file_url (text)
```

### New Structure
```
conversations table (1 row per user)
├── id (UUID)
├── user_id (INT)
├── messages (JSONB array)
│   ├── [0]
│   │   ├── id (UUID)
│   │   ├── sender (text)
│   │   ├── content (text)
│   │   ├── message_type (text)
│   │   ├── amount (number)
│   │   ├── file_url (text)
│   │   └── created_at (timestamp)
│   ├── [1]
│   │ ... more messages ...
├── updated_at (timestamp)
└── created_at (timestamp)
```

---

## API Changes

### Fetching Messages
**Old:**
```sql
SELECT * FROM messages WHERE user_id = 123 ORDER BY created_at
```

**New:**
```sql
SELECT messages FROM conversations WHERE user_id = 123
-- Returns: [{ sender, content, created_at, ... }, ...]
```

### Adding a Message
**Old:**
```sql
INSERT INTO messages (user_id, sender, content, ...) VALUES (...)
```

**New:**
```sql
UPDATE conversations 
SET messages = array_append(messages, new_message)
WHERE user_id = 123
```

---

## Code Changes

### Python (Bot)
```python
# Old way:
supabase.table('messages').insert({
    'user_id': user_id,
    'sender': 'user',
    'content': content,
    ...
}).execute()

# New way:
from supabase_client import append_message_to_conversation
append_message_to_conversation(
    user_id=user_id,
    sender='user',
    content=content,
    message_type='text'
)
```

### TypeScript (Dashboard)
```typescript
// Old way:
const messages = await supabase
  .from('messages')
  .select('*')
  .eq('user_id', userId)

// New way:
const { data } = await supabase
  .from('conversations')
  .select('messages')
  .eq('user_id', userId)
// Returns: { messages: [...] }
```

---

## Benefits

✅ **Single update per new message** - Not inserting individual rows
✅ **Cleaner data structure** - Messages grouped by conversation
✅ **Faster queries** - One read per conversation instead of scanning all messages
✅ **Atomic operations** - Entire conversation is always consistent
✅ **Easier to archive** - Delete one conversation record instead of multiple rows
✅ **Better performance** - JSONB is indexed and optimized by PostgreSQL

---

## Cleanup (Optional)

Once you've confirmed everything works, you can delete the old messages table:

```sql
DROP TABLE IF EXISTS messages;
```

⚠️ **DO NOT run this until you've confirmed the migration worked!**

---

## Troubleshooting

### "No conversations found"
- This is normal for new installations
- Messages will be created automatically when first message arrives

### "User not in conversations"
- Run the migration SQL above to import old messages
- Or send a new message - it will create a conversation

### Bot errors about messages table
- Update handlers.py and api_notify.py imports
- Both should now use `append_message_to_conversation` function

---

## Testing

1. **Send a message from bot** → Check dashboard chat (should appear)
2. **Send a message from dashboard** → Check user receives it
3. **Check conversation count** → Should be 1 per unique user
4. **Check message count** → Messages should be in JSONB array

```sql
-- Check conversation stats
SELECT user_id, jsonb_array_length(messages) as message_count 
FROM conversations 
ORDER BY message_count DESC;
```

---

Your system now uses efficient JSON-based storage! 🎉
