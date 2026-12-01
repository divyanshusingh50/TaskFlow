import express from "express";
import User from "../models/users.js";
import { jwtAUthMiddleware } from "../middleware/authMiddleware.js";
import {
    isValidObjectId,
    orgScope,
    requireRoles,
    stripClientOrgFields,
} from "../middleware/orgMiddleware.js";

const router = express.Router();

router.use(jwtAUthMiddleware);

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Create a user inside the authenticated admin's organisation
router.post("/", requireRoles("super_admin", "org_admin", "admin"), async (req, res) => {
    try {
        const cleanBody = stripClientOrgFields(req.body);
        const { name, email, password, profileImage, role } = cleanBody;

        if (!name || !email || !password) {
            return res.status(400).json({
                message: "name, email, and password are required",
                data: null,
            });
        }

        const safeRole = role === "org_admin" || role === "admin" ? role : "user";
        const newPerson = new User({
            name,
            email,
            password,
            profileImage: profileImage || "",
            role: safeRole,
            organisationId: req.organisationId,
            organisationName: req.organisation.name,
        });

        const savedUser = await newPerson.save();
        return res.status(200).json({ message: "User Saved", data: savedUser });
    } catch (e) {
        if (e.name === "ValidationError" || e.code === 11000) {
            return res.status(400).json({ message: e.message, data: null });
        }
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

// List / search active members strictly within the authenticated user's organisation
router.get("/", async (req, res) => {
    try {
        const filter = orgScope(req, { isActive: true });
        const { search } = req.query;

        if (search && typeof search === "string" && search.trim()) {
            const pattern = new RegExp(escapeRegex(search.trim()), "i");
            filter.$or = [{ name: pattern }, { email: pattern }];
        }

        const userList = await User.find(filter)
            .populate("organisationId", "name logo workType")
            .sort({ name: 1 });

        return res.status(200).json({ message: "User List Fetched", data: userList });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

// Update a user within the same organisation (self or org admin)
router.put("/:uid", async (req, res) => {
    try {
        const { uid } = req.params;
        if (!isValidObjectId(uid)) {
            return res.status(400).json({ message: "Invalid user id", data: null });
        }

        const isAdmin = ["super_admin", "org_admin", "admin"].includes(req.user.role);
        if (!isAdmin && uid !== req.user.id) {
            return res.status(403).json({ message: "Forbidden", data: null });
        }

        const cleanBody = stripClientOrgFields(req.body);
        delete cleanBody.password;
        if (!isAdmin || cleanBody.role === "super_admin") {
            delete cleanBody.role;
        }

        const updatedUser = await User.findOneAndUpdate(
            orgScope(req, { _id: uid }),
            cleanBody,
            { new: true, runValidators: true }
        );

        if (!updatedUser) {
            return res.status(404).json({ message: "User not found", data: null });
        }

        return res.status(200).json({ message: "User updated", data: updatedUser });
    } catch (e) {
        if (e.name === "ValidationError") {
            return res.status(400).json({ message: e.message, data: null });
        }
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.put("/", async (req, res) => {
    return res.status(200).json({ message: "Under development", data: null });
});

export default router;
