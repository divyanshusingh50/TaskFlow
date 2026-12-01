import mongoose from "mongoose";

const commentsSchema = new mongoose.Schema(
    {
        task: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            required: true,
        },
        organisationId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Organisation",
            required: true,
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Users",
            required: true,
        },
        message: {
            type: String,
            required: true,
            trim: true,
        },
        isEdited: {
            type: Boolean,
            default: false,
        },
    },
    {
        timestamps: true,
    }
);

commentsSchema.index({ organisationId: 1, task: 1, createdAt: -1 });

const Comment = mongoose.models.Comments || mongoose.model("Comments", commentsSchema);

export default Comment;
