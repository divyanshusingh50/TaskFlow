import mongoose from "mongoose";
import Organisation, { PUBLIC_ORGANISATION_FIELDS } from "../models/organisations.js";
import User from "../models/users.js";
import { isValidWorkType, WORK_TYPE_VALUES } from "../constants/workTypes.js";
import { isValidObjectId, syncOrganisationName } from "../middleware/orgMiddleware.js";
import { generateToken } from "../middleware/authMiddleware.js";

function escapeRegex(value) {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function validateLocation(location) {
    if (!location || typeof location !== "object") {
        return "location object with country, state, and city is required";
    }
    if (!location.country || !location.state || !location.city) {
        return "location.country, location.state, and location.city are required";
    }
    return null;
}

export async function createOrganisation(req, res) {
    try {
        const {
            name,
            description,
            location,
            workType,
            industry,
            website,
            email,
            logo,
            isActive,
        } = req.body;

        if (!name || !description || !workType || !industry) {
            return res.status(400).json({
                message: "name, description, workType, and industry are required",
                data: null,
            });
        }

        const locationError = validateLocation(location);
        if (locationError) {
            return res.status(400).json({ message: locationError, data: null });
        }

        if (!isValidWorkType(workType)) {
            return res.status(400).json({
                message: `Invalid workType. Allowed values: ${WORK_TYPE_VALUES.join(", ")}`,
                data: null,
            });
        }

        const organisation = await Organisation.create({
            name,
            description,
            location: {
                country: location.country,
                state: location.state,
                city: location.city,
                address: location.address || "",
            },
            workType,
            industry,
            website: website || "",
            email: email || "",
            logo: logo || "",
            createdBy: req.user.id,
            isActive: typeof isActive === "boolean" ? isActive : true,
        });

        return res.status(201).json({
            message: "Organisation created",
            data: organisation,
        });
    } catch (e) {
        if (e.name === "ValidationError") {
            return res.status(400).json({ message: e.message, data: null });
        }
        return res.status(500).json({ message: "Internal server error", data: null });
    }
}

export async function getActiveOrganisations(req, res) {
    try {
        const { search, workType } = req.query;
        const filter = { isActive: true };

        if (workType) {
            if (!isValidWorkType(workType)) {
                return res.status(400).json({
                    message: `Invalid workType. Allowed values: ${WORK_TYPE_VALUES.join(", ")}`,
                    data: null,
                });
            }
            filter.workType = workType;
        }

        if (search && typeof search === "string" && search.trim()) {
            const pattern = new RegExp(escapeRegex(search.trim()), "i");
            filter.$or = [
                { name: pattern },
                { industry: pattern },
                { "location.city": pattern },
                { "location.state": pattern },
                { "location.country": pattern },
            ];
        }

        const organisations = await Organisation.find(filter)
            .select(PUBLIC_ORGANISATION_FIELDS)
            .sort({ name: 1 });

        return res.status(200).json({
            message: "Active organisations fetched",
            data: organisations,
        });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
}

export async function getOrganisationById(req, res) {
    try {
        const { id } = req.params;
        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid organisation id", data: null });
        }

        if (req.user.role !== "super_admin" && id !== req.user.organisationId) {
            return res.status(403).json({
                message: "Forbidden: cannot access another organisation",
                data: null,
            });
        }

        const organisation = await Organisation.findById(id);
        if (!organisation) {
            return res.status(404).json({ message: "Organisation not found", data: null });
        }

        return res.status(200).json({
            message: "Organisation fetched",
            data: organisation,
        });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
}

export async function updateOrganisation(req, res) {
    try {
        const { id } = req.params;
        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid organisation id", data: null });
        }

        if (req.user.role !== "super_admin" && id !== req.user.organisationId) {
            return res.status(403).json({
                message: "Forbidden: cannot modify another organisation",
                data: null,
            });
        }

        const { name, description, location, workType, industry, website, email, logo } = req.body;

        if (workType !== undefined && !isValidWorkType(workType)) {
            return res.status(400).json({
                message: `Invalid workType. Allowed values: ${WORK_TYPE_VALUES.join(", ")}`,
                data: null,
            });
        }

        const organisation = await Organisation.findById(id);
        if (!organisation) {
            return res.status(404).json({ message: "Organisation not found", data: null });
        }

        const previousName = organisation.name;

        if (name !== undefined) organisation.name = name;
        if (description !== undefined) organisation.description = description;
        if (industry !== undefined) organisation.industry = industry;
        if (workType !== undefined) organisation.workType = workType;
        if (website !== undefined) organisation.website = website;
        if (email !== undefined) organisation.email = email;
        if (logo !== undefined) organisation.logo = logo;

        if (location !== undefined) {
            if (!location || typeof location !== "object") {
                return res.status(400).json({ message: "Invalid location object", data: null });
            }
            if (location.country !== undefined) organisation.location.country = location.country;
            if (location.state !== undefined) organisation.location.state = location.state;
            if (location.city !== undefined) organisation.location.city = location.city;
            if (location.address !== undefined) organisation.location.address = location.address;
        }

        const updated = await organisation.save();

        if (name !== undefined && updated.name !== previousName) {
            await syncOrganisationName(updated._id, updated.name);
        }

        return res.status(200).json({
            message: "Organisation updated",
            data: updated,
        });
    } catch (e) {
        if (e.name === "ValidationError") {
            return res.status(400).json({ message: e.message, data: null });
        }
        return res.status(500).json({ message: "Internal server error", data: null });
    }
}

export async function updateOrganisationStatus(req, res) {
    try {
        const { id } = req.params;
        const { isActive } = req.body;

        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid organisation id", data: null });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                message: "isActive must be a boolean",
                data: null,
            });
        }

        const updated = await Organisation.findByIdAndUpdate(
            id,
            { isActive },
            { new: true, runValidators: true }
        );

        if (!updated) {
            return res.status(404).json({ message: "Organisation not found", data: null });
        }

        return res.status(200).json({
            message: `Organisation ${updated.isActive ? "activated" : "deactivated"}`,
            data: updated,
        });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
}

