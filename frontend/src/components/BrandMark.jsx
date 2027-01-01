const BrandMark = ({ className = "w-8 h-8" }) => {
	return (
		<svg
			viewBox='0 0 32 32'
			fill='none'
			xmlns='http://www.w3.org/2000/svg'
			aria-hidden='true'
			className={className}
		>
			<rect width='32' height='32' rx='9' fill='var(--accent)' />
			<path
				d='M9 12.5A3.5 3.5 0 0 1 12.5 9h7A3.5 3.5 0 0 1 23 12.5V17a3.5 3.5 0 0 1-3.5 3.5H15l-4.5 3.5v-3.5A3.5 3.5 0 0 1 9 17v-4.5Z'
				fill='#ffffff'
			/>
		</svg>
	);
};

export default BrandMark;
