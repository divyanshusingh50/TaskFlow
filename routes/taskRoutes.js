import express from "express";
import Task from "../models/tasks.js";
import { jwtAUthMiddleware } from "../middleware/authMiddleware.js";
import {
    assertUsersInOrg,
    createNotification,
    findProjectInOrg,
    findTaskInOrg,
    isValidObjectId,
    logActivity,
    orgScope,
    requireRoles,
    stripClientOrgFields,
    taskAccessFilter,
} from "../middleware/orgMiddleware.js";

const router = express.Router();
const ADMIN_ROLES = ["super_admin", "org_admin", "admin"];

const VALID_TASK_STATUSES = ["todo", "inProgress", "Completed"];

router.use(jwtAUthMiddleware);

router.post("/", requireRoles(...ADMIN_ROLES), async (req, res) => {
    try {
        const body = stripClientOrgFields(req.body);
        const { project: projectId, assignedTo } = body;

        if (!projectId) {
            return res.status(400).json({ message: "project is required", data: null });
        }

        const projectCheck = await findProjectInOrg(projectId, req.organisationId);
        if (projectCheck.errorStatus) {
            return res.status(projectCheck.errorStatus).json({
                message: projectCheck.message,
                data: null,
            });
        }

        if (assignedTo) {
            const assigneeCheck = await assertUsersInOrg(assignedTo, req.organisationId);
            if (assigneeCheck.errorStatus) {
                return res.status(assigneeCheck.errorStatus).json({
                    message: assigneeCheck.message,
                    data: null,
                });
            }
        }

        const newTask = new Task({
            ...body,
            project: projectCheck.project._id,
            organisationId: projectCheck.project.organisationId,
            organisationName: projectCheck.project.organisationName || req.organisation.name,
            createdBy: req.user.id,
        });

        const savedTask = await newTask.save();

        await logActivity({
            userId: req.user.id,
            organisationId: projectCheck.project.organisationId,
            projectId: projectCheck.project._id,
            taskId: savedTask._id,
            action: "created",
            entityType: "task",
            description: `Created task "${savedTask.title}"`,
        });

        if (savedTask.assignedTo && savedTask.assignedTo.toString() !== req.user.id) {
            await createNotification({
                recipientId: savedTask.assignedTo,
                senderId: req.user.id,
                organisationId: projectCheck.project.organisationId,
                taskId: savedTask._id,
                projectId: projectCheck.project._id,
                type: "task_assigned",
                message: `${req.user.name} assigned you to "${savedTask.title}"`,
            });
        }

        return res.status(200).json({ message: "Task Created", data: savedTask });
    } catch (e) {
        if (e.name === "ValidationError") {
            return res.status(400).json({ message: e.message, data: null });
        }
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.get("/", async (req, res) => {
    try {
        const filter = taskAccessFilter(req);
        const { project, status, priority, assignedTo, isArchived } = req.query;

        if (project) {
            if (!isValidObjectId(project)) {
                return res.status(400).json({ message: "Invalid project id", data: null });
            }
            filter.project = project;
        }
        if (assignedTo) {
            if (!isValidObjectId(assignedTo)) {
                return res.status(400).json({ message: "Invalid assignedTo id", data: null });
            }
            filter.assignedTo = assignedTo;
        }
        if (status) filter.status = status;
        if (priority) filter.priority = priority;
        if (isArchived !== undefined) filter.isArchived = isArchived === "true";

        const tasks = await Task.find(filter)
            .populate("project", "name color status")
            .populate("createdBy", "name email profileImage")
            .populate("assignedTo", "name email profileImage")
            .sort({ createdAt: -1 });

        return res.status(200).json({ message: "Tasks Fetched", data: tasks });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.get("/:id", async (req, res) => {
    try {
        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid task id", data: null });
        }

        const task = await Task.findOne(
            taskAccessFilter(req, { _id: req.params.id })
        );
        if (!task) {
            return res.status(404).json({ message: "Task not found", data: null });
        }

        await task.populate("project", "name color status");
        await task.populate("createdBy", "name email profileImage");
        await task.populate("assignedTo", "name email profileImage");

        return res.status(200).json({ message: "Task fethched", data: task });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.put("/:id", requireRoles(...ADMIN_ROLES), async (req, res) => {
    try {
        const { errorStatus, message, task } = await findTaskInOrg(
            req.params.id,
            req.organisationId
        );
        if (errorStatus) {
            return res.status(errorStatus).json({ message, data: null });
        }

        const cleanBody = stripClientOrgFields(req.body);
        delete cleanBody.createdBy;

        if (cleanBody.project) {
            const projectCheck = await findProjectInOrg(cleanBody.project, req.organisationId);
            if (projectCheck.errorStatus) {
                return res.status(projectCheck.errorStatus).json({
                    message: projectCheck.message,
                    data: null,
                });
            }
        }

        if (cleanBody.assignedTo) {
            const assigneeCheck = await assertUsersInOrg(
                cleanBody.assignedTo,
                req.organisationId
            );
            if (assigneeCheck.errorStatus) {
                return res.status(assigneeCheck.errorStatus).json({
                    message: assigneeCheck.message,
                    data: null,
                });
            }
        }

        Object.assign(task, cleanBody);
        const updatedTask = await task.save();

        await logActivity({
            userId: req.user.id,
            organisationId: req.organisationId,
            projectId: updatedTask.project,
            taskId: updatedTask._id,
            action: "updated",
            entityType: "task",
            description: `Updated task "${updatedTask.title}"`,
        });

        return res.status(200).json({ message: "task updated", data: updatedTask });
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
            return res.status(400).json({ message: "Invalid task id", data: null });
        }

        const task = await Task.findOneAndDelete(orgScope(req, { _id: id }));
        if (!task) {
            return res.status(404).json({ message: "Not found", data: null });
        }

        await logActivity({
            userId: req.user.id,
            organisationId: req.organisationId,
            projectId: task.project,
            taskId: task._id,
            action: "deleted",
            entityType: "task",
            description: `Deleted task "${task.title}"`,
        });

        return res.status(200).json({ message: "task deleted", data: task });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.patch("/:id/status", async (req, res) => {
    try {
        const { status } = req.body;
        if (!status || !VALID_TASK_STATUSES.includes(status)) {
            return res.status(400).json({
                message: `Invalid status. Allowed values: ${VALID_TASK_STATUSES.join(", ")}`,
                data: null,
            });
        }

        if (!isValidObjectId(req.params.id)) {
            return res.status(400).json({ message: "Invalid task id", data: null });
        }

        const task = await Task.findOne(
            taskAccessFilter(req, { _id: req.params.id })
        );
        if (!task) {
            return res.status(404).json({ message: "Task not found", data: null });
        }

        const previousStatus = task.status;
        task.status = status;
        const updatedTask = await task.save();

        await logActivity({
            userId: req.user.id,
            organisationId: req.organisationId,
            projectId: updatedTask.project,
            taskId: updatedTask._id,
            action: status === "Completed" ? "completed" : "status_changed",
            entityType: "task",
            description: `Changed task "${updatedTask.title}" status from ${previousStatus} to ${status}`,
            metadata: { previousStatus, newStatus: status },
        });

        return res.status(200).json({ message: "Task status updated", data: updatedTask });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.patch("/:id/assign", requireRoles(...ADMIN_ROLES), async (req, res) => {
    try {
        const assignedTo = req.body.assignedTo ?? req.body.userId ?? null;

        const { errorStatus, message, task } = await findTaskInOrg(
            req.params.id,
            req.organisationId
        );
        if (errorStatus) {
            return res.status(errorStatus).json({ message, data: null });
        }

        let assigneeName = "Unassigned";
        if (assignedTo !== null) {
            const assigneeCheck = await assertUsersInOrg(assignedTo, req.organisationId);
            if (assigneeCheck.errorStatus) {
                return res.status(assigneeCheck.errorStatus).json({
                    message: assigneeCheck.message,
                    data: null,
                });
            }
            assigneeName = assigneeCheck.users[0].name;
        }

        task.assignedTo = assignedTo;
        const updatedTask = await task.save();

        await logActivity({
            userId: req.user.id,
            organisationId: req.organisationId,
            projectId: updatedTask.project,
            taskId: updatedTask._id,
            action: "assigned",
            entityType: "task",
            description:
                assignedTo === null
                    ? `Unassigned task "${updatedTask.title}"`
                    : `Assigned task "${updatedTask.title}" to ${assigneeName}`,
            metadata: { assignedTo },
        });

        if (assignedTo && assignedTo.toString() !== req.user.id) {
            await createNotification({
                recipientId: assignedTo,
                senderId: req.user.id,
                organisationId: req.organisationId,
                taskId: updatedTask._id,
                projectId: updatedTask.project,
                type: "task_assigned",
                message: `${req.user.name} assigned you to "${updatedTask.title}"`,
            });
        }

        return res.status(200).json({ message: "Task assigned", data: updatedTask });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

export default router;
