"use client";

import { useEffect, useState, useRef } from "react";
import styles from "./ChatView.module.css";

interface User {
  id: string;
  name: string;
  telegram_id: string;
  room_number: string;
  latest_message: string;
  latest_message_time: string;
  latest_message_sender: string | null;
}

interface Message {
  id: string;
  user_id: number | string;
  sender: "admin" | "user";
  content: string;
  message_type: string;
  amount: number | null;
  file_url?: string;
  created_at: string;
}

export default function ChatView() {
  const [conversations, setConversations] = useState<User[]>([]);
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [messageType, setMessageType] = useState<"text" | "fee" | "alert" | "notification">("text");
  const [amount, setAmount] = useState("");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error"; visible: boolean }>({
    message: "",
    type: "success",
    visible: false,
  });
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Fetch conversations on load
  useEffect(() => {
    fetchConversations();
    const interval = setInterval(fetchConversations, 10000); // Refresh every 10s
    return () => clearInterval(interval);
  }, []);

  const fetchConversations = async () => {
    try {
      const res = await fetch("/api/conversations");
      const data = await res.json();
      setConversations(data.conversations || []);
      setLoading(false);
    } catch (error) {
      console.error("Failed to fetch conversations:", error);
      setLoading(false);
    }
  };

  // Fetch messages for selected user
  useEffect(() => {
    if (selectedUser) {
      fetchMessages(selectedUser.id);
      const interval = setInterval(() => fetchMessages(selectedUser.id), 5000);
      return () => clearInterval(interval);
    }
  }, [selectedUser]);

  const fetchMessages = async (userId: string) => {
    try {
      const res = await fetch(`/api/messages?user_id=${userId}`);
      const data = await res.json();
      setMessages(data.messages || []);
    } catch (error) {
      console.error("Failed to fetch messages:", error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const showToast = (message: string, type: "success" | "error" = "success") => {
    setToast({ message, type, visible: true });
    setTimeout(() => {
      setToast(prev => ({ ...prev, visible: false }));
    }, 3000);
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedUser) return;

    try {
      // Save to database
      const dbResponse = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: selectedUser.id,
          sender: "admin",
          content: newMessage,
          message_type: messageType,
          amount: messageType === "fee" && amount ? parseFloat(amount) : null,
        }),
      });

      if (!dbResponse.ok) {
        const dbError = await dbResponse.json();
        console.error("Database save error:", dbError);
      }

      // Send via Telegram bot
      const botPayload = {
        message_type: messageType,
        content: newMessage,
        user_ids: [selectedUser.telegram_id],
        amount: messageType === "fee" && amount ? parseFloat(amount) : null,
      };

      console.log("Sending to bot:", botPayload);

      let botResponse;
      let botResult;

      try {
        botResponse = await fetch("/api/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(botPayload),
        });

        botResult = await botResponse.json();
      } catch (fetchError: any) {
        console.error("Fetch error:", fetchError);
        showToast(`Network error: ${fetchError.message}`, "error");
        return;
      }

      console.log("Bot response:", botResult);

      if (!botResponse.ok) {
        showToast(`Failed to send: ${botResult?.error || "Unknown error"}`, "error");
        return;
      }

      if (botResult?.sent === 0) {
        showToast("Message not sent - user not found or error occurred", "error");
        return;
      }

      setNewMessage("");
      setAmount("");
      setMessageType("text");
      fetchMessages(selectedUser.id);
      fetchConversations();
      showToast(`Message sent to ${botResult?.sent || 1} user(s)`, "success");
    } catch (error: any) {
      showToast("Failed to send message: " + (error?.message || "Unknown error"), "error");
      console.error(error);
    }
  };

  const formatTime = (timestamp: string) => {
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const formatDate = (timestamp: string) => {
    const date = new Date(timestamp);
    const today = new Date();
    if (date.toDateString() === today.toDateString()) {
      return "Today";
    }
    return date.toLocaleDateString();
  };

  const getMessagePreview = (msg: string, sender: string) => {
    const preview = msg.substring(0, 30);
    return sender === "admin" ? `You: ${preview}...` : `${preview}...`;
  };

  const getMessageTypeEmoji = (type: string) => {
    switch (type) {
      case "fee":
        return "💰";
      case "alert":
        return "⚠️";
      case "notification":
        return "📢";
      case "emergency":
        return "🚨";
      default:
        return "💬";
    }
  };

  return (
    <div className={styles.container}>
      {/* Left: Conversation List */}
      <div className={styles.conversationList}>
        <h2>Conversations</h2>
        {loading ? (
          <div className={styles.loading}>Loading...</div>
        ) : conversations.length === 0 ? (
          <div className={styles.empty}>No conversations yet</div>
        ) : (
          conversations.map((user) => (
            <div
              key={user.id}
              className={`${styles.conversationItem} ${
                selectedUser?.id === user.id ? styles.active : ""
              }`}
              onClick={() => setSelectedUser(user)}
            >
              <div className={styles.userInfo}>
                <h3>{user.name}</h3>
                <p>Room {user.room_number}</p>
              </div>
              <div className={styles.messagePreview}>
                {user.latest_message_sender && (
                  <span className={styles.sender}>
                    {user.latest_message_sender === "admin" ? "You" : "User"}:
                  </span>
                )}
                <p>{user.latest_message}</p>
                <span className={styles.time}>
                  {formatDate(user.latest_message_time)}
                </span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Right: Chat View */}
      <div className={styles.chatContainer}>
        {selectedUser ? (
          <>
            {/* Header */}
            <div className={styles.chatHeader}>
              <div>
                <h2>{selectedUser.name}</h2>
                <p>Room {selectedUser.room_number} • {selectedUser.telegram_id}</p>
              </div>
            </div>

            {/* Messages */}
            <div className={styles.messagesArea}>
              {messages.length === 0 ? (
                <div className={styles.noMessages}>No messages yet. Start a conversation!</div>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`${styles.message} ${
                      msg.sender === "admin" ? styles.adminMessage : styles.userMessage
                    }`}
                  >
                    <div className={styles.messageBubble}>
                      <span className={styles.emoji}>
                        {getMessageTypeEmoji(msg.message_type)}
                      </span>
                      
                      {/* Display media if file_url exists */}
                      {msg.file_url && (
                        <div className={styles.mediaContainer}>
                          {msg.message_type === "photo" && (
                            <img src={msg.file_url} alt="Photo" className={styles.mediaImage} />
                          )}
                          {msg.message_type === "video" && (
                            <video controls className={styles.mediaVideo}>
                              <source src={msg.file_url} type="video/mp4" />
                              Your browser does not support the video tag.
                            </video>
                          )}
                          {msg.message_type === "voice" && (
                            <audio controls className={styles.mediaAudio}>
                              <source src={msg.file_url} type="audio/ogg" />
                              Your browser does not support the audio tag.
                            </audio>
                          )}
                          {msg.message_type === "document" && (
                            <a href={msg.file_url} download className={styles.documentLink}>
                              📄 {msg.content}
                            </a>
                          )}
                        </div>
                      )}
                      
                      <p>{msg.content}</p>
                      {msg.amount && (
                        <p className={styles.amount}>Amount: ${msg.amount}</p>
                      )}
                    </div>
                    <span className={styles.timestamp}>
                      {formatTime(msg.created_at)}
                    </span>
                  </div>
                ))
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className={styles.inputArea}>
              <div className={styles.inputRow}>
                <select
                  value={messageType}
                  onChange={(e) => setMessageType(e.target.value as any)}
                  className={styles.typeSelect}
                >
                  <option value="text">💬 Message</option>
                  <option value="fee">💰 Fee</option>
                  <option value="alert">⚠️ Alert</option>
                  <option value="notification">📢 Notification</option>
                </select>

                {messageType === "fee" && (
                  <input
                    type="number"
                    placeholder="Amount"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className={styles.amountInput}
                  />
                )}
              </div>

              <div className={styles.inputRow}>
                <textarea
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className={styles.messageInput}
                  onKeyPress={(e) => {
                    if (e.key === "Enter" && e.ctrlKey) {
                      handleSendMessage();
                    }
                  }}
                />
                <button
                  onClick={handleSendMessage}
                  disabled={!newMessage.trim()}
                  className={styles.sendButton}
                >
                  Send
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className={styles.selectUser}>
            <p>Select a user to start chatting</p>
          </div>
        )}
      </div>

      {/* Toast Notification */}
      {toast.visible && (
        <div className={`${styles.toast} ${styles[`toast_${toast.type}`]}`}>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
