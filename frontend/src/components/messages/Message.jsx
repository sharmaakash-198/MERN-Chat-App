import { useState } from "react";
import { BsEmojiSmile, BsPencil, BsTrash } from "react-icons/bs";
import { useAuthContext } from "../../context/AuthContext";
import useMessageActions from "../../hooks/useMessageActions";
import { extractTime } from "../../utils/extractTime";
import { ALLOWED_REACTIONS, groupReactions } from "../../utils/messageUtils";
import useConversation from "../../zustand/useConversation";

const Message = ({ message }) => {
	const { authUser } = useAuthContext();
	const { selectedConversation } = useConversation();
	const { actingId, editMessage, deleteMessage, toggleReaction } = useMessageActions();

	const [isEditing, setIsEditing] = useState(false);
	const [draft, setDraft] = useState(message.message || "");
	const [showPicker, setShowPicker] = useState(false);
	const [confirmDelete, setConfirmDelete] = useState(false);

	const fromMe = message.senderId === authUser._id || message.senderId?.toString() === authUser._id?.toString();
	const formattedTime = extractTime(message.createdAt);
	const chatClassName = fromMe ? "chat-end" : "chat-start";
	const profilePic = fromMe ? authUser.profilePic : selectedConversation?.profilePic;
	const senderName = fromMe ? authUser.fullName : selectedConversation?.fullName || "User";
	const bubbleBgColor = message.isDeleted ? "bg-gray-700/70 italic text-gray-300" : fromMe ? "bg-blue-500" : "";
	const shakeClass = message.shouldShake ? "shake" : "";
	const isBusy = actingId === message._id;
	const groupedReactions = groupReactions(message.reactions, authUser._id);

	const handleStartEdit = () => {
		setDraft(message.message || "");
		setIsEditing(true);
		setShowPicker(false);
		setConfirmDelete(false);
	};

	const handleSaveEdit = async (e) => {
		e.preventDefault();
		if (draft.trim() === message.message) {
			setIsEditing(false);
			return;
		}
		const ok = await editMessage(message._id, draft);
		if (ok) setIsEditing(false);
	};

	const handleConfirmDelete = async () => {
		const ok = await deleteMessage(message._id);
		if (ok) setConfirmDelete(false);
	};

	const handleReact = async (emoji) => {
		setShowPicker(false);
		await toggleReaction(message._id, emoji);
	};

	return (
		<div className={`chat ${chatClassName} group`}>
			<div className='chat-image avatar'>
				<div className='w-10 rounded-full'>
					<img alt={`${senderName} avatar`} src={profilePic} />
				</div>
			</div>

			<div className={`flex items-center gap-1.5 ${fromMe ? "flex-row-reverse" : "flex-row"}`}>
				<div className={`chat-bubble text-white ${bubbleBgColor} ${shakeClass} pb-2 max-w-xs sm:max-w-md break-words`}>
					{message.isDeleted ? (
						<span>This message was deleted</span>
					) : isEditing ? (
						<form onSubmit={handleSaveEdit} className='flex flex-col gap-1.5 min-w-[180px]'>
							<input
								type='text'
								aria-label='Edit message'
								maxLength={2000}
								autoFocus
								value={draft}
								onChange={(e) => setDraft(e.target.value)}
								onKeyDown={(e) => {
									if (e.key === "Escape") setIsEditing(false);
								}}
								className='input input-xs bg-gray-800 text-white border-gray-500 w-full'
							/>
							<div className='flex justify-end gap-1'>
								<button
									type='button'
									onClick={() => setIsEditing(false)}
									className='btn btn-xs btn-ghost text-gray-200'
								>
									Cancel
								</button>
								<button type='submit' disabled={isBusy} className='btn btn-xs btn-neutral'>
									Save
								</button>
							</div>
						</form>
					) : (
						message.message
					)}
				</div>

				{!message.isDeleted && !isEditing && (
					<div className='relative flex items-center gap-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity'>
						<button
							type='button'
							aria-label='Add reaction'
							onClick={() => {
								setShowPicker((prev) => !prev);
								setConfirmDelete(false);
							}}
							className='p-1 rounded-full text-gray-300 hover:text-white hover:bg-gray-700/70'
						>
							<BsEmojiSmile className='w-3.5 h-3.5' />
						</button>

						{fromMe && !confirmDelete && (
							<>
								<button
									type='button'
									aria-label='Edit message'
									onClick={handleStartEdit}
									className='p-1 rounded-full text-gray-300 hover:text-white hover:bg-gray-700/70'
								>
									<BsPencil className='w-3.5 h-3.5' />
								</button>
								<button
									type='button'
									aria-label='Delete message'
									onClick={() => {
										setConfirmDelete(true);
										setShowPicker(false);
									}}
									className='p-1 rounded-full text-gray-300 hover:text-red-400 hover:bg-gray-700/70'
								>
									<BsTrash className='w-3.5 h-3.5' />
								</button>
							</>
						)}

						{fromMe && confirmDelete && (
							<div className='flex items-center gap-1 bg-gray-800 border border-gray-600 rounded px-1.5 py-0.5 text-xs'>
								<button
									type='button'
									disabled={isBusy}
									onClick={handleConfirmDelete}
									className='text-red-400 hover:underline font-medium'
								>
									Delete
								</button>
								<button
									type='button'
									onClick={() => setConfirmDelete(false)}
									className='text-gray-300 hover:underline'
								>
									Cancel
								</button>
							</div>
						)}

						{showPicker && (
							<div
								className={`absolute bottom-7 z-20 flex items-center gap-1 bg-gray-800 border border-gray-600 rounded-full px-2 py-1 shadow-lg ${
									fromMe ? "right-0" : "left-0"
								}`}
							>
								{ALLOWED_REACTIONS.map((emoji) => (
									<button
										key={emoji}
										type='button'
										aria-label={`React with ${emoji}`}
										onClick={() => handleReact(emoji)}
										className='hover:scale-125 transition-transform text-sm px-0.5'
									>
										{emoji}
									</button>
								))}
							</div>
						)}
					</div>
				)}
			</div>

			<div className='chat-footer flex flex-col gap-1'>
				{!message.isDeleted && groupedReactions.length > 0 && (
					<div className={`flex flex-wrap gap-1 mt-0.5 ${fromMe ? "justify-end" : "justify-start"}`}>
						{groupedReactions.map((item) => (
							<button
								key={item.emoji}
								type='button'
								aria-label={`${item.emoji} ${item.count}`}
								onClick={() => handleReact(item.emoji)}
								className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-xs border transition-colors ${
									item.reactedByMe
										? "bg-blue-500/30 border-blue-400 text-white"
										: "bg-gray-800/70 border-gray-600 text-gray-200 hover:bg-gray-700"
								}`}
							>
								<span>{item.emoji}</span>
								<span>{item.count}</span>
							</button>
						))}
					</div>
				)}
				<div className={`opacity-50 text-xs flex gap-1.5 items-center ${fromMe ? "justify-end" : "justify-start"}`}>
					<span>{formattedTime}</span>
					{!message.isDeleted && message.editedAt && <span className='italic'>edited</span>}
				</div>
			</div>
		</div>
	);
};
export default Message;
