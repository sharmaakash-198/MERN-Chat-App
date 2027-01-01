import { useEffect, useRef } from "react";
import useGetMessages from "../../hooks/useGetMessages";
import { formatMessageDate, isSameDay } from "../../utils/extractTime";
import MessageSkeleton from "../skeletons/MessageSkeleton";
import Message from "./Message";

const Messages = () => {
	const { messages, loading, loadingMore, hasMoreMessages, loadOlderMessages } = useGetMessages();
	const containerRef = useRef(null);
	const lastMessageRef = useRef(null);
	const lastMessageIdRef = useRef(null);
	const prevScrollHeightRef = useRef(null);

	useEffect(() => {
		const container = containerRef.current;

		// Preserve scroll offset after prepending older messages
		if (prevScrollHeightRef.current !== null && container) {
			const delta = container.scrollHeight - prevScrollHeightRef.current;
			container.scrollTop += delta;
			prevScrollHeightRef.current = null;
			return;
		}

		const latestId = messages.length > 0 ? String(messages[messages.length - 1]._id) : null;
		if (!latestId || latestId === lastMessageIdRef.current) return;

		lastMessageIdRef.current = latestId;
		const timer = setTimeout(() => {
			lastMessageRef.current?.scrollIntoView({ behavior: "smooth" });
		}, 100);
		return () => clearTimeout(timer);
	}, [messages]);

	const handleLoadOlder = async () => {
		if (containerRef.current) {
			prevScrollHeightRef.current = containerRef.current.scrollHeight;
		}
		await loadOlderMessages();
	};

	return (
		<div ref={containerRef} className='px-4 flex-1 overflow-auto'>
			{!loading && hasMoreMessages && (
				<div className='flex justify-center my-2'>
					<button
						type='button'
						onClick={handleLoadOlder}
						disabled={loadingMore}
						className='btn btn-xs btn-ghost text-gray-200 hover:bg-gray-700/60'
					>
						{loadingMore ? (
							<span className='loading loading-spinner loading-xs'></span>
						) : (
							"Load older messages"
						)}
					</button>
				</div>
			)}

			{!loading &&
				messages.length > 0 &&
				messages.map((message, idx) => {
					const showDateDivider = idx === 0 || !isSameDay(messages[idx - 1].createdAt, message.createdAt);
					const dateLabel = showDateDivider ? formatMessageDate(message.createdAt) : "";

					return (
						<div key={message._id} ref={idx === messages.length - 1 ? lastMessageRef : null}>
							{showDateDivider && dateLabel && (
								<div className='flex justify-center my-3'>
									<span className='px-3 py-0.5 text-xs text-gray-200 bg-gray-800/70 rounded-full'>
										{dateLabel}
									</span>
								</div>
							)}
							<Message message={message} />
						</div>
					);
				})}

			{loading && [...Array(3)].map((_, idx) => <MessageSkeleton key={idx} />)}
			{!loading && messages.length === 0 && (
				<p className='text-center text-gray-200'>Send a message to start the conversation</p>
			)}
		</div>
	);
};
export default Messages;

