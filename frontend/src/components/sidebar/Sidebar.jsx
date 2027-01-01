import { useAuthContext } from "../../context/AuthContext";
import useConversation from "../../zustand/useConversation";
import BrandMark from "../BrandMark";
import ThemeToggle from "../ThemeToggle";
import Conversations from "./Conversations";
import LogoutButton from "./LogoutButton";
import SearchInput from "./SearchInput";

const Sidebar = () => {
	const { authUser } = useAuthContext();
	const { selectedConversation } = useConversation();

	return (
		<aside
			className={`${
				selectedConversation ? "hidden md:flex" : "flex"
			} w-full md:w-[320px] shrink-0 h-full bg-surface border-r border-line flex-col`}
		>
			{/* Top header */}
			<div className='h-16 px-4 flex items-center justify-between border-b border-line shrink-0'>
				<div className='flex items-center gap-2.5'>
					<BrandMark className='w-8 h-8' />
					<span className='text-lg font-bold tracking-tight text-ink'>Chats</span>
				</div>
				<ThemeToggle />
			</div>

			{/* Search */}
			<div className='px-3 pt-3 pb-2 shrink-0'>
				<SearchInput />
			</div>

			{/* Conversation list */}
			<Conversations />

			{/* Logged-in user footer */}
			{authUser && (
				<div className='px-3 py-3 border-t border-line flex items-center gap-2.5 shrink-0 bg-surface'>
					<img
						src={authUser.profilePic}
						alt={`${authUser.fullName} avatar`}
						className='w-9 h-9 rounded-full object-cover bg-elevated shrink-0'
					/>
					<div className='min-w-0 flex-1'>
						<p className='text-sm font-semibold text-ink truncate leading-tight'>
							{authUser.fullName}
						</p>
						<p className='text-xs text-muted truncate leading-tight mt-0.5'>
							@{authUser.username}
						</p>
					</div>
					<LogoutButton />
				</div>
			)}
		</aside>
	);
};
export default Sidebar;
