import mongoose from "mongoose";

const taskSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            required: true,
            trim: true,
        },
        project: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Projects",
            required: true,
        },
        organisationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Organisation",
            required: true,
        },
        organisationName: {
            type: String,
            default: "",
            trim: true,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Users",
            required: true,
        },
        assignedTo: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Users",
            default: null,
        },
        status: {
            type: String,
            enum: ["todo", "inProgress", "Completed"],
            default: "todo",
        },
        priority: {
            type: String,
            enum: ["low", "medium", "high"],
            default: "medium",
        },
        dueDate: {
            type: Date,
            default: null,
        },
        completedAt: {
            type: Date,
            default: null,
        },
        tags: {
            type: [String],
            default: [],
        },
        isArchived: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

taskSchema.index({ organisationId: 1, project: 1, status: 1 });
taskSchema.index({ organisationId: 1, assignedTo: 1, status: 1 });
taskSchema.index({ organisationId: 1, createdBy: 1 });
taskSchema.index({ organisationId: 1, dueDate: 1 });

taskSchema.pre("save", function () {
    if (this.isModified("status")) {
        this.completedAt = this.status === "Completed" ? new Date() : null;
    }
});

const Task = mongoose.models.Task || mongoose.model("Task", taskSchema);
export default Task;
