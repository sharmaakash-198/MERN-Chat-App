import { useState } from "react";
import { IoEyeOffOutline, IoEyeOutline } from "react-icons/io5";
import { Link } from "react-router-dom";
import BrandMark from "../../components/BrandMark";
import ThemeToggle from "../../components/ThemeToggle";
import useLogin from "../../hooks/useLogin";

const Login = () => {
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [showPassword, setShowPassword] = useState(false);

	const { loading, login } = useLogin();

	const handleSubmit = async (e) => {
		e.preventDefault();
		await login(username, password);
	};

	return (
		<div className='chat-canvas-pattern relative h-full w-full overflow-auto flex items-center justify-center p-4 sm:p-6'>
			<div className='absolute top-4 right-4'>
				<ThemeToggle />
			</div>

			<div className='w-full max-w-[400px] bg-surface border border-line rounded-2xl p-7 sm:p-8 shadow-xl shadow-black/10'>
				<div className='flex flex-col items-center text-center mb-7'>
					<BrandMark className='w-11 h-11 mb-4' />
					<h1 className='text-2xl font-bold tracking-tight text-ink'>Welcome back</h1>
					<p className='text-sm text-muted mt-1'>Sign in to continue your conversations</p>
				</div>

				<form onSubmit={handleSubmit} className='space-y-4'>
					<div>
						<label htmlFor='login-username' className='block text-sm font-medium text-ink mb-1.5'>
							Username
						</label>
						<input
							id='login-username'
							type='text'
							autoComplete='username'
							placeholder='Enter your username'
							className='w-full h-11 px-3.5 rounded-xl bg-elevated border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-accent-soft focus:ring-2 focus:ring-accent-soft/20 transition-colors'
							value={username}
							onChange={(e) => setUsername(e.target.value)}
						/>
					</div>

					<div>
						<label htmlFor='login-password' className='block text-sm font-medium text-ink mb-1.5'>
							Password
						</label>
						<div className='relative'>
							<input
								id='login-password'
								type={showPassword ? "text" : "password"}
								autoComplete='current-password'
								placeholder='Enter your password'
								className='w-full h-11 pl-3.5 pr-10 rounded-xl bg-elevated border border-line text-sm text-ink placeholder:text-muted focus:outline-none focus:border-accent-soft focus:ring-2 focus:ring-accent-soft/20 transition-colors'
								value={password}
								onChange={(e) => setPassword(e.target.value)}
							/>
							<button
								type='button'
								aria-label={showPassword ? "Hide password" : "Show password"}
								onClick={() => setShowPassword((prev) => !prev)}
								className='absolute inset-y-0 right-0 px-3 flex items-center text-muted hover:text-ink transition-colors'
							>
								{showPassword ? (
									<IoEyeOffOutline className='w-4 h-4' />
								) : (
									<IoEyeOutline className='w-4 h-4' />
								)}
							</button>
						</div>
					</div>

					<button
						type='submit'
						disabled={loading}
						className='w-full h-11 mt-2 rounded-xl bg-accent hover:bg-accent-hover text-white text-sm font-semibold transition-colors disabled:opacity-60 flex items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-soft'
					>
						{loading ? <span className='loading loading-spinner loading-sm'></span> : "Sign in"}
					</button>
				</form>

				<p className='text-sm text-muted text-center mt-6'>
					New here?{" "}
					<Link to='/signup' className='font-medium text-accent-soft hover:underline'>
						Create an account
					</Link>
				</p>
			</div>
		</div>
	);
};
export default Login;
