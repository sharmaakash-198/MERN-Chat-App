import useGetConversations from "../../hooks/useGetConversations";
import { getEmojiForId } from "../../utils/emojis";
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
		<div className='py-2 flex flex-col flex-1 overflow-auto'>
			{filteredConversations.map((conversation, idx) => (
				<Conversation
					key={conversation._id}
					conversation={conversation}
					emoji={getEmojiForId(conversation._id)}
					lastIdx={idx === filteredConversations.length - 1}
				/>
			))}

			{!loading && filteredConversations.length === 0 && (
				<p className='text-center text-sm text-gray-300 py-4'>No users found</p>
			)}

			{loading ? <span className='loading loading-spinner mx-auto'></span> : null}
		</div>
	);
};
export default Conversations;

