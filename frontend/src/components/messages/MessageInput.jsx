import { useCallback, useEffect, useRef, useState } from "react";
import { BsSend } from "react-icons/bs";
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

	return (
		<form className='px-4 my-3' onSubmit={handleSubmit}>
			<div className='w-full relative'>
				<input
					type='text'
					aria-label='Message'
					className='border text-sm rounded-lg block w-full p-2.5 pr-10 bg-gray-700 border-gray-600 text-white'
					placeholder='Send a message'
					maxLength={2000}
					value={message}
					onChange={handleChange}
				/>
				<button
					type='submit'
					aria-label='Send message'
					disabled={loading}
					className='absolute inset-y-0 end-0 flex items-center pe-3 text-white disabled:opacity-50'
				>
					{loading ? <div className='loading loading-spinner loading-sm'></div> : <BsSend />}
				</button>
			</div>
		</form>
	);
};
export default MessageInput;


