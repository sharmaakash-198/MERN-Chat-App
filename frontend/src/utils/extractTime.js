export function extractTime(dateString) {
	const date = new Date(dateString);
	const hours = padZero(date.getHours());
	const minutes = padZero(date.getMinutes());
	return `${hours}:${minutes}`;
}

export function isSameDay(dateA, dateB) {
	if (!dateA || !dateB) return false;
	const a = new Date(dateA);
	const b = new Date(dateB);
	if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime())) return false;
	return (
		a.getFullYear() === b.getFullYear() &&
		a.getMonth() === b.getMonth() &&
		a.getDate() === b.getDate()
	);
}

export function formatMessageDate(dateString, now = new Date()) {
	const date = new Date(dateString);
	if (Number.isNaN(date.getTime())) return "";

	if (isSameDay(date, now)) return "Today";

	const yesterday = new Date(now);
	yesterday.setDate(now.getDate() - 1);
	if (isSameDay(date, yesterday)) return "Yesterday";

	return date.toLocaleDateString(undefined, {
		year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
		month: "short",
		day: "numeric",
	});
}

// Helper function to pad single-digit numbers with a leading zero
function padZero(number) {
	return number.toString().padStart(2, "0");
}
