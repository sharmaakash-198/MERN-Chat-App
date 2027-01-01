const GenderCheckbox = ({ onCheckboxChange, selectedGender }) => {
	const options = [
		{ value: "male", label: "Male" },
		{ value: "female", label: "Female" },
	];

	return (
		<div>
			<span className='block text-sm font-medium text-ink mb-1.5'>Gender</span>
			<div
				role='radiogroup'
				aria-label='Gender'
				className='grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-elevated border border-line'
			>
				{options.map((opt) => {
					const isSelected = selectedGender === opt.value;
					return (
						<button
							key={opt.value}
							type='button'
							role='radio'
							aria-checked={isSelected}
							onClick={() => onCheckboxChange(opt.value)}
							className={`h-9 rounded-lg text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-soft ${
								isSelected
									? "bg-accent text-white shadow-sm"
									: "text-muted hover:text-ink"
							}`}
						>
							{opt.label}
						</button>
					);
				})}
			</div>
		</div>
	);
};
export default GenderCheckbox;
