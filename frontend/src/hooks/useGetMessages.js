import { useCallback, useEffect, useState } from "react";
import useConversation from "../zustand/useConversation";
import toast from "react-hot-toast";
import { parseResponse } from "../utils/parseResponse";

const PAGE_SIZE = 30;

const useGetMessages = () => {
	const [loading, setLoading] = useState(false);
	const [loadingMore, setLoadingMore] = useState(false);
	const { messages, setMessages, selectedConversation, hasMoreMessages, nextCursor, setPagination } =
		useConversation();
	const selectedId = selectedConversation?._id;

	useEffect(() => {
		if (!selectedId) {
			setMessages([]);
			setPagination(false, null);
			return;
		}

		const controller = new AbortController();
		let isActive = true;

		const getMessages = async () => {
			setMessages([]);
			setPagination(false, null);
			setLoading(true);
			try {
				const res = await fetch(`/api/messages/${selectedId}?limit=${PAGE_SIZE}`, {
					credentials: "include",
					signal: controller.signal,
				});
				const data = await parseResponse(res);
				if (!isActive) return;

				if (Array.isArray(data)) {
					setMessages(data);
					setPagination(false, null);
				} else {
					setMessages(data.messages || []);
					setPagination(Boolean(data.hasMore), data.nextCursor || null);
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

		getMessages();

		return () => {
			isActive = false;
			controller.abort();
		};
	}, [selectedId, setMessages, setPagination]);

	const loadOlderMessages = useCallback(async () => {
		if (!selectedId || !hasMoreMessages || !nextCursor || loadingMore) return;

		setLoadingMore(true);
		try {
			const params = new URLSearchParams({
				limit: String(PAGE_SIZE),
				before: nextCursor.before,
				beforeId: nextCursor.beforeId,
			});
			const res = await fetch(`/api/messages/${selectedId}?${params.toString()}`, {
				credentials: "include",
			});
			const data = await parseResponse(res);

			// Guard in case user switched conversations while loading older messages
			if (useConversation.getState().selectedConversation?._id !== selectedId) return;

			const olderMessages = Array.isArray(data) ? data : data.messages || [];
			setMessages((prev) => {
				const existingIds = new Set(prev.map((m) => String(m._id)));
				const uniqueOlder = olderMessages.filter((m) => !existingIds.has(String(m._id)));
				return [...uniqueOlder, ...prev];
			});
			setPagination(Boolean(data?.hasMore), data?.nextCursor || null);
		} catch (error) {
			toast.error(error.message);
		} finally {
			setLoadingMore(false);
		}
	}, [selectedId, hasMoreMessages, nextCursor, loadingMore, setMessages, setPagination]);

	return { messages, loading, loadingMore, hasMoreMessages, loadOlderMessages };
};
export default useGetMessages;
