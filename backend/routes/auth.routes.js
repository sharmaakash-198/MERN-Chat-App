import express from "express";
import rateLimit from "express-rate-limit";
import { getMe, login, logout, signup } from "../controllers/auth.controller.js";
import protectRoute from "../middleware/protectRoute.js";

const router = express.Router();

const authLimiter = rateLimit({
	windowMs: 15 * 60 * 1000, // 15 minutes
	max: 20, // limit each IP to 20 auth attempts per window
	standardHeaders: true,
	legacyHeaders: false,
	message: { error: "Too many attempts. Please try again later." },
});

router.get("/me", protectRoute, getMe);
router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);
router.post("/logout", logout);

export default router;
