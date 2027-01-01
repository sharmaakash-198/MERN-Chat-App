export async function parseResponse(res) {
	let data = null;
	try {
		data = await res.json();
	} catch {
		// Response body was empty or not valid JSON
	}

	if (!res.ok || data?.error) {
		throw new Error(data?.error || `Request failed with status ${res.status}`);
	}

	return data;
}
