import express from "express";
import Notification from "../models/notifications.js";
import mongoose from "mongoose";

const router = express.Router();

// Get all notifications for a user
router.get('/', async (req, res) => {
    try {
        const { recipientId } = req.query;

        if (!recipientId) {
            return res.status(400).json({ message: "recipientId is required", data: null });
        }

        if (!mongoose.Types.ObjectId.isValid(recipientId)) {
            return res.status(400).json({ message: "Invalid recipientId", data: null });
        }

        const notifications = await Notification.find({ recipient: recipientId })
            .populate('sender', 'name email')
            .populate('project', 'name')
            .populate('task', 'title')
            .sort({ createdAt: -1 });

        return res.status(200).json({ message: "Notifications fetched", data: notifications });
    } catch (e) {
        console.log(e);
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

// Mark notification as read
router.put('/:id/read', async (req, res) => {
    try {
        const { id } = req.params;
        const { recipientId } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid notification id", data: null });
        }

        const notification = await Notification.findById(id);
        if (!notification) {
            return res.status(404).json({ message: "Notification not found", data: null });
        }

        if (recipientId && notification.recipient.toString() !== recipientId) {
            return res.status(403).json({ message: "Unauthorized", data: null });
        }

        notification.isRead = true;
        notification.readAt = Date.now();
        const updatedNotification = await notification.save();

        return res.status(200).json({ message: "Notification marked as read", data: updatedNotification });
    } catch (e) {
        console.log(e);
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

// Mark all notifications as read for a user
router.put('/mark-all-read', async (req, res) => {
    try {
        const { recipientId } = req.body;

        if (!recipientId) {
            return res.status(400).json({ message: "recipientId is required", data: null });
        }

        if (!mongoose.Types.ObjectId.isValid(recipientId)) {
            return res.status(400).json({ message: "Invalid recipientId", data: null });
        }

        const result = await Notification.updateMany(
            { recipient: recipientId, isRead: false },
            { $set: { isRead: true, readAt: Date.now() } }
        );

        return res.status(200).json({
            message: `${result.modifiedCount} notifications marked as read`,
            data: { updatedCount: result.modifiedCount }
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

// Get unread notification count
router.get('/unreadcount', async (req, res) => {
    try {
        const { recipientId } = req.query;

        if (!recipientId) {
            return res.status(400).json({ message: "recipientId is required", data: null });
        }

        if (!mongoose.Types.ObjectId.isValid(recipientId)) {
            return res.status(400).json({ message: "Invalid recipientId", data: null });
        }

        const count = await Notification.countDocuments({
            recipient: recipientId,
            isRead: false
        });

        return res.status(200).json({
            message: "Unread notification count fetched",
            data: {
                unreadCount: count,
                totalCount: await Notification.countDocuments({ recipient: recipientId })
            }
        });
    } catch (e) {
        console.log(e);
        return res.status(500).json({ message: "Internal server error", data: null });
    }
});

export default router;