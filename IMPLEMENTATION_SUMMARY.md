# RMS Bot - Implementation Summary

## 📋 Overview

Your **Room Management System (RMS) Telegram Bot** is now a **two-way communication platform** that enables:

1. **Admin → Users**: Send fees, alerts, and notifications
2. **Users → Admin**: Report issues and emergencies

---

## ✅ What's Implemented

### **1. Telegram Bot (Python)**

#### Features:
- ✅ `/start` command with user registration check
- ✅ **Normal Report**: Text, photo, or voice messages
- ✅ **Emergency Report**: Instant alert to admin group
- ✅ **Receive Messages**: Admin can send fees, alerts, notifications to specific users/rooms
- ✅ Automatic report storage in Supabase
- ✅ Media handling (photos and voice)

#### File: `room-telegram-bot/room-telegram-bot/bot/`
- `main.py` - Bot initialization with handlers
- `handlers.py` - User interactions (start, reports, receiving messages)
- `keyboard.py` - Inline buttons for user menus
- `api_notify.py` - FastAPI server for admin message delivery

---

### **2. Admin Dashboard (Next.js)**

#### Two Tabs:
1. **📋 Reports Tab**
   - View all user reports in real-time
   - Display text, photos, and voice messages
   - Show report type (normal/emergency)
   - Auto-refresh every 10 seconds

2. **💬 Send Message Tab**
   - Send notifications, alerts, or fees
   - Target specific rooms or users
   - Include amount for fee messages
   - Track sent/failed count

#### Files:
- `src/app/page.tsx` - Main dashboard with tabs
- `src/app/components/AdminSendMessage.tsx` - Message sending component
- `src/app/api/reports/route.ts` - Fetch reports
- `src/app/api/notify/route.ts` - Send messages via bot

---

### **3. Supabase Database**

#### Tables Required:

**users**
```sql
- id (UUID)
- full_name (text)
- telegram_id (text/bigint)
- room_number (text)
- floor (text)
- branch (text)
- phone (text)
- created_at (timestamp)
```

**reports**
```sql
- id (UUID)
- user_id (UUID) - foreign key
- telegram_id (text)
- created_at (timestamp)
- type (text) - 'normal', 'emergency'
- content (text)
- media_url (text) - optional
```

**notifications** (optional - for logging)
```sql
- id (UUID)
- message_type (text)
- content (text)
- recipients_count (int)
- created_at (timestamp)
```

---

## 🚀 How It Works

### User Sends Report
1. User messages bot `/start`
2. Bot checks registration in Supabase
3. User chooses "Send Report"
4. User selects "Normal" or "Emergency"
5. User sends text, photo, or voice
6. Bot saves to database + sends to admin group

### Admin Sends Message
1. Admin opens dashboard → "Send Message" tab
2. Admin selects message type (fee, alert, notification, emergency)
3. Admin enters room numbers and content
4. Admin clicks "Send Message"
5. Dashboard sends to bot API (`POST /send-message`)
6. Bot delivers to all users in those rooms
7. Admin sees success count

---

## 🔧 Environment Variables

### Bot (.env)
```
TELEGRAM_BOT_TOKEN=your_bot_token
TELEGRAM_ADMIN_GROUP_ID=your_admin_group_id
SUPABASE_URL=your_supabase_url
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
HOST_PHONE=+1-234-567-8900
```

### Dashboard (.env.local)
```
BOT_API_URL=http://localhost:8000
SUPABASE_URL=your_supabase_url
SUPABASE_ANON_KEY=your_anon_key
```

---

## 📦 Running the System

### Start Telegram Bot
```bash
cd room-telegram-bot
python -m uvicorn room_telegram_bot.api_notify:app --reload --port 8000
# Or run the complete bot
python run_bot.py
```

### Start Admin Dashboard
```bash
cd room-admin-dashboard
npm install
npm run dev
# Dashboard at http://localhost:3000
```

---

## 📡 API Endpoints

### Bot API (FastAPI on port 8000)

#### POST `/send-message`
Send message from admin to users.

**Request:**
```json
{
  "message_type": "fee",
  "content": "Monthly water fee due",
  "room_numbers": ["101", "102"],
  "amount": 50.00
}
```

**Response:**
```json
{
  "status": "success",
  "sent": 2,
  "failed": 0,
  "total": 2
}
```

#### Message Types:
- `fee` - 💰 Fee notification (includes amount)
- `alert` - ⚠️ Building alert
- `notification` - 📢 General notification
- `emergency` - 🚨 Emergency alert

---

### Dashboard API

#### GET `/api/reports`
Fetch all user reports.

#### GET `/api/users`
Fetch all users.

#### POST `/api/notify`
Forward message to bot API (proxied endpoint).

---

## 🔄 Data Flow Diagram

```
┌─────────────┐                      ┌─────────────┐
│   Telegram  │  (1) Send Report     │  Supabase   │
│   User      │──────────────────────→  Database   │
│             │                      │   (reports) │
└─────────────┘                      └─────────────┘
                                          ↑
                                          │ (2) Fetch
                                          │
┌─────────────────────────────────────────┴───┐
│         Admin Dashboard (Next.js)           │
│  - View Reports Tab                         │
│  - Send Message Tab → API Call              │
└──────────────────┬──────────────────────────┘
                   │ (3) Send Message
                   ↓
          ┌─────────────────┐
          │  Bot API Server │
          │  (FastAPI 8000) │
          └────────┬────────┘
                   │ (4) Deliver
                   ↓
        ┌──────────────────────┐
        │   Telegram Bot       │
        │  - Receive Message   │
        │  - Send to Users     │
        └──────────────────────┘
                   │
                   ↓
          ┌─────────────────┐
          │  Telegram Users │
          │  (in rooms)     │
          └─────────────────┘
```

---

## ✨ Features Summary

| Feature | Status | Details |
|---------|--------|---------|
| User Registration | ✅ | Check if user in database |
| Send Report | ✅ | Text, photo, voice support |
| Emergency Alert | ✅ | Instant notification to admin group |
| Admin Messages | ✅ | Fees, alerts, notifications |
| Targeted Delivery | ✅ | By room number or user ID |
| Real-time Dashboard | ✅ | Auto-refresh every 10 seconds |
| Media Handling | ✅ | Photos and voice messages |
| Database Integration | ✅ | Supabase PostgreSQL |

---

## 🧪 Testing

1. **Register a test user** in Supabase with Telegram ID
2. **Start bot**: `python run_bot.py`
3. **Message bot** with `/start`
4. **Send report**: Text/photo/voice
5. **Check dashboard**: Report appears in tab
6. **Send message**: From admin tab
7. **Check Telegram**: User receives message

---

## 📝 Next Steps (Optional for Your Team)

- [ ] Add message history/logging
- [ ] User receipt confirmation
- [ ] Message read status
- [ ] Scheduled message delivery
- [ ] File/document sharing
- [ ] Message scheduling
- [ ] Reply threading
- [ ] Analytics/reporting

---

## 🤝 Integration Notes

Your team's real admin dashboard can:
- Call `POST /api/notify` to send messages
- Call `GET /api/reports` to fetch reports
- Call `GET /api/users` to get user list
- Customize UI/styling as needed
- Keep using the same Supabase backend

The bot API server will continue running independently and handle all Telegram communication.

---

**Status**: ✅ **Ready for Testing**
