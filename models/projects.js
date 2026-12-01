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

projectsSchema.index({ organisationId: 1, status: 1 });
projectsSchema.index({ organisationId: 1, owner: 1 });
projectsSchema.index({ organisationId: 1, members: 1 });

const Projects = mongoose.models.Projects || mongoose.model("Projects", projectsSchema);

export default Projects;
