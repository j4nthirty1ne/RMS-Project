"use client";

import { useState } from "react";

type MessageType = "fee" | "alert" | "notification" | "emergency";

export default function AdminSendMessage() {
  const [messageType, setMessageType] = useState<MessageType>("notification");
  const [roomNumbers, setRoomNumbers] = useState("");
  const [content, setContent] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<any>(null);

  const handleSendMessage = async () => {
    if (!content.trim() || !roomNumbers.trim()) {
      alert("Please fill in all required fields");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        message_type: messageType,
        content: content,
        room_numbers: roomNumbers.split(",").map((r) => r.trim()),
        amount: messageType === "fee" && amount ? parseFloat(amount) : null,
      };

      const res = await fetch("/api/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      setResponse(data);

      if (res.ok) {
        setContent("");
        setRoomNumbers("");
        setAmount("");
        alert(`Message sent to ${data.sent} users!`);
      } else {
        alert(`Error: ${data.error}`);
      }
    } catch (error) {
      alert("Failed to send message");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <h2 className="text-2xl font-bold mb-6">Send Message to Users</h2>

      <div className="space-y-4">
        {/* Message Type */}
        <div>
          <label className="block text-sm font-medium mb-2">Message Type</label>
          <select
            value={messageType}
            onChange={(e) => setMessageType(e.target.value as MessageType)}
            className="w-full p-2 border rounded"
          >
            <option value="notification">📢 Notification</option>
            <option value="alert">⚠️ Alert</option>
            <option value="fee">💰 Fee</option>
            <option value="emergency">🚨 Emergency</option>
          </select>
        </div>

        {/* Room Numbers */}
        <div>
          <label className="block text-sm font-medium mb-2">
            Room Numbers (comma-separated)
          </label>
          <input
            type="text"
            placeholder="101, 102, 103"
            value={roomNumbers}
            onChange={(e) => setRoomNumbers(e.target.value)}
            className="w-full p-2 border rounded"
          />
        </div>

        {/* Amount (for fees) */}
        {messageType === "fee" && (
          <div>
            <label className="block text-sm font-medium mb-2">Amount ($)</label>
            <input
              type="number"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full p-2 border rounded"
              step="0.01"
            />
          </div>
        )}

        {/* Message Content */}
        <div>
          <label className="block text-sm font-medium mb-2">Message</label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Enter message content..."
            className="w-full p-2 border rounded h-32"
          />
        </div>

        {/* Send Button */}
        <button
          onClick={handleSendMessage}
          disabled={loading}
          className="w-full bg-blue-500 text-white p-2 rounded font-semibold disabled:bg-gray-400"
        >
          {loading ? "Sending..." : "Send Message"}
        </button>

        {/* Response */}
        {response && (
          <div className="p-4 bg-gray-100 rounded">
            <p>
              <strong>Sent:</strong> {response.sent} | <strong>Failed:</strong>{" "}
              {response.failed}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
