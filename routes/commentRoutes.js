import express from "express";
import Comment from "../models/comments.js";
import { jwtAUthMiddleware } from "../middleware/authMiddleware.js";
import {
    createNotification,
    findTaskInOrg,
    logActivity,
} from "../middleware/orgMiddleware.js";

const router = express.Router();

router.use(jwtAUthMiddleware);

router.post("/:id/comments", async (req, res) => {
    try {
        const { message } = req.body;
        if (!message || typeof message !== "string" || !message.trim()) {
            return res.status(400).json({ message: "message is required", data: null });
        }

        const taskCheck = await findTaskInOrg(req.params.id, req.organisationId);
        if (taskCheck.errorStatus) {
            return res.status(taskCheck.errorStatus).json({
                message: taskCheck.message,
                data: null,
            });
        }

        const task = taskCheck.task;
        const newComment = new Comment({
            task: task._id,
            organisationId: task.organisationId,
            user: req.user.id,
            message: message.trim(),
        });

        const savedComment = await newComment.save();
        await savedComment.populate("user", "name email profileImage");

        await logActivity({
            userId: req.user.id,
            organisationId: task.organisationId,
            projectId: task.project,
            taskId: task._id,
            action: "commented",
            entityType: "comment",
            description: `Commented on task "${task.title}"`,
        });

        const notifyUserId =
            task.assignedTo && task.assignedTo.toString() !== req.user.id
                ? task.assignedTo
                : task.createdBy && task.createdBy.toString() !== req.user.id
                  ? task.createdBy
                  : null;

        if (notifyUserId) {
            await createNotification({
                recipientId: notifyUserId,
                senderId: req.user.id,
                organisationId: task.organisationId,
                taskId: task._id,
                projectId: task.project,
                type: "comment_added",
                message: `${req.user.name} commented on "${task.title}"`,
            });
        }

        return res.status(200).json({ message: "Comment Created", data: savedComment });
    } catch (e) {
        if (e.name === "ValidationError") {
            return res.status(400).json({ message: e.message, data: null });
        }
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

router.get("/:id/comments", async (req, res) => {
    try {
        const taskCheck = await findTaskInOrg(req.params.id, req.organisationId);
        if (taskCheck.errorStatus) {
            return res.status(taskCheck.errorStatus).json({
                message: taskCheck.message,
                data: null,
            });
        }

        const comments = await Comment.find({
            task: taskCheck.task._id,
            organisationId: req.organisationId,
        })
            .populate("user", "name email profileImage")
            .sort({ createdAt: -1 });

        return res.status(200).json({ message: "Comments Fetched", data: comments });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

export default router;
