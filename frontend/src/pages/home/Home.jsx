import { useEffect } from "react";
import CallOverlay from "../../components/call/CallOverlay";
import MessageContainer from "../../components/messages/MessageContainer";
import Sidebar from "../../components/sidebar/Sidebar";
import { useAuthContext } from "../../context/AuthContext";
import { CallProvider } from "../../context/CallContext";
import useListenMessages from "../../hooks/useListenMessages";
import useConversation from "../../zustand/useConversation";

const Home = () => {
	const { authUser } = useAuthContext();
	const { resetConversationState } = useConversation();
	useListenMessages();

	useEffect(() => {
		// Reset conversation state when user changes
		resetConversationState();
	}, [authUser, resetConversationState]);

	return (
		<CallProvider>
			<div className='flex h-dvh w-screen bg-canvas overflow-hidden'>
				<Sidebar />
				<MessageContainer />
			</div>
			<CallOverlay />
		</CallProvider>
	);
};
export default Home;
