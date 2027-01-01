import { useEffect, useRef } from "react";

import { useAuthContext } from "../context/AuthContext";
import { useSocketContext } from "../context/SocketContext";
import useConversation from "../zustand/useConversation";

import notificationSound from "../assets/sounds/notification.mp3";

const TYPING_TIMEOUT_MS = 5000;

const useListenMessages = () => {
	const { socket } = useSocketContext();
	const { authUser } = useAuthContext();
	const { setMessages, updateMessage, upsertConversationPreview, incrementUnread, setUserTyping } =
		useConversation();
	const typingTimersRef = useRef(new Map());

	useEffect(() => {
		if (!socket) return;

		const timers = typingTimersRef.current;

		const clearTypingTimer = (userId) => {
			const existing = timers.get(userId);
			if (existing) {
				clearTimeout(existing);
				timers.delete(userId);
			}
		};

		const handleNewMessage = (newMessage) => {
			const myId = String(authUser?._id);
			const activeConversation = useConversation.getState().selectedConversation;
			const otherId = activeConversation ? String(activeConversation._id) : null;
			const senderId = String(newMessage.senderId);
			const receiverId = String(newMessage.receiverId);

			// Clear typing indicator immediately when a message arrives from that sender
			clearTypingTimer(senderId);
			setUserTyping(senderId, false);

			// Update sidebar preview & move conversation to top
			upsertConversationPreview(newMessage, myId);

			const isForCurrentChat =
				otherId &&
				((senderId === myId && receiverId === otherId) || (senderId === otherId && receiverId === myId));

			if (isForCurrentChat) {
				const messageWithShake =
					senderId === myId ? { ...newMessage } : { ...newMessage, shouldShake: true };
				setMessages((prev) =>
					prev.some((msg) => msg._id === newMessage._id) ? prev : [...prev, messageWithShake]
				);
			} else if (receiverId === myId) {
				incrementUnread(senderId);
			}

			// Play sound when we receive a message (we are the receiver)
			if (receiverId === myId) {
				const sound = new Audio(notificationSound);
				sound.play()?.catch(() => {});
			}
		};

		const handleMessageUpdated = (updatedMessage) => {
			const myId = String(authUser?._id);
			updateMessage(updatedMessage);
			upsertConversationPreview(updatedMessage, myId, { onlyIfLatest: true });
		};

		const handleMessageDeleted = (deletedMessage) => {
			const myId = String(authUser?._id);
			updateMessage(deletedMessage);
			upsertConversationPreview(deletedMessage, myId, { onlyIfLatest: true });
		};

		const handleUserTyping = ({ senderId } = {}) => {
			if (!senderId) return;
			const id = String(senderId);
			setUserTyping(id, true);
			clearTypingTimer(id);
			const timer = setTimeout(() => {
				timers.delete(id);
				setUserTyping(id, false);
			}, TYPING_TIMEOUT_MS);
			timers.set(id, timer);
		};

		const handleUserStoppedTyping = ({ senderId } = {}) => {
			if (!senderId) return;
			const id = String(senderId);
			clearTypingTimer(id);
			setUserTyping(id, false);
		};

		socket.on("newMessage", handleNewMessage);
		socket.on("messageUpdated", handleMessageUpdated);
		socket.on("messageDeleted", handleMessageDeleted);
		socket.on("userTyping", handleUserTyping);
		socket.on("userStoppedTyping", handleUserStoppedTyping);

		return () => {
			socket.off("newMessage", handleNewMessage);
			socket.off("messageUpdated", handleMessageUpdated);
			socket.off("messageDeleted", handleMessageDeleted);
			socket.off("userTyping", handleUserTyping);
			socket.off("userStoppedTyping", handleUserStoppedTyping);
			timers.forEach((timer) => clearTimeout(timer));
			timers.clear();
		};
	}, [
		socket,
		authUser?._id,
		setMessages,
		updateMessage,
		upsertConversationPreview,
		incrementUnread,
		setUserTyping,
	]);
};
export default useListenMessages;
