import ChatMessage from "../models/chatMessageModel.js";

// Active SSE subscribers keyed by `${threadType}:${threadId}`
const subscribers = new Map();

const broadcastMessage = (key, payload) => {
  const clients = subscribers.get(key);
  if (!clients) return;
  const line = `data: ${JSON.stringify(payload)}\n\n`;
  for (const res of clients) {
    res.write(line);
  }
};

export const getThreadMessages = async (req, res, next) => {
  try {
    const { threadType, threadId } = req.params;
    const messages = await ChatMessage.find({ threadType, threadId })
      .sort({ createdAt: 1 })
      .limit(100)
      .lean();
    res.json({ success: true, data: messages });
  } catch (err) {
    next(err);
  }
};

export const postThreadMessage = async (req, res, next) => {
  try {
    const { threadType, threadId } = req.params;
    const { message } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message cannot be empty" });
    }
    const created = await ChatMessage.create({
      threadType,
      threadId,
      senderId: req.user._id,
      senderName: req.user.name || "User",
      senderRole: req.user.role || "Customer",
      message: message.trim(),
    });
    broadcastMessage(`${threadType}:${threadId}`, created);
    res.status(201).json({ success: true, data: created });
  } catch (err) {
    next(err);
  }
};

export const streamThreadMessages = (req, res) => {
  const { threadType, threadId } = req.params;
  const key = `${threadType}:${threadId}`;

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify({ connected: true })}\n\n`);

  if (!subscribers.has(key)) subscribers.set(key, new Set());
  subscribers.get(key).add(res);

  const keepAlive = setInterval(() => {
    res.write(": ping\n\n");
  }, 25000);

  req.on("close", () => {
    clearInterval(keepAlive);
    subscribers.get(key)?.delete(res);
  });
};
