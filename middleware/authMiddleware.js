import jwt from "jsonwebtoken";
import User from "../models/users.js";
import Organisation from "../models/organisations.js";

function getJwtSecret() {
    return process.env.JWT_SECRET || "12345";
}

export const generateToken = (userData) => {
    const payload = {
        id: (userData.id || userData._id).toString(),
        email: userData.email,
        role: userData.role || "user",
        organisationId: userData.organisationId ? userData.organisationId.toString() : null,
    };
    return jwt.sign(payload, getJwtSecret(), { expiresIn: "7d" });
};

export const jwtAUthMiddleware = async (req, res, next) => {
    const authorization = req.headers.authorization;
    if (!authorization || !authorization.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Token not found", data: null });
    }

    const token = authorization.split(" ")[1];
    if (!token) {
        return res.status(401).json({ message: "Unauthorized", data: null });
    }

    try {
        const decoded = jwt.verify(token, getJwtSecret());
        const user = await User.findById(decoded.id);

        if (!user || !user.isActive) {
            return res.status(401).json({ message: "Unauthorized", data: null });
        }

        if (!user.organisationId) {
            return res.status(403).json({
                message: "User must belong to an organisation",
                data: null,
            });
        }

        if (
            decoded.organisationId &&
            decoded.organisationId.toString() !== user.organisationId.toString()
        ) {
            return res.status(401).json({ message: "Invalid token", data: null });
        }

        const organisation = await Organisation.findById(user.organisationId);
        if (!organisation || !organisation.isActive) {
            return res.status(403).json({
                message: "Organisation is inactive or not found",
                data: null,
            });
        }

        req.user = {
            id: user._id.toString(),
            _id: user._id,
            name: user.name,
            email: user.email,
            role: user.role,
            organisationId: user.organisationId.toString(),
            organisationName: organisation.name,
        };
        req.organisationId = user.organisationId;
        req.organisation = organisation;

        return next();
    } catch (e) {
        return res.status(401).json({ message: "Invalid token", data: null });
    }
};

export default { jwtAUthMiddleware, generateToken };
