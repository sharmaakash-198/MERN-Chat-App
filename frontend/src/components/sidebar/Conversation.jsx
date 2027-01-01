import { useAuthContext } from "../../context/AuthContext";
import { useSocketContext } from "../../context/SocketContext";
import { extractTime } from "../../utils/extractTime";
import useConversation from "../../zustand/useConversation";

const Conversation = ({ conversation }) => {
	const { authUser } = useAuthContext();
	const { selectedConversation, setSelectedConversation, unreadCounts, typingUsers } = useConversation();
	const { onlineUsers } = useSocketContext();

	const id = String(conversation._id);
	const isSelected = selectedConversation?._id === conversation._id;
	const isOnline = onlineUsers.includes(conversation._id);
	const unreadCount = unreadCounts[id] || 0;
	const isTyping = Boolean(typingUsers[id]);

	const sentByMe =
		conversation.lastMessageSenderId &&
		String(conversation.lastMessageSenderId) === String(authUser?._id);

	let previewText = "No messages yet";
	if (conversation.lastMessageIsDeleted) {
		previewText = "Message deleted";
	} else if (conversation.lastMessage) {
		previewText = sentByMe ? `You: ${conversation.lastMessage}` : conversation.lastMessage;
	}

	const timeLabel = conversation.lastMessageAt ? extractTime(conversation.lastMessageAt) : "";

	return (
		<button
			type='button'
			onClick={() => setSelectedConversation(conversation)}
			className={`relative flex w-full text-left gap-3 items-center px-3 py-2.5 rounded-xl transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-soft ${
				isSelected ? "bg-elevated" : "hover:bg-[var(--hover)]"
			}`}
		>
			{isSelected && (
				<span
					aria-hidden='true'
					className='absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full bg-accent-soft'
				/>
			)}

			<div className='relative shrink-0'>
				<img
					src={conversation.profilePic}
					alt={`${conversation.fullName} avatar`}
					className='w-11 h-11 rounded-full object-cover bg-elevated'
				/>
				{isOnline && (
					<span
						aria-label='Online'
						className='absolute bottom-0 right-0 w-3 h-3 rounded-full bg-online ring-2 ring-surface'
					/>
				)}
			</div>

			<div className='flex flex-col flex-1 min-w-0'>
				<div className='flex gap-2 justify-between items-baseline'>
					<p className={`text-sm truncate ${unreadCount > 0 ? "font-bold text-ink" : "font-semibold text-ink"}`}>
						{conversation.fullName}
					</p>
					{timeLabel && (
						<span
							className={`text-[11px] shrink-0 ${
								unreadCount > 0 ? "font-semibold text-accent-soft" : "text-muted"
							}`}
						>
							{timeLabel}
						</span>
					)}
				</div>

				<div className='flex items-center justify-between gap-2 mt-0.5'>
					{isTyping ? (
						<span className='text-xs font-medium text-accent-soft truncate'>Typing...</span>
					) : (
						<span
							className={`text-xs truncate ${
								conversation.lastMessageIsDeleted ? "italic text-muted" : unreadCount > 0 ? "text-ink font-medium" : "text-muted"
							}`}
						>
							{previewText}
						</span>
					)}

					{unreadCount > 0 && (
						<span className='inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-accent text-white text-[11px] font-semibold shrink-0'>
							{unreadCount > 99 ? "99+" : unreadCount}
						</span>
					)}
				</div>
			</div>
		</button>
	);
};
export default Conversation;
