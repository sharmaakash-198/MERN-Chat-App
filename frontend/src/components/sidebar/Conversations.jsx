import useGetConversations from "../../hooks/useGetConversations";
import useConversation from "../../zustand/useConversation";
import Conversation from "./Conversation";

const Conversations = () => {
	const { loading, conversations } = useGetConversations();
	const { searchQuery } = useConversation();
	const query = searchQuery.trim().toLowerCase();

	const filteredConversations = query
		? conversations.filter(
				(c) => c.fullName.toLowerCase().includes(query) || c.username.toLowerCase().includes(query)
			)
		: conversations;

	return (
		<div className='px-2 py-1 flex flex-col gap-0.5 flex-1 overflow-y-auto'>
			{loading && (
				<div className='space-y-2 p-2'>
					{[...Array(5)].map((_, idx) => (
						<div key={idx} className='flex items-center gap-3 animate-pulse'>
							<div className='w-11 h-11 rounded-full bg-elevated shrink-0'></div>
							<div className='flex-1 space-y-2'>
								<div className='h-3.5 w-28 rounded bg-elevated'></div>
								<div className='h-3 w-40 rounded bg-elevated'></div>
							</div>
						</div>
					))}
				</div>
			)}

			{!loading &&
				filteredConversations.map((conversation) => (
					<Conversation key={conversation._id} conversation={conversation} />
				))}

			{!loading && filteredConversations.length === 0 && (
				<div className='flex flex-col items-center justify-center text-center px-4 py-10'>
					<p className='text-sm font-medium text-ink'>
						{query ? "No matches found" : "No conversations yet"}
					</p>
					<p className='text-xs text-muted mt-1'>
						{query
							? "Try a different name or username."
							: "New members will appear here when they join."}
					</p>
				</div>
			)}
		</div>
	);
};
export default Conversations;
