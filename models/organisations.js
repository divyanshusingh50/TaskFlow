import mongoose from "mongoose";
import { WORK_TYPE_VALUES } from "../constants/workTypes.js";

const locationSchema = new mongoose.Schema(
    {
        country: {
            type: String,
            required: true,
            trim: true,
        },
        state: {
            type: String,
            required: true,
            trim: true,
        },
        city: {
            type: String,
            required: true,
            trim: true,
        },
        address: {
            type: String,
            default: "",
            trim: true,
        },
    },
    { _id: false }
);

const organisationSchema = new mongoose.Schema(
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
        location: {
            type: locationSchema,
            required: true,
        },
        workType: {
            type: String,
            enum: WORK_TYPE_VALUES,
            required: true,
        },
        industry: {
            type: String,
            required: true,
            trim: true,
        },
        website: {
            type: String,
            default: "",
            trim: true,
        },
        email: {
            type: String,
            default: "",
            lowercase: true,
            trim: true,
        },
        logo: {
            type: String,
            default: "",
            trim: true,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Users",
            required: true,
        },
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

organisationSchema.index({ isActive: 1, name: 1 });
organisationSchema.index({ workType: 1 });

export const PUBLIC_ORGANISATION_FIELDS =
    "_id name description location.country location.state location.city workType industry logo";

const Organisation =
    mongoose.models.Organisation || mongoose.model("Organisation", organisationSchema);

export default Organisation;
