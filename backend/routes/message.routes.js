import express from "express";
import {
	deleteMessage,
	editMessage,
	getMessages,
	sendMessage,
	toggleReaction,
} from "../controllers/message.controller.js";
import protectRoute from "../middleware/protectRoute.js";

const router = express.Router();

router.get("/:id", protectRoute, getMessages);
router.post("/send/:id", protectRoute, sendMessage);
router.patch("/:messageId", protectRoute, editMessage);
router.delete("/:messageId", protectRoute, deleteMessage);
router.post("/:messageId/reactions", protectRoute, toggleReaction);

export default router;
