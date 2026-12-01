import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Users",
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

activitySchema.index({ project: 1, createdAt: -1 });
activitySchema.index({ user: 1, createdAt: -1 });
activitySchema.index({ task: 1, createdAt: -1 });

const Activity = mongoose.models.Activity || mongoose.model("Activity", activitySchema);

export default Activity;
