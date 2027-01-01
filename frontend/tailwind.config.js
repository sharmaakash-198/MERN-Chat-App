/** @type {import('tailwindcss').Config} */
export default {
	content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
	theme: {
		extend: {
			fontFamily: {
				sans: ['"Plus Jakarta Sans"', "system-ui", "-apple-system", "sans-serif"],
			},
			colors: {
				canvas: "var(--app-bg)",
				surface: "var(--surface)",
				elevated: "var(--elevated)",
				line: "var(--border)",
				ink: "var(--ink)",
				muted: "var(--ink-muted)",
				accent: "var(--accent)",
				"accent-hover": "var(--accent-hover)",
				"accent-soft": "var(--accent-soft)",
				online: "var(--online)",
				danger: "var(--danger)",
			},
		},
	},
	daisyui: {
		themes: ["dark", "light"],
		logs: false,
	},
	// eslint-disable-next-line no-undef
	plugins: [require("daisyui")],
};
