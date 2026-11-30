import mongoose from "mongoose";

const projectsSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            required: true,
            trim: true,
        },
        owner: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Users",
            required: true,
        },
        members: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Users",
            },
        ],
        color: {
            type: String,
            default: "#3B82F6",
            trim: true,
        },
        status: {
            type: String,
            enum: ["active", "archived"],
            default: "active",
        },
    },
    {
        timestamps: true,
    }
);

projectsSchema.index({ owner: 1 });
projectsSchema.index({ members: 1 });

const Projects = mongoose.model("Projects", projectsSchema);

export default Projects;
