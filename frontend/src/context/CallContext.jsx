import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useSocketContext } from "./SocketContext";

const RING_TIMEOUT_MS = 30000;

const getIceServers = () => {
	const servers = [
		{ urls: "stun:stun.l.google.com:19302" },
		{ urls: "stun:stun1.l.google.com:19302" },
	];

	if (import.meta.env.VITE_TURN_URL) {
		servers.push({
			urls: import.meta.env.VITE_TURN_URL,
			...(import.meta.env.VITE_TURN_USERNAME ? { username: import.meta.env.VITE_TURN_USERNAME } : {}),
			...(import.meta.env.VITE_TURN_CREDENTIAL ? { credential: import.meta.env.VITE_TURN_CREDENTIAL } : {}),
		});
	}

	return servers;
};

const getMediaErrorMessage = (error) => {
	if (error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError") {
		return "Camera or microphone permission was denied";
	}
	if (error?.name === "NotFoundError" || error?.name === "DevicesNotFoundError") {
		return "No camera or microphone device found";
	}
	if (error?.name === "NotReadableError" || error?.name === "TrackStartError") {
		return "Camera or microphone is already in use by another app";
	}
	return "Could not access camera or microphone";
};

const CallContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useCallContext = () => {
	return useContext(CallContext);
};

