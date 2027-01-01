import mongoose from "mongoose";
import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import { getReceiverSocketIds, io } from "../socket/socket.js";

const MAX_MESSAGE_LENGTH = 2000;
const MAX_PREVIEW_LENGTH = 120;
const DEFAULT_PAGE_LIMIT = 30;
const MAX_PAGE_LIMIT = 50;
const ALLOWED_REACTIONS = new Set(["👍", "❤️", "😂", "😮", "😢", "🙏"]);

const buildPreview = (text = "") => text.slice(0, MAX_PREVIEW_LENGTH);

const emitToParticipants = (senderId, receiverId, eventName, payload) => {
	const socketIds = new Set([
		...getReceiverSocketIds(receiverId),
		...getReceiverSocketIds(senderId),
	]);
	if (socketIds.size > 0) {
		io.to(Array.from(socketIds)).emit(eventName, payload);
	}
};

const findConversationForMessage = async (msg) => {
	if (msg.conversationId) {
		const byId = await Conversation.findById(msg.conversationId);
		if (byId) return byId;
	}
	return Conversation.findOne({
		participants: { $all: [msg.senderId, msg.receiverId] },
	});
};

const isLatestInConversation = (conversation, messageId) => {
	if (!conversation) return false;
	if (conversation.lastMessageId) {
		return conversation.lastMessageId.equals(messageId);
	}
	const legacyIds = conversation.messages;
	if (Array.isArray(legacyIds) && legacyIds.length > 0) {
		return legacyIds[legacyIds.length - 1].equals(messageId);
	}
	return false;
};

