import { IoClose, IoSearchSharp } from "react-icons/io5";
import useConversation from "../../zustand/useConversation";
import toast from "react-hot-toast";

const SearchInput = () => {
	const { conversations, searchQuery, setSearchQuery, setSelectedConversation } = useConversation();

	const handleSubmit = (e) => {
		e.preventDefault();
		const trimmed = searchQuery.trim().toLowerCase();
		if (!trimmed) return;

		const conversation = conversations.find(
			(c) => c.fullName.toLowerCase().includes(trimmed) || c.username.toLowerCase().includes(trimmed)
		);

		if (conversation) {
			setSelectedConversation(conversation);
			setSearchQuery("");
		} else {
			toast.error("No matching user found");
		}
	};

	return (
		<form onSubmit={handleSubmit} className='relative'>
			<IoSearchSharp className='w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none' />
			<input
				type='text'
				placeholder='Search conversations'
				aria-label='Search users'
				className='w-full h-10 pl-10 pr-9 rounded-xl bg-elevated border border-transparent text-sm text-ink placeholder:text-muted focus:outline-none focus:border-accent-soft focus:bg-surface transition-colors'
				value={searchQuery}
				onChange={(e) => setSearchQuery(e.target.value)}
			/>
			{searchQuery && (
				<button
					type='button'
					aria-label='Clear search'
					onClick={() => setSearchQuery("")}
					className='absolute inset-y-0 right-0 px-3 flex items-center text-muted hover:text-ink transition-colors'
				>
					<IoClose className='w-4 h-4' />
				</button>
			)}
		</form>
	);
};
export default SearchInput;
