import { useState } from "react";
import { useAuthContext } from "../context/AuthContext";
import useConversation from "../zustand/useConversation";
import toast from "react-hot-toast";
import { parseResponse } from "../utils/parseResponse";

const useSendMessage = () => {
	const [loading, setLoading] = useState(false);
	const { authUser } = useAuthContext();
	const { setMessages, selectedConversation, upsertConversationPreview } = useConversation();

	const sendMessage = async (message) => {
		if (!selectedConversation?._id) return;
		setLoading(true);
		try {
			const res = await fetch(`/api/messages/send/${selectedConversation._id}`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ message }),
				credentials: "include",
			});
			const data = await parseResponse(res);

			setMessages((prev) => (prev.some((msg) => msg._id === data._id) ? prev : [...prev, data]));
			upsertConversationPreview(data, authUser?._id);
		} catch (error) {
			toast.error(error.message);
		} finally {
			setLoading(false);
		}
	};

	return { sendMessage, loading };
};
export default useSendMessage;
