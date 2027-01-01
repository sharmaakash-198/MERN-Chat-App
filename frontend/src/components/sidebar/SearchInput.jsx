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
			toast.error("No such user found!");
		}
	};

	return (
		<form onSubmit={handleSubmit} className='flex items-center gap-2'>
			<div className='relative flex-1'>
				<input
					type='text'
					placeholder='Search users…'
					aria-label='Search users'
					className='input input-bordered rounded-full w-full pr-9'
					value={searchQuery}
					onChange={(e) => setSearchQuery(e.target.value)}
				/>
				{searchQuery && (
					<button
						type='button'
						aria-label='Clear search'
						onClick={() => setSearchQuery("")}
						className='absolute inset-y-0 end-3 flex items-center text-gray-400 hover:text-white'
					>
						<IoClose className='w-4 h-4' />
					</button>
				)}
			</div>
			<button type='submit' aria-label='Search' className='btn btn-circle bg-sky-500 text-white shrink-0'>
				<IoSearchSharp className='w-6 h-6 outline-none' />
			</button>
		</form>
	);
};
export default SearchInput;


