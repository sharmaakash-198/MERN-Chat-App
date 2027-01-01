import { create } from "zustand";
import { sortConversationsByRecent } from "../utils/messageUtils";

const useConversation = create((set) => ({
	selectedConversation: null,
	setSelectedConversation: (selectedConversation) =>
		set((state) => {
			if (!selectedConversation?._id) {
				return { selectedConversation };
			}
			const id = String(selectedConversation._id);
			if (!state.unreadCounts[id]) {
				return { selectedConversation };
			}
			const nextUnread = { ...state.unreadCounts };
			delete nextUnread[id];
			return { selectedConversation, unreadCounts: nextUnread };
		}),
	conversations: [],
	setConversations: (conversations) => set({ conversations }),
	messages: [],
	hasMoreMessages: false,
	nextCursor: null,
	setPagination: (hasMoreMessages, nextCursor) => set({ hasMoreMessages, nextCursor }),
	setMessages: (updater) =>
		set((state) => ({
			messages: typeof updater === "function" ? updater(state.messages) : updater,
		})),
	updateMessage: (updated) =>
		set((state) => {
			if (!updated?._id) return state;
			const id = String(updated._id);
			let changed = false;
			const nextMessages = state.messages.map((msg) => {
				if (String(msg._id) === id) {
					changed = true;
					return { ...updated, shouldShake: false };
				}
				return msg;
			});
			return changed ? { messages: nextMessages } : state;
		}),
	upsertConversationPreview: (message, myId, { onlyIfLatest = false } = {}) =>
		set((state) => {
			if (!message?._id || !myId) return state;
			const me = String(myId);
			const otherId = String(message.senderId) === me ? String(message.receiverId) : String(message.senderId);

			let changed = false;
			const updated = state.conversations.map((conv) => {
				if (String(conv._id) !== otherId) return conv;
				if (onlyIfLatest && String(conv.lastMessageId) !== String(message._id)) {
					return conv;
				}
				changed = true;
				return {
					...conv,
					lastMessage: message.isDeleted ? "" : (message.message || "").slice(0, 120),
					lastMessageAt: message.createdAt || conv.lastMessageAt,
					lastMessageSenderId: message.senderId,
					lastMessageIsDeleted: Boolean(message.isDeleted),
					lastMessageId: message._id,
				};
			});

			return changed ? { conversations: sortConversationsByRecent(updated) } : state;
		}),
	unreadCounts: {},
	incrementUnread: (userId) =>
		set((state) => {
			if (!userId) return state;
			const id = String(userId);
			return {
				unreadCounts: {
					...state.unreadCounts,
					[id]: (state.unreadCounts[id] || 0) + 1,
				},
			};
		}),
	clearUnread: (userId) =>
		set((state) => {
			if (!userId) return state;
			const id = String(userId);
			if (!state.unreadCounts[id]) return state;
			const nextUnread = { ...state.unreadCounts };
			delete nextUnread[id];
			return { unreadCounts: nextUnread };
		}),
	typingUsers: {},
	setUserTyping: (userId, isTyping) =>
		set((state) => {
			if (!userId) return state;
			const id = String(userId);
			if (isTyping) {
				if (state.typingUsers[id]) return state;
				return { typingUsers: { ...state.typingUsers, [id]: true } };
			}
			if (!state.typingUsers[id]) return state;
			const nextTyping = { ...state.typingUsers };
			delete nextTyping[id];
			return { typingUsers: nextTyping };
		}),
	searchQuery: "",
	setSearchQuery: (searchQuery) => set({ searchQuery }),
	resetConversationState: () =>
		set({
			selectedConversation: null,
			conversations: [],
			messages: [],
			hasMoreMessages: false,
			nextCursor: null,
			unreadCounts: {},
			typingUsers: {},
			searchQuery: "",
		}),
}));

export default useConversation;
