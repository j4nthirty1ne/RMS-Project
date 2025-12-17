#!/usr/bin/env python3
import sys
from pathlib import Path
from dotenv import load_dotenv

# Load env
env_path = Path(__file__).parent / '.env'
load_dotenv(env_path)

# Import supabase client
from supabase_client import supabase

print("Checking messages table structure...")
try:
    resp = supabase.table('messages').select('*').limit(1).execute()
    if resp.data:
        print(f"Messages table columns: {list(resp.data[0].keys())}")
        print(f"Sample message: {resp.data[0]}")
    else:
        print("Messages table is empty")
except Exception as e:
    print(f"Error: {e}")




