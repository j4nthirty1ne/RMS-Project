
"use client";

import { useEffect, useState } from "react";
import AdminSendMessage from "./components/AdminSendMessage";
import ChatView from "./components/ChatView";

type Report = {
  id: number;
  user_id: string;
  telegram_id: string;
  created_at: string;
  type: string;
  content: string;
  media_url?: string;
};

export default function Home() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"reports" | "send" | "chat">("chat");

  useEffect(() => {
    fetchReports();
    // Refresh reports every 10 seconds
    const interval = setInterval(fetchReports, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchReports = async () => {
    try {
      const res = await fetch("/api/reports");
      const data = await res.json();
      
      // Handle HTTP error status
      if (!res.ok) {
        setError(data.error || "Failed to load reports");
        setReports([]);
      } else if (Array.isArray(data)) {
        // Success - data is an array (may be empty)
        setReports(data);
        setError(null);
      } else if (data.error) {
        // Error response
        setError(data.error);
        setReports([]);
      } else {
        // Unexpected response format
        setReports([]);
        setError(null);
      }
    } catch (err) {
      setError("Failed to load reports");
      setReports([]);
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-black">
      <nav className="bg-white dark:bg-zinc-900 border-b p-4">
        <h1 className="text-2xl font-bold text-black dark:text-zinc-50">
          RMS Admin Dashboard
        </h1>
      </nav>

      {/* Tabs */}
      <div className="flex border-b bg-white dark:bg-zinc-900">
        <button
          onClick={() => setActiveTab("chat")}
          className={`px-6 py-3 font-semibold ${
            activeTab === "chat"
              ? "border-b-2 border-blue-500 text-blue-500"
              : "text-zinc-600 dark:text-zinc-400"
          }`}
        >
          💬 Chat
        </button>
        <button
          onClick={() => setActiveTab("reports")}
          className={`px-6 py-3 font-semibold ${
            activeTab === "reports"
              ? "border-b-2 border-blue-500 text-blue-500"
              : "text-zinc-600 dark:text-zinc-400"
          }`}
        >
          📋 User Reports ({reports.length})
        </button>
        <button
          onClick={() => setActiveTab("send")}
          className={`px-6 py-3 font-semibold ${
            activeTab === "send"
              ? "border-b-2 border-blue-500 text-blue-500"
              : "text-zinc-600 dark:text-zinc-400"
          }`}
        >
          📤 Send Message
        </button>
      </div>

      <main>
        {/* Chat Tab */}
        {activeTab === "chat" && <ChatView />}

        {/* Reports and Send Tab */}
        {(activeTab === "reports" || activeTab === "send") && (
          <div className="max-w-6xl mx-auto p-6">
        {/* Reports Tab */}
        {activeTab === "reports" && (
          <div>
            {loading && (
              <div className="text-center py-12">
                <p className="text-zinc-600 dark:text-zinc-400">Loading reports...</p>
              </div>
            )}
            {error && !loading && (
              <div className="text-center py-12 bg-red-50 dark:bg-red-900/20 rounded-lg p-6">
                <p className="text-red-600 dark:text-red-400">⚠️ {error}</p>
              </div>
            )}
            {!loading && !error && reports.length === 0 && (
              <div className="text-center py-12 bg-blue-50 dark:bg-blue-900/20 rounded-lg p-6">
                <p className="text-blue-600 dark:text-blue-400">📭 No reports yet. Users' submissions will appear here.</p>
              </div>
            )}
            <div className="space-y-4">
              {reports.map((report) => (
                <div
                  key={report.id}
                  className="border rounded-lg p-4 bg-white dark:bg-zinc-800 shadow"
                >
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs text-zinc-500">
                      {new Date(report.created_at).toLocaleString()}
                    </span>
                    <span className={`text-xs font-semibold px-2 py-1 rounded ${
                      report.type === 'emergency' ? 'bg-red-100 text-red-700' :
                      report.type === 'normal' ? 'bg-blue-100 text-blue-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {(report.type || 'unknown').toUpperCase()}
                    </span>
                  </div>
                  <p className="text-sm font-semibold mb-1">
                    Telegram ID: {report.telegram_id || 'N/A'}
                  </p>
                  <p className="text-sm text-zinc-700 dark:text-zinc-300 mb-2">
                    {report.content || 'No content'}
                  </p>
                  {report.media_url && (
                    <div className="mt-3">
                      {report.content === "[Photo]" ? (
                        <img
                          src={report.media_url}
                          alt="Report media"
                          className="max-w-xs rounded"
                        />
                      ) : report.content === "[Voice]" ? (
                        <audio controls src={report.media_url} className="w-full" />
                      ) : null}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Send Message Tab */}
        {activeTab === "send" && <AdminSendMessage />}
          </div>
        )}
      </main>
    </div>
  );
}

