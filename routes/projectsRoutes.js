import express from "express";
import Project from "../models/projects.js";
import { jwtAUthMiddleware } from "../middleware/authMiddleware.js";
import {
    assertUsersInOrg,
    createNotification,
    findProjectInOrg,
    isValidObjectId,
    logActivity,
    orgScope,
    projectAccessFilter,
    requireRoles,
    stripClientOrgFields,
} from "../middleware/orgMiddleware.js";

const router = express.Router();
const ADMIN_ROLES = ["super_admin", "org_admin", "admin"];

router.use(jwtAUthMiddleware);

router.post("/", requireRoles(...ADMIN_ROLES), async (req, res) => {
    try {
        const body = stripClientOrgFields(req.body);
        const ownerId = body.owner || req.user.id;
        const memberIds = Array.isArray(body.members) ? body.members : [];

        const ownerCheck = await assertUsersInOrg(ownerId, req.organisationId);
        if (ownerCheck.errorStatus) {
            return res.status(ownerCheck.errorStatus).json({
                message: ownerCheck.message,
                data: null,
            });
        }

        if (memberIds.length > 0) {
            const memberCheck = await assertUsersInOrg(memberIds, req.organisationId);
            if (memberCheck.errorStatus) {
                return res.status(memberCheck.errorStatus).json({
                    message: memberCheck.message,
                    data: null,
                });
            }
        }

        const newProject = new Project({
            ...body,
            owner: ownerId,
            members: memberIds,
            organisationId: req.organisationId,
            organisationName: req.organisation.name,
        });

        const savedProject = await newProject.save();

        await logActivity({
            userId: req.user.id,
            organisationId: req.organisationId,
            projectId: savedProject._id,
            action: "created",
            entityType: "project",
            description: `Created project "${savedProject.name}"`,
        });

        return res.status(200).json({ message: "Project Saved", data: savedProject });
    } catch (e) {
        if (e.name === "ValidationError") {
            return res.status(400).json({ message: e.message, data: null });
        }
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.get("/", async (req, res) => {
    try {
        const projects = await Project.find(projectAccessFilter(req))
            .populate("owner", "name email profileImage")
            .populate("members", "name email profileImage")
            .sort({ createdAt: -1 });

        return res.status(200).json({ message: "Projects List", data: projects });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.get("/:id", async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid project id", data: null });
        }

        const project = await Project.findOne(
            projectAccessFilter(req, { _id: req.params.id })
        );
        if (!project) {
            return res.status(404).json({ message: "Project not found", data: null });
        }

        await project.populate("owner", "name email profileImage");
        await project.populate("members", "name email profileImage");

        return res.status(200).json({ message: "Project fethched", data: project });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.put("/:id", requireRoles(...ADMIN_ROLES), async (req, res) => {
    try {
        const { errorStatus, message } = await findProjectInOrg(
            req.params.id,
            req.organisationId
        );
        if (errorStatus) {
            return res.status(errorStatus).json({ message, data: null });
        }

        const cleanBody = stripClientOrgFields(req.body);
        if (cleanBody.owner) {
            const ownerCheck = await assertUsersInOrg(cleanBody.owner, req.organisationId);
            if (ownerCheck.errorStatus) {
                return res.status(ownerCheck.errorStatus).json({
                    message: ownerCheck.message,
                    data: null,
                });
            }
        }
        if (Array.isArray(cleanBody.members) && cleanBody.members.length > 0) {
            const memberCheck = await assertUsersInOrg(cleanBody.members, req.organisationId);
            if (memberCheck.errorStatus) {
                return res.status(memberCheck.errorStatus).json({
                    message: memberCheck.message,
                    data: null,
                });
            }
        }

        const updatedProject = await Project.findOneAndUpdate(
            orgScope(req, { _id: req.params.id }),
            cleanBody,
            { new: true, runValidators: true }
        );

        await logActivity({
            userId: req.user.id,
            organisationId: req.organisationId,
            projectId: updatedProject._id,
            action: "updated",
            entityType: "project",
            description: `Updated project "${updatedProject.name}"`,
        });

        return res.status(200).json({ message: "Project updated", data: updatedProject });
    } catch (e) {
        if (e.name === "ValidationError") {
            return res.status(400).json({ message: e.message, data: null });
        }
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.delete("/:id", requireRoles(...ADMIN_ROLES), async (req, res) => {
    try {
        const { id } = req.params;
        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid project id", data: null });
        }

        const project = await Project.findOneAndDelete(orgScope(req, { _id: id }));
        if (!project) {
            return res.status(404).json({ message: "Not found", data: null });
        }

        await logActivity({
            userId: req.user.id,
            organisationId: req.organisationId,
            projectId: project._id,
            action: "deleted",
            entityType: "project",
            description: `Deleted project "${project.name}"`,
        });

        return res.status(200).json({ message: "Project deleted", data: project });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.post("/:id/members", requireRoles(...ADMIN_ROLES), async (req, res) => {
    try {
        const { id } = req.params;
        const userId = req.body.userId || req.body.memberId;

        if (!userId) {
            return res.status(400).json({ message: "userId is required", data: null });
        }

        const { errorStatus, message, project } = await findProjectInOrg(id, req.organisationId);
        if (errorStatus) {
            return res.status(errorStatus).json({ message, data: null });
        }

        const userCheck = await assertUsersInOrg(userId, req.organisationId);
        if (userCheck.errorStatus) {
            return res.status(userCheck.errorStatus).json({
                message: userCheck.message,
                data: null,
            });
        }

        if (project.owner.toString() === userId.toString()) {
            return res.status(400).json({
                message: "User is already the project owner",
                data: null,
            });
        }

        if (project.members.some((memberId) => memberId.toString() === userId.toString())) {
            return res.status(400).json({
                message: "User is already a member of this project",
                data: null,
            });
        }

        project.members.push(userId);
        const updatedProject = await project.save();

        await logActivity({
            userId: req.user.id,
            organisationId: req.organisationId,
            projectId: updatedProject._id,
            action: "member_added",
            entityType: "member",
            description: `Added member ${userCheck.users[0].name} to "${updatedProject.name}"`,
            metadata: { memberId: userId },
        });

        await createNotification({
            recipientId: userId,
            senderId: req.user.id,
            organisationId: req.organisationId,
            projectId: updatedProject._id,
            type: "project_member_added",
            message: `${req.user.name} added you to project "${updatedProject.name}"`,
        });

        return res.status(200).json({ message: "Member added", data: updatedProject });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.delete("/:id/members/:userId", requireRoles(...ADMIN_ROLES), async (req, res) => {
    try {
        const { id, userId } = req.params;

        if (!isValidObjectId(userId)) {
            return res.status(400).json({ message: "Invalid userId", data: null });
        }

        const { errorStatus, message, project } = await findProjectInOrg(id, req.organisationId);
        if (errorStatus) {
            return res.status(errorStatus).json({ message, data: null });
        }

        if (project.owner.toString() === userId) {
            return res.status(400).json({ message: "Cannot remove project owner", data: null });
        }

        const isMember = project.members.some((memberId) => memberId.toString() === userId);
        if (!isMember) {
            return res.status(404).json({ message: "Member not found in project", data: null });
        }

        project.members = project.members.filter((memberId) => memberId.toString() !== userId);
        const updatedProject = await project.save();

        await logActivity({
            userId: req.user.id,
            organisationId: req.organisationId,
            projectId: updatedProject._id,
            action: "member_removed",
            entityType: "member",
            description: `Removed member from "${updatedProject.name}"`,
            metadata: { memberId: userId },
        });

        await createNotification({
            recipientId: userId,
            senderId: req.user.id,
            organisationId: req.organisationId,
            projectId: updatedProject._id,
            type: "project_member_removed",
            message: `You were removed from project "${updatedProject.name}"`,
        });

        return res.status(200).json({ message: "Member removed", data: updatedProject });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

export default router;
