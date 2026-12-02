import React, { useEffect, useRef, useState } from "react";
import api from "../config/Api";
import { Send, MessageCircle } from "lucide-react";

const RealtimeChatBox = ({ threadType, threadId, title = "Live Chat" }) => {
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    if (!threadId) return;
    let active = true;

    api
      .get(`/api/chat/${threadType}/${threadId}`)
      .then((res) => {
        if (active) setMessages(res.data.data || []);
      })
      .catch(() => {});

    const baseUrl =
      import.meta.env.VITE_API_URL ??
      (import.meta.env.PROD ? "" : "http://localhost:4500");
    const es = new EventSource(`${baseUrl}/api/chat/${threadType}/${threadId}/stream`);
    es.onmessage = (evt) => {
      try {
        const parsed = JSON.parse(evt.data);
        if (parsed?._id && active) {
          setMessages((prev) =>
            prev.some((m) => m._id === parsed._id) ? prev : [...prev, parsed]
          );
        }
      } catch {
        // ignore ping
      }
    };

    return () => {
      active = false;
      es.close();
    };
  }, [threadType, threadId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    setSending(true);
    try {
      const res = await api.post(`/api/chat/${threadType}/${threadId}`, {
        message: text.trim(),
      });
      setMessages((prev) =>
        prev.some((m) => m._id === res.data.data._id) ? prev : [...prev, res.data.data]
      );
      setText("");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="border border-slate-200 rounded-xl bg-slate-50 p-3 space-y-2">
      <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
        <MessageCircle className="w-4 h-4 text-orange-600" />
        <span>{title}</span>
      </div>
      <div className="max-h-44 overflow-y-auto space-y-1.5 bg-white p-2.5 rounded-lg border border-slate-100">
        {messages.length === 0 ? (
          <p className="text-[11px] text-slate-400 text-center py-2">
            No messages yet. Start the conversation!
          </p>
        ) : (
          messages.map((m) => (
            <div key={m._id} className="text-xs bg-stone-50 px-2.5 py-1.5 rounded-lg">
              <span className="font-bold text-slate-900">{m.senderName}</span>{" "}
              <span className="text-[10px] text-orange-700">({m.senderRole})</span>:{" "}
              <span className="text-slate-700">{m.message}</span>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={handleSend} className="flex gap-2">
        <input
          type="text"
          placeholder="Type a message..."
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="flex-1 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs bg-white"
        />
        <button
          type="submit"
          disabled={sending}
          className="px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold inline-flex items-center gap-1 hover:bg-orange-700 disabled:opacity-60"
        >
          <Send className="w-3.5 h-3.5" />
          <span>Send</span>
        </button>
      </form>
    </div>
  );
};

export default RealtimeChatBox;
