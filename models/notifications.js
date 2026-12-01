import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
    {
        recipient: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Users",
            required: true,
        },
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Users",
            default: null,
        },
        organisationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Organisation",
            required: true,
        },
        sender: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Users",
            default: null,
        },
        task: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            default: null,
        },
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Projects",
            default: null,
        },
        type: {
            type: String,
            enum: [
                "task_assigned",
                "task_updated",
                "task_completed",
                "comment_added",
                "project_member_added",
                "project_member_removed",
            ],
            required: true,
        },
        message: {
            type: String,
            required: true,
            trim: true,
        },
        isRead: {
            type: Boolean,
            default: false,
        },
        readAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
    }
);

notificationSchema.index({ organisationId: 1, recipient: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ organisationId: 1, userId: 1, isRead: 1, createdAt: -1 });

notificationSchema.pre("validate", function () {
    if (!this.recipient && this.userId) {
        this.recipient = this.userId;
    }
    if (!this.userId && this.recipient) {
        this.userId = this.recipient;
    }
});

const Notification =
    mongoose.models.Notification || mongoose.model("Notification", notificationSchema);

export default Notification;
