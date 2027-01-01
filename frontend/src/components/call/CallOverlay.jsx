import { useEffect, useRef } from "react";
import { IoCall, IoMic, IoMicOff, IoVideocam, IoVideocamOff } from "react-icons/io5";
import { MdCallEnd } from "react-icons/md";
import { useCallContext } from "../../context/CallContext";

const formatDuration = (totalSeconds) => {
	const hrs = Math.floor(totalSeconds / 3600);
	const mins = Math.floor((totalSeconds % 3600) / 60);
	const secs = totalSeconds % 60;
	const pad = (n) => String(n).padStart(2, "0");
	return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
};

const CallOverlay = () => {
	const {
		callState,
		callType,
		activePeer,
		localStream,
		remoteStream,
		isMuted,
		isCameraOff,
		callDuration,
		acceptCall,
		rejectCall,
		endCall,
		toggleMute,
		toggleCamera,
	} = useCallContext();

	const localVideoRef = useRef(null);
	const remoteVideoRef = useRef(null);
	const remoteAudioRef = useRef(null);

	useEffect(() => {
		if (localVideoRef.current) {
			localVideoRef.current.srcObject = localStream || null;
		}
	}, [localStream, callState]);

	useEffect(() => {
		if (remoteVideoRef.current) {
			remoteVideoRef.current.srcObject = remoteStream || null;
		}
		if (remoteAudioRef.current) {
			remoteAudioRef.current.srcObject = remoteStream || null;
		}
	}, [remoteStream, callState]);

	if (callState === "idle" || !activePeer) return null;

	const isVideo = callType === "video";
	const statusText =
		callState === "calling"
			? "Calling..."
			: callState === "incoming"
				? `Incoming ${isVideo ? "video" : "audio"} call`
				: callState === "connecting"
					? "Connecting..."
					: formatDuration(callDuration);

	return (
		<div
			role='dialog'
			aria-modal='true'
			aria-label={`${isVideo ? "Video" : "Audio"} call with ${activePeer.fullName}`}
			className='fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4'
		>
			{callState === "incoming" ? (
				<div className='bg-surface border border-line rounded-2xl p-8 w-full max-w-sm flex flex-col items-center gap-5 shadow-2xl'>
					<div className='relative'>
						<span className='absolute inset-0 rounded-full bg-online/30 animate-ping'></span>
						<img
							src={activePeer.profilePic}
							alt={`${activePeer.fullName} avatar`}
							className='relative w-24 h-24 rounded-full object-cover ring-2 ring-online'
						/>
					</div>
					<div className='text-center'>
						<h2 className='text-xl font-bold text-ink'>{activePeer.fullName}</h2>
						<p className='text-sm text-online font-medium mt-1'>{statusText}</p>
					</div>
					<div className='flex items-center gap-6 mt-2'>
						<button
							type='button'
							aria-label='Decline call'
							onClick={rejectCall}
							className='w-14 h-14 rounded-full bg-danger hover:opacity-90 text-white flex items-center justify-center transition-opacity'
						>
							<MdCallEnd className='w-7 h-7' />
						</button>
						<button
							type='button'
							aria-label='Accept call'
							onClick={acceptCall}
							className='w-14 h-14 rounded-full bg-accent hover:bg-accent-hover text-white flex items-center justify-center transition-colors'
						>
							{isVideo ? <IoVideocam className='w-6 h-6' /> : <IoCall className='w-6 h-6' />}
						</button>
					</div>
				</div>
			) : isVideo && (callState === "connecting" || callState === "connected") ? (
				<div className='relative bg-[#0b0f14] border border-line rounded-2xl overflow-hidden w-full max-w-3xl aspect-video shadow-2xl flex flex-col'>
					<video
						ref={remoteVideoRef}
						autoPlay
						playsInline
						className='w-full h-full object-cover bg-[#0b0f14]'
					/>

					{/* Header badge */}
					<div className='absolute top-4 left-4 bg-black/60 backdrop-blur-sm px-3.5 py-1.5 rounded-full flex items-center gap-2.5'>
						<span className='text-white font-semibold text-sm'>{activePeer.fullName}</span>
						<span className='text-xs text-gray-300 tabular-nums'>{statusText}</span>
					</div>

					{/* Local PiP preview */}
					<video
						ref={localVideoRef}
						autoPlay
						muted
						playsInline
						className={`absolute top-4 right-4 w-28 sm:w-40 aspect-video object-cover rounded-xl border border-white/20 bg-[#161d25] shadow-lg -scale-x-100 ${
							isCameraOff ? "opacity-30" : ""
						}`}
					/>

					{/* Control bar */}
					<div className='absolute bottom-5 inset-x-0 flex items-center justify-center gap-3'>
						<button
							type='button'
							aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
							onClick={toggleMute}
							className={`w-12 h-12 rounded-full text-white flex items-center justify-center transition-colors ${
								isMuted ? "bg-white/25 hover:bg-white/35" : "bg-black/60 hover:bg-black/80"
							}`}
						>
							{isMuted ? <IoMicOff className='w-5 h-5' /> : <IoMic className='w-5 h-5' />}
						</button>
						<button
							type='button'
							aria-label={isCameraOff ? "Turn camera on" : "Turn camera off"}
							onClick={toggleCamera}
							className={`w-12 h-12 rounded-full text-white flex items-center justify-center transition-colors ${
								isCameraOff ? "bg-white/25 hover:bg-white/35" : "bg-black/60 hover:bg-black/80"
							}`}
						>
							{isCameraOff ? <IoVideocamOff className='w-5 h-5' /> : <IoVideocam className='w-5 h-5' />}
						</button>
						<button
							type='button'
							aria-label='End call'
							onClick={endCall}
							className='w-14 h-12 rounded-full bg-danger hover:opacity-90 text-white flex items-center justify-center transition-opacity'
						>
							<MdCallEnd className='w-6 h-6' />
						</button>
					</div>
				</div>
			) : (
				<div className='bg-surface border border-line rounded-2xl p-8 w-full max-w-sm flex flex-col items-center gap-5 shadow-2xl'>
					{!isVideo && <audio ref={remoteAudioRef} autoPlay className='hidden' />}
					<div className='relative'>
						{(callState === "calling" || callState === "connected") && (
							<span className='absolute inset-0 rounded-full bg-accent-soft/25 animate-ping'></span>
						)}
						<img
							src={activePeer.profilePic}
							alt={`${activePeer.fullName} avatar`}
							className='relative w-24 h-24 rounded-full object-cover ring-2 ring-accent-soft'
						/>
					</div>
					<div className='text-center'>
						<h2 className='text-xl font-bold text-ink'>{activePeer.fullName}</h2>
						<p className='text-sm text-muted tabular-nums mt-1'>{statusText}</p>
					</div>
					<div className='flex items-center gap-3 mt-2'>
						<button
							type='button'
							aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
							onClick={toggleMute}
							className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
								isMuted
									? "bg-accent text-white"
									: "bg-elevated text-ink hover:border-line border border-line"
							}`}
						>
							{isMuted ? <IoMicOff className='w-5 h-5' /> : <IoMic className='w-5 h-5' />}
						</button>
						{isVideo && (
							<button
								type='button'
								aria-label={isCameraOff ? "Turn camera on" : "Turn camera off"}
								onClick={toggleCamera}
								className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors ${
									isCameraOff
										? "bg-accent text-white"
										: "bg-elevated text-ink hover:border-line border border-line"
								}`}
							>
								{isCameraOff ? (
									<IoVideocamOff className='w-5 h-5' />
								) : (
									<IoVideocam className='w-5 h-5' />
								)}
							</button>
						)}
						<button
							type='button'
							aria-label='End call'
							onClick={endCall}
							className='w-14 h-12 rounded-full bg-danger hover:opacity-90 text-white flex items-center justify-center transition-opacity'
						>
							<MdCallEnd className='w-6 h-6' />
						</button>
					</div>
				</div>
			)}
		</div>
	);
};

export default CallOverlay;
