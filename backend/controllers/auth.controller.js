import bcrypt from "bcryptjs";
import User from "../models/user.model.js";
import generateTokenAndSetCookie, { clearAuthCookie } from "../utils/generateToken.js";

export const signup = async (req, res) => {
	try {
		const { fullName, username, password, confirmPassword, gender } = req.body;
		const trimmedFullName = typeof fullName === "string" ? fullName.trim() : "";
		const trimmedUsername = typeof username === "string" ? username.trim() : "";

		if (!trimmedFullName || !trimmedUsername || !password || !confirmPassword || !gender) {
			return res.status(400).json({ error: "Please fill in all fields" });
		}

		if (!["male", "female"].includes(gender)) {
			return res.status(400).json({ error: "Invalid gender value" });
		}

		if (typeof password !== "string" || password.length < 6) {
			return res.status(400).json({ error: "Password must be at least 6 characters" });
		}

		if (password !== confirmPassword) {
			return res.status(400).json({ error: "Passwords don't match" });
		}

		const user = await User.findOne({ username: trimmedUsername });

		if (user) {
			return res.status(400).json({ error: "Username already exists" });
		}

		// HASH PASSWORD HERE
		const salt = await bcrypt.genSalt(10);
		const hashedPassword = await bcrypt.hash(password, salt);

		// Using reliable avatar API - DiceBear (illustrated avatars)
		const profilePic = `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(trimmedUsername)}`;

		const newUser = new User({
			fullName: trimmedFullName,
			username: trimmedUsername,
			password: hashedPassword,
			gender,
			profilePic,
		});

		await newUser.save();
		// Generate JWT token only after the user is persisted
		generateTokenAndSetCookie(newUser._id, res);

		res.status(201).json({
			_id: newUser._id,
			fullName: newUser.fullName,
			username: newUser.username,
			profilePic: newUser.profilePic,
		});
	} catch (error) {
		if (error?.code === 11000) {
			return res.status(409).json({ error: "Username already exists" });
		}
		console.log("Error in signup controller", error.message);
		res.status(500).json({ error: "Internal Server Error" });
	}
};

export const login = async (req, res) => {
	try {
		const { username, password } = req.body;
		const trimmedUsername = typeof username === "string" ? username.trim() : "";

		if (!trimmedUsername || typeof password !== "string" || !password) {
			return res.status(400).json({ error: "Please fill in all fields" });
		}

		const user = await User.findOne({ username: trimmedUsername });
		const isPasswordCorrect = await bcrypt.compare(password, user?.password || "");

		if (!user || !isPasswordCorrect) {
			return res.status(400).json({ error: "Invalid username or password" });
		}

		generateTokenAndSetCookie(user._id, res);

		res.status(200).json({
			_id: user._id,
			fullName: user.fullName,
			username: user.username,
			profilePic: user.profilePic,
		});
	} catch (error) {
		console.log("Error in login controller", error.message);
		res.status(500).json({ error: "Internal Server Error" });
	}
};

export const getMe = (req, res) => {
	res.status(200).json({
		_id: req.user._id,
		fullName: req.user.fullName,
		username: req.user.username,
		profilePic: req.user.profilePic,
	});
};

export const logout = (req, res) => {
	try {
		clearAuthCookie(res);
		res.status(200).json({ message: "Logged out successfully" });
	} catch (error) {
		console.log("Error in logout controller", error.message);
		res.status(500).json({ error: "Internal Server Error" });
	}
};
