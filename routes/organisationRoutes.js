import express from "express";
import { jwtAUthMiddleware } from "../middleware/authMiddleware.js";
import { requireRoles } from "../middleware/orgMiddleware.js";
import {
    createOrganisation,
    getActiveOrganisations,
    getOrganisationById,
    registerOrganisation,
    updateOrganisation,
    updateOrganisationStatus,
} from "../controllers/organisationController.js";

const router = express.Router();

// Public endpoints for registration / login-page organisation onboarding
router.get("/", getActiveOrganisations);
router.post("/register", registerOrganisation);

// Protected organisation management & details
router.post("/", jwtAUthMiddleware, requireRoles("super_admin"), createOrganisation);
router.get("/:id", jwtAUthMiddleware, getOrganisationById);
router.put(
    "/:id",
    jwtAUthMiddleware,
    requireRoles("super_admin", "org_admin", "admin"),
    updateOrganisation
);
router.patch(
    "/:id/status",
    jwtAUthMiddleware,
    requireRoles("super_admin"),
    updateOrganisationStatus
);

export default router;