/**
 * Public organisation registration from the Login screen:
 * creates the Organisation and its initial org_admin User together.
 */
export async function registerOrganisation(req, res) {
    try {
        const {
            name,
            description,
            location,
            workType,
            industry,
            website,
            email,
            logo,
            admin,
        } = req.body;

        if (!name || !description || !workType || !industry) {
            return res.status(400).json({
                message: "name, description, workType, and industry are required",
                data: null,
            });
        }

        const locationError = validateLocation(location);
        if (locationError) {
            return res.status(400).json({ message: locationError, data: null });
        }

        if (!isValidWorkType(workType)) {
            return res.status(400).json({
                message: `Invalid workType. Allowed values: ${WORK_TYPE_VALUES.join(", ")}`,
                data: null,
            });
        }

        if (!admin || !admin.name || !admin.email || !admin.password) {
            return res.status(400).json({
                message: "admin.name, admin.email, and admin.password are required",
                data: null,
            });
        }

        const existingUser = await User.findOne({ email: admin.email.toLowerCase().trim() });
        if (existingUser) {
            return res.status(400).json({
                message: "Admin email is already registered",
                data: null,
            });
        }

        const orgId = new mongoose.Types.ObjectId();
        const adminId = new mongoose.Types.ObjectId();

        const organisation = await Organisation.create({
            _id: orgId,
            name,
            description,
            location: {
                country: location.country,
                state: location.state,
                city: location.city,
                address: location.address || "",
            },
            workType,
            industry,
            website: website || "",
            email: email || "",
            logo: logo || "",
            createdBy: adminId,
            isActive: true,
        });

        const adminUser = await User.create({
            _id: adminId,
            name: admin.name,
            email: admin.email,
            password: admin.password,
            profileImage: admin.profileImage || "",
            role: "org_admin",
            organisationId: organisation._id,
            organisationName: organisation.name,
        });

        await adminUser.populate("organisationId", "name logo workType industry location isActive");
        const token = generateToken({
            id: adminUser._id,
            email: adminUser.email,
            role: adminUser.role,
            organisationId: organisation._id,
        });

        return res.status(201).json({
            message: "Organisation registered",
            data: {
                organisation,
                user: adminUser,
                accessToken: token,
            },
        });
    } catch (e) {
        if (e.name === "ValidationError") {
            return res.status(400).json({ message: e.message, data: null });
        }
        return res.status(500).json({ message: "Internal server error", data: null });
    }
}
