import mongoose from "mongoose";
import bcrypt from "bcrypt";

const usersSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
        },
        password: {
            type: String,
            required: true,
        },
        profileImage: {
            type: String,
            default: "",
        },
        role: {
            type: String,
            required: true,
            enum: ["user", "org_admin", "admin", "super_admin"],
            default: "user",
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
        isActive: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
    }
);

usersSchema.index({ organisationId: 1, isActive: 1 });
usersSchema.index({ organisationId: 1, name: 1 });

usersSchema.pre("save", async function () {
    const person = this;

    if (!person.isModified("password")) return;

    const salt = await bcrypt.genSalt(10);
    person.password = await bcrypt.hash(person.password, salt);
});

usersSchema.methods.comparePasswords = async function (candidatePassword) {
    return bcrypt.compare(candidatePassword, this.password);
};

usersSchema.methods.toJSON = function () {
    const obj = this.toObject();
    delete obj.password;
    return obj;
};

const Users = mongoose.models.Users || mongoose.model("Users", usersSchema);

export default Users;
