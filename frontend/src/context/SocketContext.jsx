import { createContext, useState, useEffect, useContext } from "react";
import { useAuthContext } from "./AuthContext";
import io from "socket.io-client";

const SocketContext = createContext();

// eslint-disable-next-line react-refresh/only-export-components
export const useSocketContext = () => {
	return useContext(SocketContext);
};

export const SocketContextProvider = ({ children }) => {
	const [socket, setSocket] = useState(null);
	const [onlineUsers, setOnlineUsers] = useState([]);
	const { authUser } = useAuthContext();
	const userId = authUser?._id;

	useEffect(() => {
		if (userId) {
			const URL = import.meta.env.VITE_SOCKET_URL || window.location.origin;

			const newSocket = io(URL, {
				withCredentials: true,
			});

			setSocket(newSocket);

			newSocket.on("getOnlineUsers", (users) => {
				setOnlineUsers(users);
			});

			newSocket.on("connect_error", (err) => {
				console.error("Socket connection error:", err.message);
			});

			return () => newSocket.close();
		} else {
			setSocket(null);
			setOnlineUsers([]);
		}
	}, [userId]);

	return <SocketContext.Provider value={{ socket, onlineUsers }}>{children}</SocketContext.Provider>;
};
