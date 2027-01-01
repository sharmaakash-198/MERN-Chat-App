import { createContext, useContext, useEffect, useState } from "react";

const THEME_STORAGE_KEY = "chat-theme";

const getInitialTheme = () => {
	try {
		const stored = localStorage.getItem(THEME_STORAGE_KEY);
		if (stored === "light" || stored === "dark") return stored;
	} catch {
		// ignore storage access errors
	}
	return "dark";
};

const ThemeContext = createContext(null);

// eslint-disable-next-line react-refresh/only-export-components
export const useThemeContext = () => {
	return useContext(ThemeContext);
};

export const ThemeProvider = ({ children }) => {
	const [theme, setTheme] = useState(getInitialTheme);

	useEffect(() => {
		document.documentElement.setAttribute("data-theme", theme);
		try {
			localStorage.setItem(THEME_STORAGE_KEY, theme);
		} catch {
			// ignore storage access errors
		}
	}, [theme]);

	const toggleTheme = () => {
		setTheme((prev) => (prev === "dark" ? "light" : "dark"));
	};

	return <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>{children}</ThemeContext.Provider>;
};
