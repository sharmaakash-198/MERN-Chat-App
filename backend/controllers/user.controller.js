import Conversation from "../models/conversation.model.js";
import Message from "../models/message.model.js";
import User from "../models/user.model.js";

const buildPreview = (text = "") => text.slice(0, 120);

export const getUsersForSidebar = async (req, res) => {
	try {
		const loggedInUserId = req.user._id;
		const loggedInIdStr = String(loggedInUserId);

		const [users, conversations] = await Promise.all([
			User.find({ _id: { $ne: loggedInUserId } }).select("-password").lean(),
			Conversation.find({ participants: loggedInUserId })
				.select("participants messages lastMessage lastMessageAt lastMessageSenderId lastMessageIsDeleted lastMessageId")
				.lean(),
		]);

		const previewByUserId = new Map();

		await Promise.all(
			conversations.map(async (conv) => {
				const otherId = conv.participants.map(String).find((id) => id !== loggedInIdStr);
				if (!otherId) return;

				if (conv.lastMessageAt) {
					previewByUserId.set(otherId, {
						lastMessage: conv.lastMessage || "",
						lastMessageAt: conv.lastMessageAt,
						lastMessageSenderId: conv.lastMessageSenderId || null,
						lastMessageIsDeleted: Boolean(conv.lastMessageIsDeleted),
						lastMessageId: conv.lastMessageId || null,
					});
					return;
				}

				// Legacy fallback when conversation hasn't been lazily backfilled yet
				if (Array.isArray(conv.messages) && conv.messages.length > 0) {
					const latest = await Message.findOne({ _id: { $in: conv.messages } })
						.sort({ createdAt: -1, _id: -1 })
						.lean();
					if (latest) {
						previewByUserId.set(otherId, {
							lastMessage: latest.isDeleted ? "" : buildPreview(latest.message),
							lastMessageAt: latest.createdAt,
							lastMessageSenderId: latest.senderId,
							lastMessageIsDeleted: Boolean(latest.isDeleted),
							lastMessageId: latest._id,
						});
					}
				}
			})
		);

		const enrichedUsers = users.map((user) => {
			const preview = previewByUserId.get(String(user._id));
			return {
				...user,
				lastMessage: preview?.lastMessage || "",
				lastMessageAt: preview?.lastMessageAt || null,
				lastMessageSenderId: preview?.lastMessageSenderId || null,
				lastMessageIsDeleted: Boolean(preview?.lastMessageIsDeleted),
				lastMessageId: preview?.lastMessageId || null,
			};
		});

		enrichedUsers.sort((a, b) => {
			if (a.lastMessageAt && b.lastMessageAt) {
				return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
			}
			if (a.lastMessageAt) return -1;
			if (b.lastMessageAt) return 1;
			return a.fullName.localeCompare(b.fullName);
		});

		res.status(200).json(enrichedUsers);
	} catch (error) {
		console.error("Error in getUsersForSidebar: ", error.message);
		res.status(500).json({ error: "Internal server error" });
	}
};
