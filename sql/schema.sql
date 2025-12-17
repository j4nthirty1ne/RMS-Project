-- users table
create table if not exists users (
id uuid primary key default gen_random_uuid(),
full_name text not null,
telegram_id text unique not null,
room_number text,
floor text,
branch text,
phone text,
created_at timestamptz default now()
);


-- bills table
create table if not exists bills (
id uuid primary key default gen_random_uuid(),
user_id uuid references users(id) on delete cascade,
type text,
amount numeric,
period text,
created_at timestamptz default now()
);


-- messages table for chat history
create table if not exists messages (
id uuid primary key default gen_random_uuid(),
user_id uuid references users(id) on delete cascade,
sender text not null, -- 'admin' or 'user'
content text not null,
message_type text default 'text', -- 'text', 'fee', 'alert', 'notification', 'emergency'
amount numeric, -- for fee messages
created_at timestamptz default now()
);

-- Index for faster queries
create index if not exists idx_messages_user_id on messages(user_id);
create index if not exists idx_messages_created_at on messages(created_at desc);
