import { useState } from "react";
import { BsEmojiSmile, BsPencil, BsTrash } from "react-icons/bs";
import { useAuthContext } from "../../context/AuthContext";
import useMessageActions from "../../hooks/useMessageActions";
import { extractTime } from "../../utils/extractTime";
import { ALLOWED_REACTIONS, groupReactions } from "../../utils/messageUtils";
import useConversation from "../../zustand/useConversation";

const Message = ({ message, isGroupStart = true, isGroupEnd = true }) => {
	const { authUser } = useAuthContext();
	const { selectedConversation } = useConversation();
	const { actingId, editMessage, deleteMessage, toggleReaction } = useMessageActions();

	const [isEditing, setIsEditing] = useState(false);
	const [draft, setDraft] = useState(message.message || "");
	const [showPicker, setShowPicker] = useState(false);
	const [confirmDelete, setConfirmDelete] = useState(false);

	const fromMe = message.senderId === authUser._id || message.senderId?.toString() === authUser._id?.toString();
	const formattedTime = extractTime(message.createdAt);
	const profilePic = fromMe ? authUser.profilePic : selectedConversation?.profilePic;
	const senderName = fromMe ? authUser.fullName : selectedConversation?.fullName || "User";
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

	const bubbleShape = fromMe
		? `rounded-2xl ${!isGroupEnd ? "rounded-br-md" : "rounded-br-sm"} ${!isGroupStart ? "rounded-tr-md" : ""}`
		: `rounded-2xl ${!isGroupEnd ? "rounded-bl-md" : "rounded-bl-sm"} ${!isGroupStart ? "rounded-tl-md" : ""}`;

	const bubbleColor = message.isDeleted
		? "bg-elevated/70 border border-line text-muted italic"
		: fromMe
			? "bg-accent text-white"
			: "bg-elevated border border-line text-ink";

	return (
		<div
			className={`group flex flex-col ${fromMe ? "items-end" : "items-start"} ${
				isGroupStart ? "mt-3" : "mt-1"
			}`}
		>
			<div className={`flex items-end gap-2 max-w-full ${fromMe ? "flex-row-reverse" : "flex-row"}`}>
				{/* Show avatar only at end of consecutive message group */}
				{!fromMe && (
					<div className='w-7 shrink-0'>
						{isGroupEnd && (
							<img
								alt={`${senderName} avatar`}
								src={profilePic}
								className='w-7 h-7 rounded-full object-cover bg-elevated'
							/>
						)}
					</div>
				)}

				<div className={`flex items-center gap-1.5 max-w-full ${fromMe ? "flex-row-reverse" : "flex-row"}`}>
					<div
						className={`px-3.5 py-2 text-[14.5px] leading-[1.45] max-w-[75vw] sm:max-w-[440px] break-words ${bubbleShape} ${bubbleColor} ${shakeClass}`}
					>
						{message.isDeleted ? (
							<span>This message was deleted</span>
						) : isEditing ? (
							<form onSubmit={handleSaveEdit} className='flex flex-col gap-2 min-w-[200px]'>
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
									className='w-full px-2.5 py-1.5 rounded-lg bg-surface text-ink border border-line text-sm focus:outline-none focus:border-accent-soft'
								/>
								<div className='flex justify-end gap-1.5'>
									<button
										type='button'
										onClick={() => setIsEditing(false)}
										className='px-2.5 py-1 rounded-md text-xs font-medium bg-black/15 hover:bg-black/25 text-white transition-colors'
									>
										Cancel
									</button>
									<button
										type='submit'
										disabled={isBusy}
										className='px-2.5 py-1 rounded-md text-xs font-semibold bg-surface text-ink hover:opacity-90 transition-opacity disabled:opacity-60'
									>
										Save
									</button>
								</div>
							</form>
						) : (
							message.message
						)}
					</div>

					{!message.isDeleted && !isEditing && (
						<div className='relative flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity'>
							<button
								type='button'
								aria-label='Add reaction'
								onClick={() => {
									setShowPicker((prev) => !prev);
									setConfirmDelete(false);
								}}
								className='p-1.5 rounded-lg text-muted hover:text-ink hover:bg-elevated transition-colors'
							>
								<BsEmojiSmile className='w-3.5 h-3.5' />
							</button>

							{fromMe && !confirmDelete && (
								<>
									<button
										type='button'
										aria-label='Edit message'
										onClick={handleStartEdit}
										className='p-1.5 rounded-lg text-muted hover:text-ink hover:bg-elevated transition-colors'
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
										className='p-1.5 rounded-lg text-muted hover:text-danger hover:bg-elevated transition-colors'
									>
										<BsTrash className='w-3.5 h-3.5' />
									</button>
								</>
							)}

							{fromMe && confirmDelete && (
								<div className='flex items-center gap-1.5 bg-surface border border-line rounded-lg px-2 py-1 text-xs shadow-lg'>
									<button
										type='button'
										disabled={isBusy}
										onClick={handleConfirmDelete}
										className='text-danger hover:underline font-semibold'
									>
										Delete
									</button>
									<button
										type='button'
										onClick={() => setConfirmDelete(false)}
										className='text-muted hover:text-ink'
									>
										Cancel
									</button>
								</div>
							)}

							{showPicker && (
								<div
									className={`absolute bottom-8 z-20 flex items-center gap-1 bg-surface border border-line rounded-full px-2 py-1 shadow-lg ${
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
			</div>

			{/* Reactions + Timestamp */}
			{((!message.isDeleted && groupedReactions.length > 0) || isGroupEnd || message.editedAt) && (
				<div
					className={`flex flex-col gap-1 ${!fromMe ? "pl-9" : ""} ${
						fromMe ? "items-end" : "items-start"
					}`}
				>
					{!message.isDeleted && groupedReactions.length > 0 && (
						<div className={`flex flex-wrap gap-1 mt-1 ${fromMe ? "justify-end" : "justify-start"}`}>
							{groupedReactions.map((item) => (
								<button
									key={item.emoji}
									type='button'
									aria-label={`${item.emoji} ${item.count}`}
									onClick={() => handleReact(item.emoji)}
									className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-colors ${
										item.reactedByMe
											? "bg-accent/20 border-accent-soft text-ink font-medium"
											: "bg-surface border-line text-muted hover:text-ink hover:bg-elevated"
									}`}
								>
									<span>{item.emoji}</span>
									<span>{item.count}</span>
								</button>
							))}
						</div>
					)}

					{(isGroupEnd || message.editedAt) && (
						<div className='text-[11px] text-muted flex gap-1.5 items-center mt-0.5 px-0.5'>
							<span>{formattedTime}</span>
							{!message.isDeleted && message.editedAt && <span className='italic'>edited</span>}
						</div>
					)}
				</div>
			)}
		</div>
	);
};
export default Message;
