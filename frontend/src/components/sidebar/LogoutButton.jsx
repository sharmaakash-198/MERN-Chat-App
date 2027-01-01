import { BiLogOut } from "react-icons/bi";
import useLogout from "../../hooks/useLogout";

const LogoutButton = () => {
	const { loading, logout } = useLogout();

	return (
		<button
			type='button'
			aria-label='Log out'
			title='Log out'
			disabled={loading}
			onClick={logout}
			className='p-2 rounded-lg text-muted hover:text-danger hover:bg-elevated transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent-soft cursor-pointer disabled:opacity-50 shrink-0'
		>
			{!loading ? (
				<BiLogOut className='w-5 h-5' />
			) : (
				<span className='loading loading-spinner loading-xs'></span>
			)}
		</button>
	);
};
export default LogoutButton;
