import express from "express";
import mongoose from "mongoose";
import Activity from "../models/activity.js";

const router = express.Router();

const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/**
 * Queries paginated activity records sorted newest-first with populated refs.
 */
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

// Create an activity entry
router.post("/", async (req, res) => {
    try {
        const { user, project, task, action, entityType, description, metadata } = req.body;

        if (!user || !action || !description) {
            return res.status(400).json({ message: "user, action, and description are required", data: null });
        }

        if (!mongoose.Types.ObjectId.isValid(user)) {
            return res.status(400).json({ message: "Invalid user id", data: null });
        }

        if (project && !mongoose.Types.ObjectId.isValid(project)) {
            return res.status(400).json({ message: "Invalid project id", data: null });
        }

        if (task && !mongoose.Types.ObjectId.isValid(task)) {
            return res.status(400).json({ message: "Invalid task id", data: null });
        }

        const newActivity = new Activity({
            user,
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
        console.log(e);
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

// Get activity history (supports filtering by userId, projectId, taskId, action, entityType)
router.get("/", async (req, res) => {
    try {
        const userId = req.query.userId || req.query.user;
        const projectId = req.query.projectId || req.query.project;
        const taskId = req.query.taskId || req.query.task;
        const { action, entityType } = req.query;

        const idChecks = [
            ["userId", userId],
            ["projectId", projectId],
            ["taskId", taskId],
        ];
        for (const [label, value] of idChecks) {
            if (value && !mongoose.Types.ObjectId.isValid(value)) {
                return res.status(400).json({ message: `Invalid ${label}`, data: null });
            }
        }

        const filter = {};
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
        console.log(e);
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

// Get activity history for a specific project
router.get("/project/:projectId", async (req, res) => {
    try {
        const { projectId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(projectId)) {
            return res.status(400).json({ message: "Invalid projectId", data: null });
        }

        const result = await fetchActivities({ project: projectId }, req.query);
        return res.status(200).json({
            message: "Project activity fetched",
            ...result,
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

// Get activity history for a specific task
router.get("/task/:taskId", async (req, res) => {
    try {
        const { taskId } = req.params;
        if (!mongoose.Types.ObjectId.isValid(taskId)) {
            return res.status(400).json({ message: "Invalid taskId", data: null });
        }

        const result = await fetchActivities({ task: taskId }, req.query);
        return res.status(200).json({
            message: "Task activity fetched",
            ...result,
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

export default router;
