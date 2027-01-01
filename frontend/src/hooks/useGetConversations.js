import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useAuthContext } from "../context/AuthContext";
import { parseResponse } from "../utils/parseResponse";
import useConversation from "../zustand/useConversation";

const useGetConversations = () => {
	const [loading, setLoading] = useState(false);
	const { conversations, setConversations } = useConversation();
	const { authUser } = useAuthContext();

	useEffect(() => {
		if (!authUser) {
			setConversations([]);
			return;
		}

		const controller = new AbortController();
		let isActive = true;

		const getConversations = async () => {
			setLoading(true);
			try {
				const res = await fetch("/api/users", {
					credentials: "include",
					signal: controller.signal,
				});
				const data = await parseResponse(res);
				if (isActive) {
					setConversations(data);
				}
			} catch (error) {
				if (error.name !== "AbortError") {
					toast.error(error.message);
				}
			} finally {
				if (isActive) {
					setLoading(false);
				}
			}
		};

		getConversations();

		return () => {
			isActive = false;
			controller.abort();
		};
	}, [authUser, setConversations]);

	return { loading, conversations };
};
export default useGetConversations;
