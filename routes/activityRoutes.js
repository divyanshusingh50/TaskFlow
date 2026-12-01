import express from "express";
import Activity from "../models/activity.js";
import { jwtAUthMiddleware } from "../middleware/authMiddleware.js";
import {
    assertUsersInOrg,
    findProjectInOrg,
    findTaskInOrg,
    orgScope,
} from "../middleware/orgMiddleware.js";

const router = express.Router();

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

router.use(jwtAUthMiddleware);

async function fetchActivities(filter, query = {}) {
    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(query.limit, 10) || DEFAULT_LIMIT));
    const skip = (page - 1) * limit;

    const [activities, total] = await Promise.all([
        Activity.find(filter)
            .populate("user", "name email profileImage")
            .populate("project", "name color status")
            .populate("task", "title status")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit),
        Activity.countDocuments(filter),
    ]);

    return {
        data: activities,
        pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit),
        },
    };
}

// Create an activity entry within the authenticated user's organisation
router.post("/", async (req, res) => {
    try {
        const { project, task, action, entityType, description, metadata } = req.body;

        if (!action || !description) {
            return res.status(400).json({
                message: "action and description are required",
                data: null,
            });
        }

        if (project) {
            const projectCheck = await findProjectInOrg(project, req.organisationId);
            if (projectCheck.errorStatus) {
                return res.status(projectCheck.errorStatus).json({
                    message: projectCheck.message,
                    data: null,
                });
            }
        }

        if (task) {
            const taskCheck = await findTaskInOrg(task, req.organisationId);
            if (taskCheck.errorStatus) {
                return res.status(taskCheck.errorStatus).json({
                    message: taskCheck.message,
                    data: null,
                });
            }
        }

        const newActivity = new Activity({
            user: req.user.id,
            userId: req.user.id,
            organisationId: req.organisationId,
            project: project || null,
            task: task || null,
            action,
            entityType,
            description,
            metadata,
        });

        const savedActivity = await newActivity.save();
        return res.status(201).json({ message: "Activity logged", data: savedActivity });
    } catch (e) {
        if (e.name === "ValidationError") {
            return res.status(400).json({ message: e.message, data: null });
        }
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

// Get activity history strictly scoped to the authenticated user's organisation
router.get("/", async (req, res) => {
    try {
        const userId = req.query.userId || req.query.user;
        const projectId = req.query.projectId || req.query.project;
        const taskId = req.query.taskId || req.query.task;
        const { action, entityType } = req.query;

        if (userId) {
            const userCheck = await assertUsersInOrg(userId, req.organisationId);
            if (userCheck.errorStatus) {
                return res.status(userCheck.errorStatus).json({
                    message: userCheck.message,
                    data: null,
                });
            }
        }

        if (projectId) {
            const projectCheck = await findProjectInOrg(projectId, req.organisationId);
            if (projectCheck.errorStatus) {
                return res.status(projectCheck.errorStatus).json({
                    message: projectCheck.message,
                    data: null,
                });
            }
        }

        if (taskId) {
            const taskCheck = await findTaskInOrg(taskId, req.organisationId);
            if (taskCheck.errorStatus) {
                return res.status(taskCheck.errorStatus).json({
                    message: taskCheck.message,
                    data: null,
                });
            }
        }

        const filter = orgScope(req);
        if (userId) filter.user = userId;
        if (projectId) filter.project = projectId;
        if (taskId) filter.task = taskId;
        if (action) filter.action = action;
        if (entityType) filter.entityType = entityType;

        const result = await fetchActivities(filter, req.query);
        return res.status(200).json({
            message: "Activity history fetched",
            ...result,
        });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.get("/project/:projectId", async (req, res) => {
    try {
        const projectCheck = await findProjectInOrg(
            req.params.projectId,
            req.organisationId
        );
        if (projectCheck.errorStatus) {
            return res.status(projectCheck.errorStatus).json({
                message: projectCheck.message,
                data: null,
            });
        }

        const result = await fetchActivities(
            orgScope(req, { project: projectCheck.project._id }),
            req.query
        );
        return res.status(200).json({
            message: "Project activity fetched",
            ...result,
        });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.get("/task/:taskId", async (req, res) => {
    try {
        const taskCheck = await findTaskInOrg(req.params.taskId, req.organisationId);
        if (taskCheck.errorStatus) {
            return res.status(taskCheck.errorStatus).json({
                message: taskCheck.message,
                data: null,
            });
        }

        const result = await fetchActivities(
            orgScope(req, { task: taskCheck.task._id }),
            req.query
        );
        return res.status(200).json({
            message: "Task activity fetched",
            ...result,
        });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

export default router;
