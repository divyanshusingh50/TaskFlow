import express from "express";
import Notification from "../models/notifications.js";
import { jwtAUthMiddleware } from "../middleware/authMiddleware.js";
import { isValidObjectId } from "../middleware/orgMiddleware.js";

const router = express.Router();

router.use(jwtAUthMiddleware);

function notificationOwnerFilter(req, extra = {}) {
    return {
        ...extra,
        recipient: req.user.id,
        organisationId: req.organisationId,
    };
}

// Get all notifications for the authenticated user within their organisation
router.get("/", async (req, res) => {
    try {
        const filter = notificationOwnerFilter(req);
        if (req.query.isRead !== undefined) {
            filter.isRead = req.query.isRead === "true";
        }

        const notifications = await Notification.find(filter)
            .populate("sender", "name email profileImage")
            .populate("project", "name color")
            .populate("task", "title status")
            .sort({ createdAt: -1 });

        return res.status(200).json({ message: "Notifications fetched", data: notifications });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

async function markAsReadHandler(req, res) {
    try {
        const { id } = req.params;
        if (!isValidObjectId(id)) {
            return res.status(400).json({ message: "Invalid notification id", data: null });
        }

        const notification = await Notification.findOne(
            notificationOwnerFilter(req, { _id: id })
        );
        if (!notification) {
            return res.status(404).json({ message: "Notification not found", data: null });
        }

        notification.isRead = true;
        notification.readAt = new Date();
        const updatedNotification = await notification.save();

        return res.status(200).json({
            message: "Notification marked as read",
            data: updatedNotification,
        });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
}

router.patch("/:id/read", markAsReadHandler);
router.put("/:id/read", markAsReadHandler);

async function markAllReadHandler(req, res) {
    try {
        const result = await Notification.updateMany(
            notificationOwnerFilter(req, { isRead: false }),
            { $set: { isRead: true, readAt: new Date() } }
        );

        return res.status(200).json({
            message: `${result.modifiedCount} notifications marked as read`,
            data: { updatedCount: result.modifiedCount },
        });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
}

router.patch("/mark-all-read", markAllReadHandler);
router.put("/mark-all-read", markAllReadHandler);

router.get("/unreadcount", async (req, res) => {
    try {
        const [unreadCount, totalCount] = await Promise.all([
            Notification.countDocuments(notificationOwnerFilter(req, { isRead: false })),
            Notification.countDocuments(notificationOwnerFilter(req)),
        ]);

        return res.status(200).json({
            message: "Unread notification count fetched",
            data: { unreadCount, totalCount },
        });
    } catch (e) {
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

export default router;
