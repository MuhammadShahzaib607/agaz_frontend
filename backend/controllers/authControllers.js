import bcrypt from 'bcrypt';
import User from '../models/Auth.js';
import jwt from 'jsonwebtoken';
import { sendRes } from '../utils/responseHanlder.js';

export const signup = async (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (password.length < 8) {
            return sendRes(res, 400, false, "Password must be at least 8 characters long");
        }

        const existingUsername = await User.findOne({ username });
        if (existingUsername) {
            return sendRes(res, 400, false, "Username already exists");
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return sendRes(res, 400, false, "Invalid email format");
        }

        const existingEmail = await User.findOne({ email });
        if (existingEmail) {
            return sendRes(res, 400, false, "Email already exists");
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const newUser = new User({
            username,
            email,
            password: hashedPassword
        });

        await newUser.save();

        const { password: _, ...userData } = newUser._doc;
        return sendRes(res, 201, true, "User registered successfully", userData);

    } catch (error) {
        return sendRes(res, 500, false, "Internal server error", error.message);
    }
}

export const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (password.length < 8) {
            return sendRes(res, 400, false, "Password must be at least 8 characters long");
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return sendRes(res, 400, false, "Invalid email format");
        }

        const user = await User.findOne({ email });
        if (!user) {
            return sendRes(res, 404, false, "User not found");
        }

        if (user.isContinueWithGoogle && !user.password) {
            return sendRes(res, 403, false, "This account was created with Google. Please use 'Continue with Google' to login.");
        }

        if (user.isContinueWithGoogle && user.password) {
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                return sendRes(res, 401, false, "Invalid credentials");
            }
            
            user.isContinueWithGoogle = false;
            await user.save();
        } 
        else {
            const isMatch = await bcrypt.compare(password, user.password);
            if (!isMatch) {
                return sendRes(res, 401, false, "Invalid credentials");
            }
        }

        if (user.isContinueWithGoogle) {
            user.isContinueWithGoogle = false;
            await user.save();
        }

        const token = jwt.sign(
            { id: user._id, role: user.role, email: user.email, isAdmin: user.isAdmin },
            process.env.JWT_SECRET
        );

        const { password: _, ...userData } = user._doc;

        return sendRes(res, 200, true, "Login successful", {
            user: userData,
            token: token
        });

    } catch (error) {
        return sendRes(res, 500, false, "Internal server error", error.message);
    }
}

/* GOOGLE-AUTH-DISABLED (temporary)
export const continueWithGoogle = async (req, res) => {
    try {
        const { email, googleId, username, profilePic } = req.body;

        if (!email || !googleId) {
            return sendRes(res, 400, false, "Email and Google ID are required");
        }

        let user = await User.findOne({ email });

        if (user) {
            
            let isUpdated = false;
            if (user.isContinueWithGoogle === false) {
                user.isContinueWithGoogle = true;
                isUpdated = true;
            }

            if (!user.googleId) {
                user.googleId = googleId;
                isUpdated = true;
            }

            if (isUpdated) {
                await user.save();
            }

        } else {
            user = await User.create({
                username: username || email.split('@')[0],
                email,
                googleId,
                profilePic: profilePic || '',
                isContinueWithGoogle: true,
                password: null 
            });
        }

        const token = jwt.sign(
            { id: user._id, role: user.role, email: user.email, isAdmin: user.isAdmin },
            process.env.JWT_SECRET
        );

        const { password: _, ...userData } = user._doc;

        return sendRes(res, 200, true, "Google login successful", {
            user: userData,
            token: token
        });

    } catch (error) {
        return sendRes(res, 500, false, "Google Login Error", error.message);
    }
};
GOOGLE-AUTH-DISABLED (temporary) */

export const editUser = async (req, res) => {
    try {
        const userId = req.user.id;
        const updates = req.body;

        const allowedUpdates = [
            'firstName', 'lastName', 'phone', 'role', 
            'profilePic', 'country', 'city', 'description'
        ];

        const filteredUpdates = {};
        Object.keys(updates).forEach((key) => {
            if (allowedUpdates.includes(key)) {
                filteredUpdates[key] = updates[key];
            }
        });

        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { $set: filteredUpdates },
            { new: true, runValidators: true }
        ).select("-password");

        if (!updatedUser) {
            return sendRes(res, 404, false, "User not found");
        }

        return sendRes(res, 200, true, "Profile updated successfully", updatedUser);

    } catch (error) {
        return sendRes(res, 500, false, "Internal server error", error.message);
    }
}

export const getMe = async (req, res) => {
    try {
        const userId = req.user.id;

        const user = await User.findById(userId)
            .select("-password")
            .populate({
                path: 'savedProp',
                select: 'images title description price'
            });

        if (!user) {
            return sendRes(res, 404, false, "User not found");
        }

        return sendRes(res, 200, true, "User data fetched successfully", user);

    } catch (error) {
        return sendRes(res, 500, false, "Internal server error", error.message);
    }
}
