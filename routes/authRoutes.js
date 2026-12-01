import express from "express";
import User from "../models/users.js";
import Organisation from "../models/organisations.js";
import { generateToken, jwtAUthMiddleware } from "../middleware/authMiddleware.js";
import { isValidObjectId } from "../middleware/orgMiddleware.js";

const router = express.Router();

router.post("/signup", async (req, res) => {
    try {
        const { name, email, password, profileImage, organisationId, role } = req.body;

        if (!name || !email || !password || !organisationId) {
            return res.status(400).json({
                message: "name, email, password, role and organisationId are required",
                data: null,
            });
        }

        if (!isValidObjectId(organisationId)) {
            return res.status(400).json({ message: "Invalid organisationId", data: null });
        }

        const organisation = await Organisation.findById(organisationId);
        if (!organisation) {
            return res.status(404).json({
                message: "Selected organisation not found",
                data: null,
            });
        }

        if (!organisation.isActive) {
            return res.status(400).json({
                message: "Selected organisation is inactive",
                data: null,
            });
        }

        const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
        if (existingUser) {
            return res.status(400).json({
                message: "Email is already registered",
                data: null,
            });
        }

        const newUser = new User({
            name,
            email,
            password,
            profileImage: profileImage || "",
            role: role ,
            organisationId: organisation._id,
            organisationName: organisation.name,
        });

        const savedUser = await newUser.save();
        await savedUser.populate("organisationId", "name logo workType industry location isActive");

        const token = generateToken(savedUser);
        return res.status(200).json({
            message: "user created",
            data: { user: savedUser, token },
        });
    } catch (e) {
        if (e.name === "ValidationError") {
            return res.status(400).json({ message: e.message, data: null });
        }
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.post("/login", async (req, res) => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            return res.status(400).json({
                message: "email and password are required",
                data: null,
            });
        }

        const user = await User.findOne({ email: email.toLowerCase().trim() });
        if (!user || !(await user.comparePasswords(password))) {
            return res.status(401).json({
                message: "Invalid email or password",
                data: null,
            });
        }

        if (!user.isActive) {
            return res.status(403).json({
                message: "User account is inactive",
                data: null,
            });
        }

        if (!user.organisationId) {
            return res.status(403).json({
                message: "User must belong to an organisation",
                data: null,
            });
        }

        const organisation = await Organisation.findById(user.organisationId);
        if (!organisation || !organisation.isActive) {
            return res.status(403).json({
                message: "Organisation is inactive or not found",
                data: null,
            });
        }

        await user.populate("organisationId", "name logo workType industry location isActive");
        const token = generateToken({
            id: user._id,
            email: user.email,
            role: user.role,
            organisationId: organisation._id,
        });

        return res.status(200).json({
            message: "Login successful",
            data: { accessToken: token, user },
        });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.get("/me", jwtAUthMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.id).populate(
            "organisationId",
            "name logo workType industry location isActive"
        );
        if (!user) {
            return res.status(404).json({ message: "User not found", data: null });
        }
        return res.status(200).json({ message: "User fetched", data: user });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.post("/logout", jwtAUthMiddleware, async (req, res) => {
    return res.status(200).json({
        message: "User logged out successfully",
        data: null,
    });
});

export default router;
