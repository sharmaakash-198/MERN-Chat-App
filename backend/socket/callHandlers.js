import crypto from "crypto";
import User from "../models/user.model.js";

const MAX_BUFFERED_CANDIDATES = 50;
const VALID_CALL_TYPES = new Set(["audio", "video"]);
const VALID_END_REASONS = new Set(["hangup", "timeout", "cancelled", "failed"]);

const defaultGetUserProfile = async (userId) => {
	return User.findById(userId).select("_id fullName username profilePic").lean();
};

export const createCallManager = ({
	io,
	getReceiverSocketIds,
	getUserProfile = defaultGetUserProfile,
	generateId = () => crypto.randomUUID(),
}) => {
	const callsById = new Map();
	const activeCallByUser = new Map();

	const clearCall = (callId) => {
		const call = callsById.get(callId);
		if (!call) return null;
		callsById.delete(callId);
		if (activeCallByUser.get(call.callerId) === callId) {
			activeCallByUser.delete(call.callerId);
		}
		if (activeCallByUser.get(call.calleeId) === callId) {
			activeCallByUser.delete(call.calleeId);
		}
		return call;
	};

	const emitToSockets = (socketIds, eventName, payload) => {
		if (!Array.isArray(socketIds) || socketIds.length === 0) return;
		io.to(socketIds).emit(eventName, payload);
	};

	const registerHandlers = (socket, userId) => {
		socket.on("call:invite", async ({ receiverId, callType, offer } = {}) => {
			try {
				if (
					typeof receiverId !== "string" ||
					!receiverId.trim() ||
					receiverId === userId ||
					!VALID_CALL_TYPES.has(callType) ||
					!offer ||
					typeof offer !== "object" ||
					offer.type !== "offer" ||
					typeof offer.sdp !== "string"
				) {
					return;
				}

				if (activeCallByUser.has(userId)) {
					socket.emit("call:unavailable", { receiverId, reason: "busy" });
					return;
				}

				const initialReceiverSockets = getReceiverSocketIds(receiverId);
				if (initialReceiverSockets.length === 0) {
					socket.emit("call:unavailable", { receiverId, reason: "offline" });
					return;
				}

				if (activeCallByUser.has(receiverId)) {
					socket.emit("call:unavailable", { receiverId, reason: "busy" });
					return;
				}

				const callerProfile = await getUserProfile(userId);
				if (!callerProfile) {
					socket.emit("call:unavailable", { receiverId, reason: "offline" });
					return;
				}

				// Re-check availability after async profile lookup to prevent races
				const receiverSockets = getReceiverSocketIds(receiverId);
				if (receiverSockets.length === 0) {
					socket.emit("call:unavailable", { receiverId, reason: "offline" });
					return;
				}
				if (activeCallByUser.has(userId) || activeCallByUser.has(receiverId)) {
					socket.emit("call:unavailable", { receiverId, reason: "busy" });
					return;
				}

				const callId = generateId();
				callsById.set(callId, {
					callId,
					callerId: userId,
					callerSocketId: socket.id,
					calleeId: receiverId,
					calleeSocketId: null,
					callType,
					status: "ringing",
					pendingCallerCandidates: [],
				});
				activeCallByUser.set(userId, callId);
				activeCallByUser.set(receiverId, callId);

				socket.emit("call:ringing", { callId, receiverId, callType });
				emitToSockets(receiverSockets, "call:incoming", {
					callId,
					caller: {
						_id: String(callerProfile._id),
						fullName: callerProfile.fullName,
						username: callerProfile.username,
						profilePic: callerProfile.profilePic,
					},
					callType,
					offer,
				});
			} catch (error) {
				console.error("Error in call:invite:", error.message);
				socket.emit("call:unavailable", { receiverId, reason: "failed" });
			}
		});

		socket.on("call:accept", ({ callId, answer } = {}) => {
			if (
				typeof callId !== "string" ||
				!answer ||
				typeof answer !== "object" ||
				answer.type !== "answer" ||
				typeof answer.sdp !== "string"
			) {
				return;
			}

			const call = callsById.get(callId);
			if (!call || call.calleeId !== userId || call.status !== "ringing") {
				socket.emit("call:ended", { callId, reason: "unavailable" });
				return;
			}

			call.status = "active";
			call.calleeSocketId = socket.id;

			io.to(call.callerSocketId).emit("call:accepted", { callId, answer });

			// Flush any ICE candidates emitted by the caller while ringing
			if (call.pendingCallerCandidates.length > 0) {
				for (const candidate of call.pendingCallerCandidates) {
					io.to(socket.id).emit("call:ice-candidate", { callId, candidate });
				}
				call.pendingCallerCandidates = [];
			}

			const otherCalleeSockets = getReceiverSocketIds(userId).filter((id) => id !== socket.id);
			emitToSockets(otherCalleeSockets, "call:dismiss", { callId, reason: "answered" });
		});

		socket.on("call:reject", ({ callId } = {}) => {
			if (typeof callId !== "string") return;
			const call = callsById.get(callId);
			if (!call || call.calleeId !== userId || call.status !== "ringing") return;

			clearCall(callId);
			io.to(call.callerSocketId).emit("call:rejected", { callId });

			const otherCalleeSockets = getReceiverSocketIds(userId).filter((id) => id !== socket.id);
			emitToSockets(otherCalleeSockets, "call:dismiss", { callId, reason: "rejected" });
		});

		socket.on("call:ice-candidate", ({ callId, candidate } = {}) => {
			if (typeof callId !== "string" || !candidate || typeof candidate !== "object") return;
			const call = callsById.get(callId);
			if (!call) return;

			if (userId === call.callerId && socket.id === call.callerSocketId) {
				if (call.calleeSocketId) {
					io.to(call.calleeSocketId).emit("call:ice-candidate", { callId, candidate });
				} else if (call.pendingCallerCandidates.length < MAX_BUFFERED_CANDIDATES) {
					call.pendingCallerCandidates.push(candidate);
				}
				return;
			}

			if (userId === call.calleeId && socket.id === call.calleeSocketId) {
				io.to(call.callerSocketId).emit("call:ice-candidate", { callId, candidate });
			}
		});

		socket.on("call:end", ({ callId, reason } = {}) => {
			if (typeof callId !== "string") return;
			const call = callsById.get(callId);
			if (!call) return;
			if (userId !== call.callerId && userId !== call.calleeId) return;

			if (
				call.status === "active" &&
				socket.id !== call.callerSocketId &&
				socket.id !== call.calleeSocketId
			) {
				return;
			}

			const safeReason = VALID_END_REASONS.has(reason) ? reason : "hangup";
			clearCall(callId);

			if (userId === call.callerId) {
				if (call.status === "ringing") {
					emitToSockets(getReceiverSocketIds(call.calleeId), "call:dismiss", {
						callId,
						reason: safeReason,
					});
				} else if (call.calleeSocketId) {
					io.to(call.calleeSocketId).emit("call:ended", { callId, reason: safeReason });
				}
			} else {
				io.to(call.callerSocketId).emit("call:ended", { callId, reason: safeReason });
				if (call.status === "ringing") {
					const otherCalleeSockets = getReceiverSocketIds(call.calleeId).filter(
						(id) => id !== socket.id
					);
					emitToSockets(otherCalleeSockets, "call:dismiss", { callId, reason: safeReason });
				}
			}
		});
	};

	const handleDisconnect = (userId, socketId) => {
		const callId = activeCallByUser.get(userId);
		if (!callId) return;

		const call = callsById.get(callId);
		if (!call) {
			activeCallByUser.delete(userId);
			return;
		}

		if (userId === call.callerId && socketId === call.callerSocketId) {
			clearCall(callId);
			if (call.status === "ringing") {
				emitToSockets(getReceiverSocketIds(call.calleeId), "call:dismiss", {
					callId,
					reason: "disconnected",
				});
			} else if (call.calleeSocketId) {
				io.to(call.calleeSocketId).emit("call:ended", { callId, reason: "disconnected" });
			}
			return;
		}

		if (userId === call.calleeId) {
			if (call.status === "active" && socketId === call.calleeSocketId) {
				clearCall(callId);
				io.to(call.callerSocketId).emit("call:ended", { callId, reason: "disconnected" });
			} else if (call.status === "ringing" && getReceiverSocketIds(userId).length === 0) {
				clearCall(callId);
				io.to(call.callerSocketId).emit("call:ended", { callId, reason: "disconnected" });
			}
		}
	};

	return {
		registerHandlers,
		handleDisconnect,
		getState: () => ({ callsById, activeCallByUser }),
	};
};
