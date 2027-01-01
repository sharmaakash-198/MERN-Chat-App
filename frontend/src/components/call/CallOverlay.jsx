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
			className='fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4'
		>
			{callState === "incoming" ? (
				<div className='bg-gray-900 border border-gray-700 rounded-2xl p-8 w-full max-w-sm flex flex-col items-center gap-5 shadow-2xl'>
					<div className='relative'>
						<span className='absolute inset-0 rounded-full bg-emerald-500/30 animate-ping'></span>
						<img
							src={activePeer.profilePic}
							alt={`${activePeer.fullName} avatar`}
							className='relative w-24 h-24 rounded-full object-cover border-2 border-emerald-400'
						/>
					</div>
					<div className='text-center'>
						<h2 className='text-xl font-bold text-white'>{activePeer.fullName}</h2>
						<p className='text-sm text-emerald-300 mt-1'>{statusText}</p>
					</div>
					<div className='flex items-center gap-6 mt-2'>
						<button
							type='button'
							aria-label='Decline call'
							onClick={rejectCall}
							className='btn btn-circle btn-lg bg-red-600 hover:bg-red-700 border-none text-white'
						>
							<MdCallEnd className='w-7 h-7' />
						</button>
						<button
							type='button'
							aria-label='Accept call'
							onClick={acceptCall}
							className='btn btn-circle btn-lg bg-emerald-600 hover:bg-emerald-700 border-none text-white'
						>
							{isVideo ? <IoVideocam className='w-7 h-7' /> : <IoCall className='w-7 h-7' />}
						</button>
					</div>
				</div>
			) : isVideo && (callState === "connecting" || callState === "connected") ? (
				<div className='relative bg-gray-950 border border-gray-700 rounded-2xl overflow-hidden w-full max-w-3xl aspect-video shadow-2xl flex flex-col'>
					<video
						ref={remoteVideoRef}
						autoPlay
						playsInline
						className='w-full h-full object-cover bg-gray-900'
					/>

					{/* Header badge */}
					<div className='absolute top-4 left-4 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-full flex items-center gap-2'>
						<span className='text-white font-semibold text-sm'>{activePeer.fullName}</span>
						<span className='text-xs text-gray-300'>{statusText}</span>
					</div>

					{/* Local PiP preview */}
					<video
						ref={localVideoRef}
						autoPlay
						muted
						playsInline
						className={`absolute top-4 right-4 w-28 sm:w-40 aspect-video object-cover rounded-xl border border-gray-600 bg-gray-800 shadow-lg -scale-x-100 ${
							isCameraOff ? "opacity-30" : ""
						}`}
					/>

					{/* Control bar */}
					<div className='absolute bottom-5 inset-x-0 flex items-center justify-center gap-4'>
						<button
							type='button'
							aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
							onClick={toggleMute}
							className={`btn btn-circle border-none text-white ${
								isMuted ? "bg-gray-600 hover:bg-gray-500" : "bg-gray-800/90 hover:bg-gray-700"
							}`}
						>
							{isMuted ? <IoMicOff className='w-5 h-5' /> : <IoMic className='w-5 h-5' />}
						</button>
						<button
							type='button'
							aria-label={isCameraOff ? "Turn camera on" : "Turn camera off"}
							onClick={toggleCamera}
							className={`btn btn-circle border-none text-white ${
								isCameraOff ? "bg-gray-600 hover:bg-gray-500" : "bg-gray-800/90 hover:bg-gray-700"
							}`}
						>
							{isCameraOff ? <IoVideocamOff className='w-5 h-5' /> : <IoVideocam className='w-5 h-5' />}
						</button>
						<button
							type='button'
							aria-label='End call'
							onClick={endCall}
							className='btn btn-circle btn-lg bg-red-600 hover:bg-red-700 border-none text-white'
						>
							<MdCallEnd className='w-7 h-7' />
						</button>
					</div>
				</div>
			) : (
				<div className='bg-gray-900 border border-gray-700 rounded-2xl p-8 w-full max-w-sm flex flex-col items-center gap-5 shadow-2xl'>
					{!isVideo && <audio ref={remoteAudioRef} autoPlay className='hidden' />}
					<div className='relative'>
						{(callState === "calling" || callState === "connected") && (
							<span className='absolute inset-0 rounded-full bg-sky-500/25 animate-ping'></span>
						)}
						<img
							src={activePeer.profilePic}
							alt={`${activePeer.fullName} avatar`}
							className='relative w-24 h-24 rounded-full object-cover border-2 border-sky-400'
						/>
					</div>
					<div className='text-center'>
						<h2 className='text-xl font-bold text-white'>{activePeer.fullName}</h2>
						<p className='text-sm text-gray-300 mt-1'>{statusText}</p>
					</div>
					<div className='flex items-center gap-4 mt-2'>
						<button
							type='button'
							aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
							onClick={toggleMute}
							className={`btn btn-circle border-none text-white ${
								isMuted ? "bg-gray-600 hover:bg-gray-500" : "bg-gray-700 hover:bg-gray-600"
							}`}
						>
							{isMuted ? <IoMicOff className='w-5 h-5' /> : <IoMic className='w-5 h-5' />}
						</button>
						{isVideo && (
							<button
								type='button'
								aria-label={isCameraOff ? "Turn camera on" : "Turn camera off"}
								onClick={toggleCamera}
								className={`btn btn-circle border-none text-white ${
									isCameraOff ? "bg-gray-600 hover:bg-gray-500" : "bg-gray-700 hover:bg-gray-600"
								}`}
							>
								{isCameraOff ? <IoVideocamOff className='w-5 h-5' /> : <IoVideocam className='w-5 h-5' />}
							</button>
						)}
						<button
							type='button'
							aria-label='End call'
							onClick={endCall}
							className='btn btn-circle btn-lg bg-red-600 hover:bg-red-700 border-none text-white'
						>
							<MdCallEnd className='w-7 h-7' />
						</button>
					</div>
				</div>
			)}
		</div>
	);
};

export default CallOverlay;
