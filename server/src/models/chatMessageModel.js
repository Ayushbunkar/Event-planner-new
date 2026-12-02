import mongoose from "mongoose";

const chatMessageSchema = new mongoose.Schema(
  {
    threadType: {
      type: String,
      enum: ["booking", "rfq"],
      required: true,
      index: true,
    },
    threadId: {
      type: String,
      required: true,
      index: true,
    },
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    senderName: { type: String, required: true },
    senderRole: { type: String, default: "Customer" },
    message: { type: String, required: true, trim: true, maxlength: 2000 },
  },
  { timestamps: true }
);

chatMessageSchema.index({ threadType: 1, threadId: 1, createdAt: 1 });

const ChatMessage = mongoose.model("ChatMessage", chatMessageSchema);
export default ChatMessage;
