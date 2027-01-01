import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { BiLogOut } from "react-icons/bi";
import useLogout from "../../hooks/useLogout";

const LogoutButton = () => {
	const { loading, logout } = useLogout();
	const [showConfirm, setShowConfirm] = useState(false);

	useEffect(() => {
		if (!showConfirm) return;
		const handleKeyDown = (e) => {
			if (e.key === "Escape" && !loading) {
				setShowConfirm(false);
			}
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [showConfirm, loading]);

	const handleConfirmLogout = async () => {
		await logout();
		setShowConfirm(false);
	};

	return (
		<>
			<button
				type='button'
				aria-label='Log out'
				title='Log out'
				disabled={loading}
				onClick={() => setShowConfirm(true)}
				className='p-2 rounded-lg text-muted hover:text-danger hover:bg-elevated transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-soft cursor-pointer disabled:opacity-50 shrink-0'
			>
				{!loading ? (
					<BiLogOut className='w-5 h-5' />
				) : (
					<span className='loading loading-spinner loading-xs'></span>
				)}
			</button>

			{showConfirm &&
				createPortal(
					<div
						role='dialog'
						aria-modal='true'
						aria-labelledby='logout-modal-title'
						aria-describedby='logout-modal-desc'
						onClick={() => {
							if (!loading) setShowConfirm(false);
						}}
						className='fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4'
					>
						<div
							onClick={(e) => e.stopPropagation()}
							className='w-full max-w-sm bg-surface border border-line rounded-2xl p-6 shadow-2xl'
						>
							<h2 id='logout-modal-title' className='text-lg font-bold text-ink'>
								Log out?
							</h2>
							<p id='logout-modal-desc' className='text-sm text-muted mt-1.5 leading-relaxed'>
								You will need to sign in again to access your messages and calls.
							</p>
							<div className='flex items-center justify-end gap-2.5 mt-6'>
								<button
									type='button'
									autoFocus
									disabled={loading}
									onClick={() => setShowConfirm(false)}
									className='h-10 px-4 rounded-xl bg-elevated border border-line text-sm font-medium text-ink hover:opacity-90 transition-opacity disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-soft'
								>
									Cancel
								</button>
								<button
									type='button'
									disabled={loading}
									onClick={handleConfirmLogout}
									className='h-10 px-4 rounded-xl bg-danger text-white text-sm font-semibold hover:opacity-90 transition-opacity disabled:opacity-60 flex items-center justify-center min-w-[92px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger'
								>
									{loading ? (
										<span className='loading loading-spinner loading-xs'></span>
									) : (
										"Log out"
									)}
								</button>
							</div>
						</div>
					</div>,
					document.body
				)}
		</>
	);
};
export default LogoutButton;
