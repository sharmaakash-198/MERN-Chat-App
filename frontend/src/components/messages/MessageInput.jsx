import { useCallback, useEffect, useRef, useState } from "react";
import { IoSend } from "react-icons/io5";
import { useSocketContext } from "../../context/SocketContext";
import useSendMessage from "../../hooks/useSendMessage";
import useConversation from "../../zustand/useConversation";

const STOP_TYPING_DELAY_MS = 1500;

const MessageInput = () => {
	const [message, setMessage] = useState("");
	const { loading, sendMessage } = useSendMessage();
	const { socket } = useSocketContext();
	const { selectedConversation } = useConversation();
	const receiverId = selectedConversation?._id;
	const isTypingRef = useRef(false);
	const stopTypingTimerRef = useRef(null);

	const emitStopTyping = useCallback(
		(targetId) => {
			if (stopTypingTimerRef.current) {
				clearTimeout(stopTypingTimerRef.current);
				stopTypingTimerRef.current = null;
			}
			if (isTypingRef.current && socket && targetId) {
				socket.emit("stopTyping", { receiverId: targetId });
			}
			isTypingRef.current = false;
		},
		[socket]
	);

	useEffect(() => {
		return () => {
			emitStopTyping(receiverId);
		};
	}, [receiverId, emitStopTyping]);

	const handleChange = (e) => {
		const value = e.target.value;
		setMessage(value);

		if (!socket || !receiverId) return;

		if (!value.trim()) {
			emitStopTyping(receiverId);
			return;
		}

		if (!isTypingRef.current) {
			socket.emit("typing", { receiverId });
			isTypingRef.current = true;
		}

		if (stopTypingTimerRef.current) {
			clearTimeout(stopTypingTimerRef.current);
		}
		stopTypingTimerRef.current = setTimeout(() => {
			emitStopTyping(receiverId);
		}, STOP_TYPING_DELAY_MS);
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		const trimmed = message.trim();
		if (!trimmed) return;
		emitStopTyping(receiverId);
		await sendMessage(trimmed);
		setMessage("");
	};

	const canSend = Boolean(message.trim()) && !loading;

	return (
		<form
			onSubmit={handleSubmit}
			className='px-4 sm:px-6 py-3 bg-surface border-t border-line shrink-0'
		>
			<div className='flex items-center gap-2.5'>
				<input
					type='text'
					aria-label='Message'
					className='flex-1 h-11 px-4 rounded-xl bg-elevated border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-accent-soft focus:ring-2 focus:ring-accent-soft/20 transition-colors'
					placeholder={
						selectedConversation ? `Message ${selectedConversation.fullName}` : "Send a message"
					}
					maxLength={2000}
					value={message}
					onChange={handleChange}
				/>
				<button
					type='submit'
					aria-label='Send message'
					disabled={!canSend}
					className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft ${
						canSend
							? "bg-accent hover:bg-accent-hover text-white cursor-pointer"
							: "bg-elevated text-muted cursor-not-allowed"
					}`}
				>
					{loading ? (
						<span className='loading loading-spinner loading-xs'></span>
					) : (
						<IoSend className='w-4 h-4' />
					)}
				</button>
			</div>
		</form>
	);
};
export default MessageInput;
