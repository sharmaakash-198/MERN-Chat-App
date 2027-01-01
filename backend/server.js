import path from "path";
import express from "express";
import dotenv from "dotenv";
import cookieParser from "cookie-parser";
import helmet from "helmet";

import authRoutes from "./routes/auth.routes.js";
import messageRoutes from "./routes/message.routes.js";
import userRoutes from "./routes/user.routes.js";
import healthRoutes from "./routes/health.routes.js";

import connectToMongoDB from "./db/connectToMongoDB.js";
import { app, server } from "./socket/socket.js";

dotenv.config();

const __dirname = path.resolve();
const PORT = process.env.PORT || 4000;
const REQUIRED_ENV_VARS = ["MONGO_DB_URI", "JWT_SECRET"];

const validateEnv = () => {
	const missing = REQUIRED_ENV_VARS.filter((key) => !process.env[key]?.trim());
	if (missing.length > 0) {
		console.error(`Missing required environment variables: ${missing.join(", ")}`);
		process.exit(1);
	}
};

app.use(
	helmet({
		contentSecurityPolicy: {
			directives: {
				defaultSrc: ["'self'"],
				imgSrc: ["'self'", "data:", "https://api.dicebear.com"],
				connectSrc: ["'self'", "ws:", "wss:"],
			},
		},
	})
);
app.use(express.json({ limit: "100kb" })); // to parse incoming JSON payloads with a size limit
app.use(cookieParser());

app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/users", userRoutes);
app.use("/api/health", healthRoutes);

app.use(express.static(path.join(__dirname, "/frontend/dist")));

app.get("*", (req, res) => {
	res.sendFile(path.join(__dirname, "frontend", "dist", "index.html"));
});

const startServer = async () => {
	validateEnv();
	try {
		await connectToMongoDB();
		server.listen(PORT, () => {
			console.log(`Server Running on port ${PORT}`);
		});
	} catch (error) {
		console.error("Failed to start server:", error.message);
		process.exit(1);
	}
};

startServer();
