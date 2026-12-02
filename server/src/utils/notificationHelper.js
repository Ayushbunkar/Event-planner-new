import Notification from "../models/notificationModel.js";
import User from "../models/userModel.js";

const sendExpoPush = async (tokens = [], { title, body, data = {} }) => {
  const validTokens = tokens.filter((t) => typeof t === "string" && t.startsWith("ExponentPushToken["));
  if (validTokens.length === 0) return;
  try {
    await fetch("https://exp.host/--/api/v2/push/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        validTokens.map((to) => ({
          to,
          sound: "default",
          title,
          body,
          data,
        }))
      ),
    });
  } catch {
    // Non-fatal push error
  }
};

export const createNotification = async ({
  userId,
  type,
  title,
  titleHi = "",
  message,
  messageHi = "",
  link = "",
  channel = "in_app",
  dedupeKey = null,
  metadata = {},
}) => {
  try {
    if (dedupeKey) {
      const exists = await Notification.findOne({ userId, dedupeKey });
      if (exists) return exists;
    }
    const notif = await Notification.create({
      userId,
      type,
      title,
      titleHi,
      message,
      messageHi,
      link,
      channel,
      dedupeKey,
      metadata,
    });

    const user = await User.findById(userId).select("expoPushTokens");
    if (user?.expoPushTokens?.length) {
      sendExpoPush(user.expoPushTokens, {
        title,
        body: message,
        data: { type, link, ...metadata },
      });
    }

    return notif;
  } catch (err) {
    console.error("Notification error:", err.message);
    return null;
  }
};
