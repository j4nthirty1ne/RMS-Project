"""
Telegram bot keyboard layouts and inline buttons
"""

from telegram import InlineKeyboardButton, InlineKeyboardMarkup

def main_menu():
    """Main menu keyboard"""
    keyboard = [
        [
            InlineKeyboardButton("📝 Send Report", callback_data="send_report"),
            InlineKeyboardButton("💬 View Messages", callback_data="view_messages"),
        ],
    ]
    return InlineKeyboardMarkup(keyboard)


def report_type_menu():
    """Report type selection menu"""
    keyboard = [
        [
            InlineKeyboardButton("📋 Normal Report", callback_data="report_normal"),
            InlineKeyboardButton("🚨 Emergency", callback_data="report_emergency"),
        ],
        [
            InlineKeyboardButton("↩️ Back", callback_data="back_to_menu"),
        ],
    ]
    return InlineKeyboardMarkup(keyboard)