export const CallProvider = ({ children }) => {
	const { socket } = useSocketContext();

	const [callState, setCallState] = useState("idle"); // idle | calling | incoming | connecting | connected
	const [callType, setCallType] = useState(null); // audio | video
	const [activePeer, setActivePeer] = useState(null);
	const [localStream, setLocalStream] = useState(null);
	const [remoteStream, setRemoteStream] = useState(null);
	const [isMuted, setIsMuted] = useState(false);
	const [isCameraOff, setIsCameraOff] = useState(false);
	const [callDuration, setCallDuration] = useState(0);

	const pcRef = useRef(null);
	const callIdRef = useRef(null);
	const callStateRef = useRef("idle");
	const localStreamRef = useRef(null);
	const incomingOfferRef = useRef(null);
	const pendingRemoteCandidatesRef = useRef([]);
	const pendingLocalCandidatesRef = useRef([]);
	const ringTimerRef = useRef(null);
	const durationTimerRef = useRef(null);

	useEffect(() => {
		callStateRef.current = callState;
	}, [callState]);

	const clearTimers = useCallback(() => {
		if (ringTimerRef.current) {
			clearTimeout(ringTimerRef.current);
			ringTimerRef.current = null;
		}
		if (durationTimerRef.current) {
			clearInterval(durationTimerRef.current);
			durationTimerRef.current = null;
		}
	}, []);

	const cleanupCall = useCallback(() => {
		clearTimers();

		if (pcRef.current) {
			pcRef.current.onicecandidate = null;
			pcRef.current.ontrack = null;
			pcRef.current.onconnectionstatechange = null;
			pcRef.current.close();
			pcRef.current = null;
		}

		if (localStreamRef.current) {
			localStreamRef.current.getTracks().forEach((track) => track.stop());
			localStreamRef.current = null;
		}

		callIdRef.current = null;
		incomingOfferRef.current = null;
		pendingRemoteCandidatesRef.current = [];
		pendingLocalCandidatesRef.current = [];

		setCallState("idle");
		setCallType(null);
		setActivePeer(null);
		setLocalStream(null);
		setRemoteStream(null);
		setIsMuted(false);
		setIsCameraOff(false);
		setCallDuration(0);
	}, [clearTimers]);

	const startDurationTimer = useCallback(() => {
		if (durationTimerRef.current) return;
		setCallDuration(0);
		durationTimerRef.current = setInterval(() => {
			setCallDuration((prev) => prev + 1);
		}, 1000);
	}, []);

	const flushRemoteCandidates = useCallback(async (pc) => {
		const queued = pendingRemoteCandidatesRef.current;
		pendingRemoteCandidatesRef.current = [];
		for (const candidate of queued) {
			try {
				await pc.addIceCandidate(new RTCIceCandidate(candidate));
			} catch (error) {
				console.error("Failed to add queued ICE candidate:", error.message);
			}
		}
	}, []);

	const createPeerConnection = useCallback(
		(stream) => {
			const pc = new RTCPeerConnection({ iceServers: getIceServers() });
			const incomingStream = new MediaStream();
			setRemoteStream(incomingStream);

			stream.getTracks().forEach((track) => {
				pc.addTrack(track, stream);
			});

			pc.ontrack = (event) => {
				const tracks = event.streams[0]?.getTracks() || (event.track ? [event.track] : []);
				tracks.forEach((track) => {
					if (!incomingStream.getTrackById(track.id)) {
						incomingStream.addTrack(track);
					}
				});
			};

			pc.onicecandidate = (event) => {
				if (!event.candidate) return;
				const candidateJson = event.candidate.toJSON();
				if (callIdRef.current && socket) {
					socket.emit("call:ice-candidate", {
						callId: callIdRef.current,
						candidate: candidateJson,
					});
				} else {
					pendingLocalCandidatesRef.current.push(candidateJson);
				}
			};

			pc.onconnectionstatechange = () => {
				if (pc.connectionState === "connected") {
					clearTimers();
					setCallState("connected");
					startDurationTimer();
				} else if (pc.connectionState === "failed") {
					toast.error("Call connection failed");
					if (callIdRef.current && socket) {
						socket.emit("call:end", { callId: callIdRef.current, reason: "failed" });
					}
					cleanupCall();
				} else if (pc.connectionState === "closed") {
					cleanupCall();
				}
			};

			pcRef.current = pc;
			return pc;
		},
		[socket, clearTimers, startDurationTimer, cleanupCall]
	);

	const acquireMedia = useCallback(async (type) => {
		if (!navigator.mediaDevices?.getUserMedia) {
			toast.error("Your browser does not support audio/video calls");
			return null;
		}
		try {
			const stream = await navigator.mediaDevices.getUserMedia({
				audio: true,
				video: type === "video",
			});
			localStreamRef.current = stream;
			setLocalStream(stream);
			return stream;
		} catch (error) {
			toast.error(getMediaErrorMessage(error));
			return null;
		}
	}, []);

	const startCall = useCallback(
		async (peer, type = "audio") => {
			if (!socket || !peer?._id) return;
			if (callStateRef.current !== "idle") {
				toast.error("You are already in a call");
				return;
			}

			const stream = await acquireMedia(type);
			if (!stream) return;

			setActivePeer(peer);
			setCallType(type);
			setCallState("calling");

			try {
				const pc = createPeerConnection(stream);
				const offer = await pc.createOffer();
				await pc.setLocalDescription(offer);

				socket.emit("call:invite", {
					receiverId: String(peer._id),
					callType: type,
					offer: pc.localDescription.toJSON(),
				});

				ringTimerRef.current = setTimeout(() => {
					toast("No answer", { icon: "📞" });
					if (callIdRef.current) {
						socket.emit("call:end", { callId: callIdRef.current, reason: "timeout" });
					}
					cleanupCall();
				}, RING_TIMEOUT_MS);
			} catch (error) {
				console.error("Failed to start call:", error.message);
				toast.error("Could not start the call");
				cleanupCall();
			}
		},
		[socket, acquireMedia, createPeerConnection, cleanupCall]
	);

	const acceptCall = useCallback(async () => {
		if (!socket || callStateRef.current !== "incoming" || !incomingOfferRef.current) return;

		const type = callType || "audio";
		const stream = await acquireMedia(type);
		if (!stream) {
			if (callIdRef.current) {
				socket.emit("call:reject", { callId: callIdRef.current });
			}
			cleanupCall();
			return;
		}

		setCallState("connecting");

		try {
			const pc = createPeerConnection(stream);
			await pc.setRemoteDescription(new RTCSessionDescription(incomingOfferRef.current));
			await flushRemoteCandidates(pc);

			const answer = await pc.createAnswer();
			await pc.setLocalDescription(answer);

			socket.emit("call:accept", {
				callId: callIdRef.current,
				answer: pc.localDescription.toJSON(),
			});

			// Flush any local ICE candidates generated while creating answer
			if (pendingLocalCandidatesRef.current.length > 0 && callIdRef.current) {
				for (const candidate of pendingLocalCandidatesRef.current) {
					socket.emit("call:ice-candidate", {
						callId: callIdRef.current,
						candidate,
					});
				}
				pendingLocalCandidatesRef.current = [];
			}
		} catch (error) {
			console.error("Failed to accept call:", error.message);
			toast.error("Could not connect the call");
			if (callIdRef.current) {
				socket.emit("call:end", { callId: callIdRef.current, reason: "failed" });
			}
			cleanupCall();
		}
	}, [socket, callType, acquireMedia, createPeerConnection, flushRemoteCandidates, cleanupCall]);

	const rejectCall = useCallback(() => {
		if (socket && callIdRef.current) {
			socket.emit("call:reject", { callId: callIdRef.current });
		}
		cleanupCall();
	}, [socket, cleanupCall]);

	const endCall = useCallback(() => {
		if (socket && callIdRef.current) {
			const reason = callStateRef.current === "calling" ? "cancelled" : "hangup";
			socket.emit("call:end", { callId: callIdRef.current, reason });
		}
		cleanupCall();
	}, [socket, cleanupCall]);

	const toggleMute = useCallback(() => {
		const stream = localStreamRef.current;
		if (!stream) return;
		const audioTracks = stream.getAudioTracks();
		const nextMuted = !isMuted;
		audioTracks.forEach((track) => {
			track.enabled = !nextMuted;
		});
		setIsMuted(nextMuted);
	}, [isMuted]);

	const toggleCamera = useCallback(() => {
		const stream = localStreamRef.current;
		if (!stream) return;
		const videoTracks = stream.getVideoTracks();
		if (videoTracks.length === 0) return;
		const nextCameraOff = !isCameraOff;
		videoTracks.forEach((track) => {
			track.enabled = !nextCameraOff;
		});
		setIsCameraOff(nextCameraOff);
	}, [isCameraOff]);

	useEffect(() => {
		if (!socket) return;

		const handleRinging = ({ callId }) => {
			if (callStateRef.current !== "calling") return;
			callIdRef.current = callId;

			if (pendingLocalCandidatesRef.current.length > 0) {
				for (const candidate of pendingLocalCandidatesRef.current) {
					socket.emit("call:ice-candidate", { callId, candidate });
				}
				pendingLocalCandidatesRef.current = [];
			}
		};

		const handleIncoming = ({ callId, caller, callType: incomingType, offer }) => {
			if (callStateRef.current !== "idle") {
				socket.emit("call:reject", { callId });
				return;
			}
			callIdRef.current = callId;
			incomingOfferRef.current = offer;
			pendingRemoteCandidatesRef.current = [];
			setActivePeer(caller);
			setCallType(incomingType);
			setCallState("incoming");
		};

		const handleUnavailable = ({ reason }) => {
			if (reason === "busy") {
				toast.error("User is currently on another call");
			} else if (reason === "offline") {
				toast.error("User is offline");
			} else {
				toast.error("Could not reach user");
			}
			cleanupCall();
		};

		const handleAccepted = async ({ callId, answer }) => {
			if (callId !== callIdRef.current || !pcRef.current) return;
			if (ringTimerRef.current) {
				clearTimeout(ringTimerRef.current);
				ringTimerRef.current = null;
			}
			setCallState("connecting");
			try {
				await pcRef.current.setRemoteDescription(new RTCSessionDescription(answer));
				await flushRemoteCandidates(pcRef.current);
			} catch (error) {
				console.error("Failed to set remote answer:", error.message);
				toast.error("Could not connect the call");
				socket.emit("call:end", { callId, reason: "failed" });
				cleanupCall();
			}
		};

		const handleRejected = ({ callId }) => {
			if (callId !== callIdRef.current) return;
			toast("Call declined", { icon: "📵" });
			cleanupCall();
		};

		const handleDismiss = ({ callId }) => {
			if (callId !== callIdRef.current) return;
			cleanupCall();
		};

		const handleIceCandidate = async ({ callId, candidate }) => {
			if (callId !== callIdRef.current || !candidate) return;
			const pc = pcRef.current;
			if (pc && pc.remoteDescription) {
				try {
					await pc.addIceCandidate(new RTCIceCandidate(candidate));
				} catch (error) {
					console.error("Failed to add ICE candidate:", error.message);
				}
			} else {
				pendingRemoteCandidatesRef.current.push(candidate);
			}
		};

		const handleEnded = ({ callId, reason }) => {
			if (callId !== callIdRef.current) return;
			if (reason === "disconnected") {
				toast("Call ended (user disconnected)", { icon: "📞" });
			} else if (reason === "timeout") {
				toast("Missed call", { icon: "📞" });
			} else if (reason === "unavailable") {
				toast.error("Call is no longer available");
			} else {
				toast("Call ended", { icon: "📞" });
			}
			cleanupCall();
		};

		socket.on("call:ringing", handleRinging);
		socket.on("call:incoming", handleIncoming);
		socket.on("call:unavailable", handleUnavailable);
		socket.on("call:accepted", handleAccepted);
		socket.on("call:rejected", handleRejected);
		socket.on("call:dismiss", handleDismiss);
		socket.on("call:ice-candidate", handleIceCandidate);
		socket.on("call:ended", handleEnded);

		return () => {
			socket.off("call:ringing", handleRinging);
			socket.off("call:incoming", handleIncoming);
			socket.off("call:unavailable", handleUnavailable);
			socket.off("call:accepted", handleAccepted);
			socket.off("call:rejected", handleRejected);
			socket.off("call:dismiss", handleDismiss);
			socket.off("call:ice-candidate", handleIceCandidate);
			socket.off("call:ended", handleEnded);
		};
	}, [socket, cleanupCall, flushRemoteCandidates]);

	useEffect(() => {
		return () => cleanupCall();
	}, [cleanupCall]);

	return (
		<CallContext.Provider
			value={{
				callState,
				callType,
				activePeer,
				localStream,
				remoteStream,
				isMuted,
				isCameraOff,
				callDuration,
				startCall,
				acceptCall,
				rejectCall,
				endCall,
				toggleMute,
				toggleCamera,
			}}
		>
			{children}
		</CallContext.Provider>
	);
};
