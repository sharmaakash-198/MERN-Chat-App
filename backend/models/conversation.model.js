import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
	{
		participants: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: "User",
			},
		],
		// Kept for backward-compatible reads of legacy documents; new messages link via Message.conversationId
		messages: [
			{
				type: mongoose.Schema.Types.ObjectId,
				ref: "Message",
				default: [],
			},
		],
		lastMessage: {
			type: String,
			default: "",
		},
		lastMessageAt: {
			type: Date,
			default: null,
		},
		lastMessageSenderId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "User",
			default: null,
		},
		lastMessageIsDeleted: {
			type: Boolean,
			default: false,
		},
		lastMessageId: {
			type: mongoose.Schema.Types.ObjectId,
			ref: "Message",
			default: null,
		},
	},
	{ timestamps: true }
);

conversationSchema.index({ participants: 1 });

const Conversation = mongoose.model("Conversation", conversationSchema);

export default Conversation;
