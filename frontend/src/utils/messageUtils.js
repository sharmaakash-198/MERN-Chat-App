export const ALLOWED_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

export function groupReactions(reactions, currentUserId) {
	if (!Array.isArray(reactions) || reactions.length === 0) return [];
	const myId = currentUserId ? String(currentUserId) : "";
	const map = new Map();

	for (const reaction of reactions) {
		if (!reaction?.emoji) continue;
		const existing = map.get(reaction.emoji);
		const isMine = myId && String(reaction.userId) === myId;
		if (existing) {
			existing.count += 1;
			if (isMine) existing.reactedByMe = true;
		} else {
			map.set(reaction.emoji, {
				emoji: reaction.emoji,
				count: 1,
				reactedByMe: Boolean(isMine),
			});
		}
	}

	return Array.from(map.values());
}

export function sortConversationsByRecent(conversations) {
	if (!Array.isArray(conversations)) return [];
	return [...conversations].sort((a, b) => {
		if (a.lastMessageAt && b.lastMessageAt) {
			return new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime();
		}
		if (a.lastMessageAt) return -1;
		if (b.lastMessageAt) return 1;
		return (a.fullName || "").localeCompare(b.fullName || "");
	});
}
