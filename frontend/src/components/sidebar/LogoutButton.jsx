import { BiLogOut } from "react-icons/bi";
import useLogout from "../../hooks/useLogout";

const LogoutButton = () => {
	const { loading, logout } = useLogout();

	return (
		<div className='mt-auto pt-2'>
			<button
				type='button'
				aria-label='Log out'
				title='Log out'
				disabled={loading}
				onClick={logout}
				className='text-white hover:text-sky-400 focus-visible:outline focus-visible:outline-2 focus-visible:outline-sky-300 rounded p-1 cursor-pointer disabled:opacity-50'
			>
				{!loading ? (
					<BiLogOut className='w-6 h-6' />
				) : (
					<span className='loading loading-spinner loading-sm'></span>
				)}
			</button>
		</div>
	);
};
export default LogoutButton;
