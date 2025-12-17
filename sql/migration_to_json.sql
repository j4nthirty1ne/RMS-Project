-- Migration: Convert messages to JSON-based storage per conversation
-- This allows storing all messages for a user as a single JSONB record

-- Create new conversations table
CREATE TABLE IF NOT EXISTS conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    messages JSONB DEFAULT '[]'::jsonb,  -- Array of message objects
    updated_at TIMESTAMPTZ DEFAULT now(),
    created_at TIMESTAMPTZ DEFAULT now(),
    UNIQUE(user_id)
);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_conversations_user_id ON conversations(user_id);
CREATE INDEX IF NOT EXISTS idx_conversations_updated_at ON conversations(updated_at DESC);

-- Migration script: Copy existing messages to conversations table (optional)
-- This will consolidate all existing messages into the new structure
DO $$
BEGIN
    -- For each user, create a conversation record with all their messages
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

-- Keep old messages table for reference, but new code uses conversations table
-- You can drop messages table later if needed: DROP TABLE messages;
