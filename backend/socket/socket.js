import { Server } from "socket.io";
import http from "http";
import express from "express";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";
import { createCallManager } from "./callHandlers.js";

const app = express();

const server = http.createServer(app);
const io = new Server(server, {
	cors: {
		origin: process.env.CLIENT_URL || ["http://localhost:5173", "http://localhost:3001"],
		methods: ["GET", "POST"],
		credentials: true,
	},
});

export const parseCookieHeader = (cookieHeader = "") => {
	const cookies = {};
	if (typeof cookieHeader !== "string" || !cookieHeader) return cookies;

	for (const part of cookieHeader.split(";")) {
		const eqIdx = part.indexOf("=");
		if (eqIdx === -1) continue;
		const key = part.slice(0, eqIdx).trim();
		const rawVal = part.slice(eqIdx + 1).trim();
		if (!key) continue;
		try {
			cookies[key] = decodeURIComponent(rawVal);
		} catch {
			cookies[key] = rawVal;
		}
	}

	return cookies;
};

io.use(async (socket, next) => {
	try {
		const cookies = parseCookieHeader(socket.handshake.headers?.cookie);
		const token = cookies.jwt;

		if (!token) {
			return next(new Error("Unauthorized - No token provided"));
		}

		const decoded = jwt.verify(token, process.env.JWT_SECRET);
		if (!decoded?.userId) {
			return next(new Error("Unauthorized - Invalid token"));
		}

		const user = await User.findById(decoded.userId).select("_id");
		if (!user) {
			return next(new Error("Unauthorized - User not found"));
		}

		socket.data.userId = user._id.toString();
		next();
	} catch (error) {
		if (error.name === "JsonWebTokenError" || error.name === "TokenExpiredError") {
			return next(new Error("Unauthorized - Invalid or expired token"));
		}
		console.error("Error in socket auth middleware:", error.message);
		next(new Error("Internal server error"));
	}
});

export const getReceiverSocketIds = (receiverId) => {
	const sockets = userSocketMap.get(String(receiverId));
	return sockets ? Array.from(sockets) : [];
};

const userSocketMap = new Map(); // Map<userId, Set<socketId>>
const callManager = createCallManager({ io, getReceiverSocketIds });

io.on("connection", (socket) => {
	console.log("a user connected", socket.id);

	const userId = socket.data.userId;

	if (!userSocketMap.has(userId)) {
		userSocketMap.set(userId, new Set());
	}
	const userSockets = userSocketMap.get(userId);
	userSockets.add(socket.id);

	// Broadcast only when this user transitions from offline to online
	if (userSockets.size === 1) {
		io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));
	} else {
		socket.emit("getOnlineUsers", Array.from(userSocketMap.keys()));
	}

	callManager.registerHandlers(socket, userId);

	socket.on("typing", ({ receiverId } = {}) => {
		if (typeof receiverId !== "string" || !receiverId.trim() || receiverId === userId) return;
		const receiverSocketIds = getReceiverSocketIds(receiverId);
		if (receiverSocketIds.length > 0) {
			io.to(receiverSocketIds).emit("userTyping", { senderId: userId });
		}
	});

	socket.on("stopTyping", ({ receiverId } = {}) => {
		if (typeof receiverId !== "string" || !receiverId.trim() || receiverId === userId) return;
		const receiverSocketIds = getReceiverSocketIds(receiverId);
		if (receiverSocketIds.length > 0) {
			io.to(receiverSocketIds).emit("userStoppedTyping", { senderId: userId });
		}
	});

	// socket.on() is used to listen to the events. can be used both on client and server side
	socket.on("disconnect", () => {
		console.log("user disconnected", socket.id);
		const existingSockets = userSocketMap.get(userId);
		if (existingSockets) {
			existingSockets.delete(socket.id);
			if (existingSockets.size === 0) {
				userSocketMap.delete(userId);
				io.emit("getOnlineUsers", Array.from(userSocketMap.keys()));
				io.emit("userStoppedTyping", { senderId: userId });
			}
		}
		callManager.handleDisconnect(userId, socket.id);
	});
});

export { app, io, server };
