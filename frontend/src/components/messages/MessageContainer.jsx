import { useEffect } from "react";
import { IoArrowBack, IoCall, IoVideocam } from "react-icons/io5";
import useConversation from "../../zustand/useConversation";
import MessageInput from "./MessageInput";
import Messages from "./Messages";
import { TiMessages } from "react-icons/ti";
import { useAuthContext } from "../../context/AuthContext";
import { useCallContext } from "../../context/CallContext";
import { useSocketContext } from "../../context/SocketContext";

const MessageContainer = () => {
	const { selectedConversation, setSelectedConversation, typingUsers } = useConversation();
	const { onlineUsers } = useSocketContext();
	const { callState, startCall } = useCallContext();

	useEffect(() => {
		// cleanup function (unmounts)
		return () => setSelectedConversation(null);
	}, [setSelectedConversation]);

	const isOnline = selectedConversation ? onlineUsers.includes(selectedConversation._id) : false;
	const isTyping = selectedConversation ? Boolean(typingUsers[String(selectedConversation._id)]) : false;
	const canCall = isOnline && callState === "idle";

	return (
		<div className={`${!selectedConversation ? "hidden md:flex" : "flex"} flex-1 min-w-0 flex-col`}>
			{!selectedConversation ? (
				<NoChatSelected />
			) : (
				<>
					{/* Header */}
					<div className='bg-slate-600/80 px-4 py-2 mb-2 flex items-center gap-3'>
						<button
							type='button'
							aria-label='Back to conversations'
							onClick={() => setSelectedConversation(null)}
							className='md:hidden text-white hover:text-sky-300 p-1 rounded'
						>
							<IoArrowBack className='w-5 h-5' />
						</button>
						<div className={`avatar ${isOnline ? "online" : ""}`}>
							<div className='w-9 rounded-full'>
								<img
									src={selectedConversation.profilePic}
									alt={`${selectedConversation.fullName} avatar`}
								/>
							</div>
						</div>
						<div className='flex flex-col min-w-0'>
							<span className='text-white font-bold truncate'>{selectedConversation.fullName}</span>
							<span
								className={`text-xs ${
									isTyping
										? "text-emerald-300 italic"
										: isOnline
											? "text-emerald-300"
											: "text-gray-300"
								}`}
							>
								{isTyping ? "typing..." : isOnline ? "Online" : "Offline"}
							</span>
						</div>
						<div className='ml-auto flex items-center gap-1'>
							<button
								type='button'
								aria-label='Start audio call'
								title={isOnline ? "Audio call" : "User is offline"}
								disabled={!canCall}
								onClick={() => startCall(selectedConversation, "audio")}
								className='p-2 rounded-full text-white hover:bg-slate-500/60 disabled:opacity-40 disabled:cursor-not-allowed'
							>
								<IoCall className='w-5 h-5' />
							</button>
							<button
								type='button'
								aria-label='Start video call'
								title={isOnline ? "Video call" : "User is offline"}
								disabled={!canCall}
								onClick={() => startCall(selectedConversation, "video")}
								className='p-2 rounded-full text-white hover:bg-slate-500/60 disabled:opacity-40 disabled:cursor-not-allowed'
							>
								<IoVideocam className='w-5 h-5' />
							</button>
						</div>
					</div>
					<Messages />
					<MessageInput />
				</>
			)}
		</div>
	);
};
export default MessageContainer;

const NoChatSelected = () => {
	const { authUser } = useAuthContext();
	return (
		<div className='flex items-center justify-center w-full h-full'>
			<div className='px-4 text-center sm:text-lg md:text-xl text-gray-200 font-semibold flex flex-col items-center gap-2'>
				<p>Welcome 👋 {authUser.fullName} ❄</p>
				<p>Select a chat to start messaging</p>
				<TiMessages className='text-3xl md:text-6xl text-center' />
			</div>
		</div>
	);
};

