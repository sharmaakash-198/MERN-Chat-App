import { useState } from "react";
import { IoEyeOffOutline, IoEyeOutline } from "react-icons/io5";
import { Link } from "react-router-dom";
import BrandMark from "../../components/BrandMark";
import ThemeToggle from "../../components/ThemeToggle";
import useSignup from "../../hooks/useSignup";
import GenderCheckbox from "./GenderCheckbox";

const SignUp = () => {
	const [inputs, setInputs] = useState({
		fullName: "",
		username: "",
		password: "",
		confirmPassword: "",
		gender: "",
	});
	const [showPassword, setShowPassword] = useState(false);

	const { loading, signup } = useSignup();

	const handleCheckboxChange = (gender) => {
		setInputs({ ...inputs, gender });
	};

	const handleSubmit = async (e) => {
		e.preventDefault();
		await signup(inputs);
	};

	return (
		<div className='chat-canvas-pattern relative h-full w-full overflow-auto flex items-center justify-center p-4 sm:p-6'>
			<div className='absolute top-4 right-4'>
				<ThemeToggle />
			</div>

			<div className='w-full max-w-[420px] bg-surface border border-line rounded-2xl p-7 sm:p-8 shadow-xl shadow-black/10 my-4'>
				<div className='flex flex-col items-center text-center mb-6'>
					<BrandMark className='w-11 h-11 mb-4' />
					<h1 className='text-2xl font-bold tracking-tight text-ink'>Create your account</h1>
					<p className='text-sm text-muted mt-1'>Start messaging and calling in seconds</p>
				</div>

				<form onSubmit={handleSubmit} className='space-y-3.5'>
					<div>
						<label htmlFor='signup-fullname' className='block text-sm font-medium text-ink mb-1.5'>
							Full name
						</label>
						<input
							id='signup-fullname'
							type='text'
							autoComplete='name'
							placeholder='John Doe'
							className='w-full h-11 px-3.5 rounded-xl bg-elevated border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-accent-soft focus:ring-2 focus:ring-accent-soft/20 transition-colors'
							value={inputs.fullName}
							onChange={(e) => setInputs({ ...inputs, fullName: e.target.value })}
						/>
					</div>

					<div>
						<label htmlFor='signup-username' className='block text-sm font-medium text-ink mb-1.5'>
							Username
						</label>
						<input
							id='signup-username'
							type='text'
							autoComplete='username'
							placeholder='johndoe'
							className='w-full h-11 px-3.5 rounded-xl bg-elevated border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-accent-soft focus:ring-2 focus:ring-accent-soft/20 transition-colors'
							value={inputs.username}
							onChange={(e) => setInputs({ ...inputs, username: e.target.value })}
						/>
					</div>

					<div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
						<div>
							<label htmlFor='signup-password' className='block text-sm font-medium text-ink mb-1.5'>
								Password
							</label>
							<div className='relative'>
								<input
									id='signup-password'
									type={showPassword ? "text" : "password"}
									autoComplete='new-password'
									placeholder='6+ characters'
									className='w-full h-11 pl-3.5 pr-9 rounded-xl bg-elevated border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-accent-soft focus:ring-2 focus:ring-accent-soft/20 transition-colors'
									value={inputs.password}
									onChange={(e) => setInputs({ ...inputs, password: e.target.value })}
								/>
								<button
									type='button'
									aria-label={showPassword ? "Hide password" : "Show password"}
									onClick={() => setShowPassword((prev) => !prev)}
									className='absolute inset-y-0 right-0 px-2.5 flex items-center text-muted hover:text-ink transition-colors'
								>
									{showPassword ? (
										<IoEyeOffOutline className='w-4 h-4' />
									) : (
										<IoEyeOutline className='w-4 h-4' />
									)}
								</button>
							</div>
						</div>

						<div>
							<label
								htmlFor='signup-confirm-password'
								className='block text-sm font-medium text-ink mb-1.5'
							>
								Confirm password
							</label>
							<input
								id='signup-confirm-password'
								type={showPassword ? "text" : "password"}
								autoComplete='new-password'
								placeholder='Repeat password'
								className='w-full h-11 px-3.5 rounded-xl bg-elevated border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-accent-soft focus:ring-2 focus:ring-accent-soft/20 transition-colors'
								value={inputs.confirmPassword}
								onChange={(e) => setInputs({ ...inputs, confirmPassword: e.target.value })}
							/>
						</div>
					</div>

					<GenderCheckbox onCheckboxChange={handleCheckboxChange} selectedGender={inputs.gender} />

					<button
						type='submit'
						disabled={loading}
						className='w-full h-11 mt-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors disabled:opacity-60 flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft'
					>
						{loading ? (
							<span className='loading loading-spinner loading-sm'></span>
						) : (
							"Create account"
						)}
					</button>
				</form>

				<p className='text-sm text-muted text-center mt-6'>
					Already have an account?{" "}
					<Link to='/login' className='font-medium text-accent-soft hover:underline'>
						Sign in
					</Link>
				</p>
			</div>
		</div>
	);
};
export default SignUp;