export const sendMessage = async (req, res) => {
	try {
		const { message } = req.body;
		const { id: receiverId } = req.params;
		const senderId = req.user._id;

		if (!mongoose.Types.ObjectId.isValid(receiverId)) {
			return res.status(400).json({ error: "Invalid receiver ID" });
		}

		if (senderId.equals(receiverId)) {
			return res.status(400).json({ error: "Cannot send a message to yourself" });
		}

		const trimmedMessage = typeof message === "string" ? message.trim() : "";
		if (!trimmedMessage) {
			return res.status(400).json({ error: "Message cannot be empty" });
		}

		if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
			return res.status(400).json({ error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer` });
		}

		let conversation = await Conversation.findOne({
			participants: { $all: [senderId, receiverId] },
		});

		if (!conversation) {
			conversation = await Conversation.create({
				participants: [senderId, receiverId],
			});
		}

		const newMessage = new Message({
			conversationId: conversation._id,
			senderId,
			receiverId,
			message: trimmedMessage,
		});

		await newMessage.save();

		conversation.lastMessage = buildPreview(trimmedMessage);
		conversation.lastMessageAt = newMessage.createdAt;
		conversation.lastMessageSenderId = senderId;
		conversation.lastMessageIsDeleted = false;
		conversation.lastMessageId = newMessage._id;
		await conversation.save();

		// Deliver real-time message to receiver and sender's other open tabs
		emitToParticipants(senderId, receiverId, "newMessage", newMessage);

		res.status(201).json(newMessage);
	} catch (error) {
		console.log("Error in sendMessage controller: ", error.message);
		res.status(500).json({ error: "Internal server error" });
	}
};

export const getMessages = async (req, res) => {
	try {
		const { id: userToChatId } = req.params;
		const senderId = req.user._id;

		if (!mongoose.Types.ObjectId.isValid(userToChatId)) {
			return res.status(400).json({ error: "Invalid user ID" });
		}

		const conversation = await Conversation.findOne({
			participants: { $all: [senderId, userToChatId] },
		});

		if (!conversation) {
			return res.status(200).json({ messages: [], hasMore: false, nextCursor: null });
		}

		const parsedLimit = Number.parseInt(req.query.limit, 10);
		const limit = Number.isNaN(parsedLimit)
			? DEFAULT_PAGE_LIMIT
			: Math.min(Math.max(parsedLimit, 1), MAX_PAGE_LIMIT);

		let beforeDate = null;
		if (req.query.before) {
			const candidate = new Date(req.query.before);
			if (Number.isNaN(candidate.getTime())) {
				return res.status(400).json({ error: "Invalid pagination cursor" });
			}
			beforeDate = candidate;
		}

		const beforeId =
			typeof req.query.beforeId === "string" && mongoose.Types.ObjectId.isValid(req.query.beforeId)
				? new mongoose.Types.ObjectId(req.query.beforeId)
				: null;

		const otherObjectId = new mongoose.Types.ObjectId(userToChatId);
		const baseFilter = {
			$or: [
				{ conversationId: conversation._id },
				{ conversationId: null, senderId, receiverId: otherObjectId },
				{ conversationId: null, senderId: otherObjectId, receiverId: senderId },
			],
		};

		const cursorFilter = beforeDate
			? beforeId
				? {
						$or: [
							{ createdAt: { $lt: beforeDate } },
							{ createdAt: beforeDate, _id: { $lt: beforeId } },
						],
					}
				: { createdAt: { $lt: beforeDate } }
			: null;

		const query = cursorFilter ? { $and: [baseFilter, cursorFilter] } : baseFilter;

		const docs = await Message.find(query)
			.sort({ createdAt: -1, _id: -1 })
			.limit(limit + 1)
			.lean();

		const hasMore = docs.length > limit;
		const page = (hasMore ? docs.slice(0, limit) : docs).reverse();

		const nextCursor =
			hasMore && page.length > 0
				? {
						before: page[0].createdAt.toISOString(),
						beforeId: String(page[0]._id),
					}
				: null;

		// Lazy backfill for legacy messages missing conversationId
		const legacyIds = page.filter((doc) => !doc.conversationId).map((doc) => doc._id);
		if (legacyIds.length > 0) {
			Message.updateMany(
				{ _id: { $in: legacyIds }, conversationId: null },
				{ $set: { conversationId: conversation._id } }
			).catch((err) => console.error("Legacy message backfill failed:", err.message));
		}

		// Lazy backfill for legacy conversation missing lastMessage metadata
		if (!beforeDate && page.length > 0 && !conversation.lastMessageAt) {
			const latest = page[page.length - 1];
			Conversation.updateOne(
				{ _id: conversation._id, lastMessageAt: null },
				{
					$set: {
						lastMessage: latest.isDeleted ? "" : buildPreview(latest.message),
						lastMessageAt: latest.createdAt,
						lastMessageSenderId: latest.senderId,
						lastMessageIsDeleted: Boolean(latest.isDeleted),
						lastMessageId: latest._id,
					},
				}
			).catch((err) => console.error("Legacy conversation backfill failed:", err.message));
		}

		res.status(200).json({ messages: page, hasMore, nextCursor });
	} catch (error) {
		console.log("Error in getMessages controller: ", error.message);
		res.status(500).json({ error: "Internal server error" });
	}
};

export const editMessage = async (req, res) => {
	try {
		const { messageId } = req.params;
		const { message } = req.body;
		const userId = req.user._id;

		if (!mongoose.Types.ObjectId.isValid(messageId)) {
			return res.status(400).json({ error: "Invalid message ID" });
		}

		const trimmedMessage = typeof message === "string" ? message.trim() : "";
		if (!trimmedMessage) {
			return res.status(400).json({ error: "Message cannot be empty" });
		}

		if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
			return res.status(400).json({ error: `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer` });
		}

		const existing = await Message.findById(messageId);
		if (!existing) {
			return res.status(404).json({ error: "Message not found" });
		}

		if (!existing.senderId.equals(userId)) {
			return res.status(403).json({ error: "You can only edit your own messages" });
		}

		if (existing.isDeleted) {
			return res.status(400).json({ error: "Cannot edit a deleted message" });
		}

		existing.message = trimmedMessage;
		existing.editedAt = new Date();
		await existing.save();

		const conversation = await findConversationForMessage(existing);
		if (isLatestInConversation(conversation, existing._id)) {
			conversation.lastMessage = buildPreview(trimmedMessage);
			conversation.lastMessageAt = existing.createdAt;
			conversation.lastMessageSenderId = existing.senderId;
			conversation.lastMessageIsDeleted = false;
			conversation.lastMessageId = existing._id;
			await conversation.save();
		}

		emitToParticipants(existing.senderId, existing.receiverId, "messageUpdated", existing);

		res.status(200).json(existing);
	} catch (error) {
		console.error("Error in editMessage controller:", error.message);
		res.status(500).json({ error: "Internal server error" });
	}
};

export const deleteMessage = async (req, res) => {
	try {
		const { messageId } = req.params;
		const userId = req.user._id;

		if (!mongoose.Types.ObjectId.isValid(messageId)) {
			return res.status(400).json({ error: "Invalid message ID" });
		}

		const existing = await Message.findById(messageId);
		if (!existing) {
			return res.status(404).json({ error: "Message not found" });
		}

		if (!existing.senderId.equals(userId)) {
			return res.status(403).json({ error: "You can only delete your own messages" });
		}

		if (existing.isDeleted) {
			return res.status(200).json(existing);
		}

		existing.isDeleted = true;
		existing.message = "";
		existing.reactions = [];
		existing.editedAt = null;
		await existing.save();

		const conversation = await findConversationForMessage(existing);
		if (isLatestInConversation(conversation, existing._id)) {
			conversation.lastMessage = "";
			conversation.lastMessageAt = existing.createdAt;
			conversation.lastMessageSenderId = existing.senderId;
			conversation.lastMessageIsDeleted = true;
			conversation.lastMessageId = existing._id;
			await conversation.save();
		}

		emitToParticipants(existing.senderId, existing.receiverId, "messageDeleted", existing);

		res.status(200).json(existing);
	} catch (error) {
		console.error("Error in deleteMessage controller:", error.message);
		res.status(500).json({ error: "Internal server error" });
	}
};

export const toggleReaction = async (req, res) => {
	try {
		const { messageId } = req.params;
		const { emoji } = req.body;
		const userId = req.user._id;

		if (!mongoose.Types.ObjectId.isValid(messageId)) {
			return res.status(400).json({ error: "Invalid message ID" });
		}

		if (typeof emoji !== "string" || !ALLOWED_REACTIONS.has(emoji)) {
			return res.status(400).json({ error: "Unsupported reaction emoji" });
		}

		const existing = await Message.findById(messageId);
		if (!existing) {
			return res.status(404).json({ error: "Message not found" });
		}

		const isParticipant = existing.senderId.equals(userId) || existing.receiverId.equals(userId);
		if (!isParticipant) {
			return res.status(403).json({ error: "You are not a participant in this conversation" });
		}

		if (existing.isDeleted) {
			return res.status(400).json({ error: "Cannot react to a deleted message" });
		}

		const currentReactions = Array.isArray(existing.reactions) ? existing.reactions : [];
		const matchIdx = currentReactions.findIndex(
			(reaction) => reaction.emoji === emoji && reaction.userId.equals(userId)
		);

		if (matchIdx >= 0) {
			currentReactions.splice(matchIdx, 1);
		} else {
			currentReactions.push({ emoji, userId });
		}

		existing.reactions = currentReactions;
		await existing.save();

		emitToParticipants(existing.senderId, existing.receiverId, "messageUpdated", existing);

		res.status(200).json(existing);
	} catch (error) {
		console.error("Error in toggleReaction controller:", error.message);
		res.status(500).json({ error: "Internal server error" });
	}
};
