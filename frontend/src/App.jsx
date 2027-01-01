import { Navigate, Route, Routes } from "react-router-dom";
import "./App.css";
import Home from "./pages/home/Home";
import Login from "./pages/login/Login";
import SignUp from "./pages/signup/SignUp";
import { Toaster } from "react-hot-toast";
import { useAuthContext } from "./context/AuthContext";

function App() {
	const { authUser, authLoading } = useAuthContext();

	if (authLoading) {
		return (
			<div className='h-dvh w-screen bg-canvas flex items-center justify-center'>
				<span className='loading loading-spinner loading-lg text-accent-soft'></span>
			</div>
		);
	}

	return (
		<div className='h-dvh w-screen bg-canvas text-ink overflow-hidden'>
			<Routes>
				<Route path='/' element={authUser ? <Home /> : <Navigate to={"/login"} />} />
				<Route path='/login' element={authUser ? <Navigate to='/' /> : <Login />} />
				<Route path='/signup' element={authUser ? <Navigate to='/' /> : <SignUp />} />
			</Routes>
			<Toaster
				position='top-center'
				toastOptions={{
					style: {
						background: "var(--surface)",
						color: "var(--ink)",
						border: "1px solid var(--border)",
						fontSize: "0.875rem",
						borderRadius: "0.75rem",
					},
				}}
			/>
		</div>
	);
}

export default App;
