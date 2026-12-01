import mongoose from "mongoose";

const activitySchema = new mongoose.Schema(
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

activitySchema.index({ organisationId: 1, createdAt: -1 });
activitySchema.index({ organisationId: 1, project: 1, createdAt: -1 });
activitySchema.index({ organisationId: 1, user: 1, createdAt: -1 });
activitySchema.index({ organisationId: 1, task: 1, createdAt: -1 });

activitySchema.pre("validate", function () {
    if (!this.user && this.userId) {
        this.user = this.userId;
    }
    if (!this.userId && this.user) {
        this.userId = this.user;
    }
});

const Activity = mongoose.models.Activity || mongoose.model("Activity", activitySchema);

export default Activity;
