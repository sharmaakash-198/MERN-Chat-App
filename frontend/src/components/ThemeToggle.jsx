import { IoMoonOutline, IoSunnyOutline } from "react-icons/io5";
import { useThemeContext } from "../context/ThemeContext";

const ThemeToggle = ({ className = "" }) => {
	const { theme, toggleTheme } = useThemeContext();
	const isDark = theme === "dark";

	return (
		<button
			type='button'
			onClick={toggleTheme}
			aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
			title={isDark ? "Light mode" : "Dark mode"}
			className={`p-2 rounded-lg text-muted hover:text-ink hover:bg-elevated transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-soft ${className}`}
		>
			{isDark ? <IoSunnyOutline className='w-5 h-5' /> : <IoMoonOutline className='w-5 h-5' />}
		</button>
	);
};

export default ThemeToggle;
