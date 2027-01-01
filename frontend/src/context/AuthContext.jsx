import { createContext, useContext, useEffect, useState } from "react";

export const AuthContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useAuthContext = () => {
	return useContext(AuthContext);
};

const readStoredUser = () => {
	try {
		return JSON.parse(sessionStorage.getItem("chat-user")) || null;
	} catch {
		sessionStorage.removeItem("chat-user");
		return null;
	}
};

export const AuthContextProvider = ({ children }) => {
	const [authUser, setAuthUser] = useState(readStoredUser);
	const [authLoading, setAuthLoading] = useState(true);

	useEffect(() => {
		const controller = new AbortController();
		let isActive = true;

		const verifySession = async () => {
			try {
				const res = await fetch("/api/auth/me", {
					credentials: "include",
					signal: controller.signal,
				});

				if (res.ok) {
					const data = await res.json();
					if (isActive) {
						sessionStorage.setItem("chat-user", JSON.stringify(data));
						setAuthUser(data);
					}
				} else if (res.status === 401 || res.status === 404) {
					if (isActive) {
						sessionStorage.removeItem("chat-user");
						setAuthUser(null);
					}
				}
			} catch (error) {
				if (error.name !== "AbortError") {
					console.error("Session verification failed:", error.message);
				}
			} finally {
				if (isActive) {
					setAuthLoading(false);
				}
			}
		};

		verifySession();

		return () => {
			isActive = false;
			controller.abort();
		};
	}, []);

	return <AuthContext.Provider value={{ authUser, setAuthUser, authLoading }}>{children}</AuthContext.Provider>;
};
