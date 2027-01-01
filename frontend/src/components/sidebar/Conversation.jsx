import { useAuthContext } from "../../context/AuthContext";
import { useSocketContext } from "../../context/SocketContext";
import { extractTime } from "../../utils/extractTime";
import useConversation from "../../zustand/useConversation";

const Conversation = ({ conversation, lastIdx, emoji }) => {
	const { authUser } = useAuthContext();
	const { selectedConversation, setSelectedConversation, unreadCounts, typingUsers } = useConversation();

	const id = String(conversation._id);
	const isSelected = selectedConversation?._id === conversation._id;
	const { onlineUsers } = useSocketContext();
	const isOnline = onlineUsers.includes(conversation._id);
	const unreadCount = unreadCounts[id] || 0;
	const isTyping = Boolean(typingUsers[id]);

	const sentByMe =
		conversation.lastMessageSenderId &&
		String(conversation.lastMessageSenderId) === String(authUser?._id);

	let previewText = "";
	if (conversation.lastMessageIsDeleted) {
		previewText = "Message deleted";
	} else if (conversation.lastMessage) {
		previewText = sentByMe ? `You: ${conversation.lastMessage}` : conversation.lastMessage;
	}

	const timeLabel = conversation.lastMessageAt ? extractTime(conversation.lastMessageAt) : "";

	return (
		<>
			<button
				type='button'
				className={`flex w-full text-left gap-2 items-center hover:bg-sky-500 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 rounded p-2 py-1.5 cursor-pointer
				${isSelected ? "bg-sky-500" : ""}
			`}
				onClick={() => setSelectedConversation(conversation)}
			>
				<div className={`avatar ${isOnline ? "online" : ""}`}>
					<div className='w-12 rounded-full'>
						<img src={conversation.profilePic} alt={`${conversation.fullName} avatar`} />
					</div>
				</div>

				<div className='flex flex-col flex-1 min-w-0'>
					<div className='flex gap-2 justify-between items-center'>
						<p className='font-bold text-gray-200 truncate'>{conversation.fullName}</p>
						<div className='flex items-center gap-1.5 shrink-0'>
							{timeLabel && (
								<span className={`text-[11px] ${isSelected ? "text-gray-100" : "text-gray-300"}`}>
									{timeLabel}
								</span>
							)}
							{unreadCount > 0 && (
								<span className='inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-blue-500 text-white text-xs font-semibold'>
									{unreadCount > 99 ? "99+" : unreadCount}
								</span>
							)}
							<span className='text-lg'>{emoji}</span>
						</div>
					</div>
					{isTyping ? (
						<span className={`text-xs italic ${isSelected ? "text-white" : "text-emerald-300"}`}>
							typing...
						</span>
					) : previewText ? (
						<span
							className={`text-xs truncate ${
								conversation.lastMessageIsDeleted ? "italic" : ""
							} ${isSelected ? "text-gray-100" : "text-gray-300"}`}
						>
							{previewText}
						</span>
					) : null}
				</div>
			</button>

			{!lastIdx && <div className='divider my-0 py-0 h-1' />}
		</>
	);
};
export default Conversation;

