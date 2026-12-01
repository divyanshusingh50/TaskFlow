import mongoose from "mongoose";

const activityLogSchema = new mongoose.Schema(
    {
        user: {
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
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Projects",
            default: null,
        },
        task: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            default: null,
        },
        action: {
            type: String,
            enum: [
                "created",
                "updated",
                "deleted",
                "completed",
                "assigned",
                "status_changed",
                "commented",
                "member_added",
                "member_removed",
            ],
            required: true,
        },
        entityType: {
            type: String,
            enum: ["project", "task", "comment", "member"],
        },
        description: {
            type: String,
            required: true,
            trim: true,
        },
        metadata: {
            type: mongoose.Schema.Types.Mixed,
            default: {},
        },
    },
    {
        timestamps: true,
    }
);

activityLogSchema.index({ organisationId: 1, createdAt: -1 });
activityLogSchema.index({ organisationId: 1, project: 1, createdAt: -1 });
activityLogSchema.index({ organisationId: 1, user: 1, createdAt: -1 });
activityLogSchema.index({ organisationId: 1, task: 1, createdAt: -1 });

activityLogSchema.pre("validate", function () {
    if (!this.user && this.userId) {
        this.user = this.userId;
    }
    if (!this.userId && this.user) {
        this.userId = this.user;
    }
});

const ActivityLog =
    mongoose.models.ActivityLog || mongoose.model("ActivityLog", activityLogSchema);

export default ActivityLog;
