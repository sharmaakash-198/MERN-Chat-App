import { useCallback, useState } from "react";
import toast from "react-hot-toast";
import { useAuthContext } from "../context/AuthContext";
import { parseResponse } from "../utils/parseResponse";
import useConversation from "../zustand/useConversation";

const useMessageActions = () => {
	const [actingId, setActingId] = useState(null);
	const { authUser } = useAuthContext();
	const { updateMessage, upsertConversationPreview } = useConversation();

	const editMessage = useCallback(
		async (messageId, newText) => {
			const trimmed = newText.trim();
			if (!trimmed) {
				toast.error("Message cannot be empty");
				return false;
			}
			setActingId(messageId);
			try {
				const res = await fetch(`/api/messages/${messageId}`, {
					method: "PATCH",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ message: trimmed }),
					credentials: "include",
				});
				const updated = await parseResponse(res);
				updateMessage(updated);
				upsertConversationPreview(updated, authUser?._id, { onlyIfLatest: true });
				return true;
			} catch (error) {
				toast.error(error.message);
				return false;
			} finally {
				setActingId(null);
			}
		},
		[authUser?._id, updateMessage, upsertConversationPreview]
	);

	const deleteMessage = useCallback(
		async (messageId) => {
			setActingId(messageId);
			try {
				const res = await fetch(`/api/messages/${messageId}`, {
					method: "DELETE",
					credentials: "include",
				});
				const deleted = await parseResponse(res);
				updateMessage(deleted);
				upsertConversationPreview(deleted, authUser?._id, { onlyIfLatest: true });
				return true;
			} catch (error) {
				toast.error(error.message);
				return false;
			} finally {
				setActingId(null);
			}
		},
		[authUser?._id, updateMessage, upsertConversationPreview]
	);

	const toggleReaction = useCallback(
		async (messageId, emoji) => {
			try {
				const res = await fetch(`/api/messages/${messageId}/reactions`, {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify({ emoji }),
					credentials: "include",
				});
				const updated = await parseResponse(res);
				updateMessage(updated);
				return true;
			} catch (error) {
				toast.error(error.message);
				return false;
			}
		},
		[updateMessage]
	);

	return { actingId, editMessage, deleteMessage, toggleReaction };
};

export default useMessageActions;
