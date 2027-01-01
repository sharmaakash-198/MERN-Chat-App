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
		<div ref={containerRef} className='px-4 sm:px-6 py-4 flex-1 overflow-y-auto'>
			{!loading && hasMoreMessages && (
				<div className='flex justify-center mb-4'>
					<button
						type='button'
						onClick={handleLoadOlder}
						disabled={loadingMore}
						className='px-3.5 py-1.5 rounded-full text-xs font-medium bg-surface border border-line text-muted hover:text-ink hover:bg-elevated transition-colors disabled:opacity-60'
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
					const prev = messages[idx - 1];
					const next = messages[idx + 1];
					const showDateDivider = !prev || !isSameDay(prev.createdAt, message.createdAt);
					const dateLabel = showDateDivider ? formatMessageDate(message.createdAt) : "";

					const sameAsPrev =
						Boolean(prev) &&
						!showDateDivider &&
						String(prev.senderId) === String(message.senderId);
					const sameAsNext =
						Boolean(next) &&
						isSameDay(message.createdAt, next.createdAt) &&
						String(next.senderId) === String(message.senderId);

					const isGroupStart = !sameAsPrev;
					const isGroupEnd = !sameAsNext;

					return (
						<div key={message._id} ref={idx === messages.length - 1 ? lastMessageRef : null}>
							{showDateDivider && dateLabel && (
								<div className='flex justify-center my-5'>
									<span className='px-3 py-1 text-[11px] font-medium text-muted bg-surface border border-line rounded-full'>
										{dateLabel}
									</span>
								</div>
							)}
							<Message message={message} isGroupStart={isGroupStart} isGroupEnd={isGroupEnd} />
						</div>
					);
				})}

			{loading && [...Array(3)].map((_, idx) => <MessageSkeleton key={idx} />)}

			{!loading && messages.length === 0 && (
				<div className='h-full flex items-center justify-center'>
					<p className='text-sm text-muted bg-surface border border-line px-4 py-2 rounded-full'>
						Say hello to start the conversation
					</p>
				</div>
			)}
		</div>
	);
};
export default Messages;
