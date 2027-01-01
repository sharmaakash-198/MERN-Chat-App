import { useEffect } from "react";
import { IoArrowBack, IoCall, IoVideocam } from "react-icons/io5";
import { useAuthContext } from "../../context/AuthContext";
import { useCallContext } from "../../context/CallContext";
import { useSocketContext } from "../../context/SocketContext";
import useConversation from "../../zustand/useConversation";
import BrandMark from "../BrandMark";
import MessageInput from "./MessageInput";
import Messages from "./Messages";

const MessageContainer = () => {
	const { selectedConversation, setSelectedConversation, typingUsers } = useConversation();
	const { onlineUsers } = useSocketContext();
	const { callState, startCall } = useCallContext();

	useEffect(() => {
		return () => setSelectedConversation(null);
	}, [setSelectedConversation]);

	const isOnline = selectedConversation ? onlineUsers.includes(selectedConversation._id) : false;
	const isTyping = selectedConversation ? Boolean(typingUsers[String(selectedConversation._id)]) : false;
	const canCall = isOnline && callState === "idle";

	return (
		<main
			className={`${
				!selectedConversation ? "hidden md:flex" : "flex"
			} flex-1 min-w-0 h-full flex-col chat-canvas-pattern`}
		>
			{!selectedConversation ? (
				<NoChatSelected />
			) : (
				<>
					{/* Chat header */}
					<header className='h-16 px-4 bg-surface border-b border-line flex items-center gap-3 shrink-0'>
						<button
							type='button'
							aria-label='Back to conversations'
							onClick={() => setSelectedConversation(null)}
							className='md:hidden p-1.5 -ml-1.5 rounded-lg text-muted hover:text-ink hover:bg-elevated transition-colors'
						>
							<IoArrowBack className='w-5 h-5' />
						</button>

						<div className='relative shrink-0'>
							<img
								src={selectedConversation.profilePic}
								alt={`${selectedConversation.fullName} avatar`}
								className='w-10 h-10 rounded-full object-cover bg-elevated'
							/>
							{isOnline && (
								<span
									aria-hidden='true'
									className='absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-online ring-2 ring-surface'
								/>
							)}
						</div>

						<div className='flex flex-col min-w-0'>
							<span className='text-sm font-semibold text-ink truncate leading-tight'>
								{selectedConversation.fullName}
							</span>
							<span
								className={`text-xs leading-tight mt-0.5 ${
									isTyping
										? "text-accent-soft font-medium"
										: isOnline
											? "text-online"
											: "text-muted"
								}`}
							>
								{isTyping ? "Typing..." : isOnline ? "Online" : "Offline"}
							</span>
						</div>

						<div className='ml-auto flex items-center gap-1'>
							<button
								type='button'
								aria-label='Start audio call'
								title={isOnline ? "Start audio call" : "User is offline"}
								disabled={!canCall}
								onClick={() => startCall(selectedConversation, "audio")}
								className='p-2.5 rounded-lg text-muted hover:text-ink hover:bg-elevated transition-colors disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-soft'
							>
								<IoCall className='w-[18px] h-[18px]' />
							</button>
							<button
								type='button'
								aria-label='Start video call'
								title={isOnline ? "Start video call" : "User is offline"}
								disabled={!canCall}
								onClick={() => startCall(selectedConversation, "video")}
								className='p-2.5 rounded-lg text-muted hover:text-ink hover:bg-elevated transition-colors disabled:opacity-35 disabled:cursor-not-allowed focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-soft'
							>
								<IoVideocam className='w-[19px] h-[19px]' />
							</button>
						</div>
					</header>

					<Messages />
					<MessageInput />
				</>
			)}
		</main>
	);
};
export default MessageContainer;

const NoChatSelected = () => {
	const { authUser } = useAuthContext();
	return (
		<div className='flex items-center justify-center w-full h-full p-6'>
			<div className='max-w-sm text-center flex flex-col items-center'>
				<BrandMark className='w-14 h-14 mb-5 shadow-lg shadow-black/15 rounded-[16px]' />
				<h2 className='text-xl font-bold tracking-tight text-ink'>
					Welcome, {authUser.fullName.split(" ")[0]}
				</h2>
				<p className='text-sm text-muted mt-2 leading-relaxed'>
					Select a conversation from the sidebar to send messages or start an audio or video call.
				</p>
			</div>
		</div>
	);
};
