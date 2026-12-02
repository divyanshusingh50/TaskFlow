import mongoose from "mongoose";
import User from "../models/users.js";
import Project from "../models/projects.js";
import Task from "../models/tasks.js";
import Activity from "../models/activity.js";
import Notification from "../models/notifications.js";

export function isValidObjectId(id) {
    return typeof id === "string"
        ? mongoose.Types.ObjectId.isValid(id)
        : id instanceof mongoose.Types.ObjectId;
}

/**
 * Role-based authorisation guard for Express routes.
 */
export function requireRoles(...allowedRoles) {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ message: "Unauthorized", data: null });
        }
        if (!allowedRoles.includes(req.user.role)) {
            return res.status(403).json({
                message: "Forbidden: insufficient permissions",
                data: null,
            });
        }
        return next();
    };
}

/**
 * Merges mandatory organisationId filter into a query object.
 */
export function orgScope(req, extra = {}) {
    return { ...extra, organisationId: req.organisationId };
}

/**
 * Restricts project queries to the user's organisation AND projects where
 * the user is either the creator (owner) or a project member.
 */
export function projectAccessFilter(req, extra = {}) {
    return orgScope(req, {
        ...extra,
        $or: [{ owner: req.user._id }, { members: req.user._id }],
    });
}

/**
 * Restricts task queries to the user's organisation AND tasks where
 * the user is either the creator (createdBy) or the assignee (assignedTo).
 */
export function taskAccessFilter(req, extra = {}) {
    return orgScope(req, {
        ...extra,
        $or: [{ createdBy: req.user._id }, { assignedTo: req.user._id }],
    });
}

/**
 * Strips client-supplied organisation fields so ownership cannot be spoofed.
 */
export function stripClientOrgFields(body = {}) {
    const clean = { ...body };
    delete clean.organisationId;
    delete clean.organisationName;
    return clean;
}

/**
 * Finds a project within the authenticated user's organisation.
 */
export async function findProjectInOrg(projectId, organisationId) {
    if (!isValidObjectId(projectId)) {
        return { errorStatus: 400, message: "Invalid project id", project: null };
    }
    const project = await Project.findOne({ _id: projectId, organisationId });
    if (!project) {
        return { errorStatus: 404, message: "Project not found", project: null };
    }
    return { errorStatus: null, message: null, project };
}

/**
 * Finds a task within the authenticated user's organisation.
 */
export async function findTaskInOrg(taskId, organisationId) {
    if (!isValidObjectId(taskId)) {
        return { errorStatus: 400, message: "Invalid task id", task: null };
    }
    const task = await Task.findOne({ _id: taskId, organisationId });
    if (!task) {
        return { errorStatus: 404, message: "Task not found", task: null };
    }
    return { errorStatus: null, message: null, task };
}

/**
 * Validates that every userId exists, is active, and belongs to the same organisation.
 */
export async function assertUsersInOrg(userIds, organisationId) {
    const ids = [...new Set((Array.isArray(userIds) ? userIds : [userIds]).filter(Boolean).map(String))];
    if (ids.length === 0) {
        return { errorStatus: null, message: null, users: [] };
    }

    for (const id of ids) {
        if (!isValidObjectId(id)) {
            return { errorStatus: 400, message: "Invalid user id", users: [] };
        }
    }

    const users = await User.find({
        _id: { $in: ids },
        organisationId,
        isActive: true,
    });

    if (users.length !== ids.length) {
        return {
            errorStatus: 404,
            message: "User not found in your organisation",
            users: [],
        };
    }

    return { errorStatus: null, message: null, users };
}

/**
 * Synchronises denormalised organisationName across dependent collections after rename.
 */
export async function syncOrganisationName(organisationId, organisationName) {
    await Promise.all([
        User.updateMany({ organisationId }, { $set: { organisationName } }),
        Project.updateMany({ organisationId }, { $set: { organisationName } }),
        Task.updateMany({ organisationId }, { $set: { organisationName } }),
    ]);
}

/**
 * Logs an organisation-scoped activity record.
 */
export async function logActivity({
    userId,
    organisationId,
    projectId = null,
    taskId = null,
    action,
    entityType,
    description,
    metadata = {},
}) {
    return Activity.create({
        user: userId,
        userId,
        organisationId,
        project: projectId,
        task: taskId,
        action,
        entityType,
        description,
        metadata,
    });
}

/**
 * Creates an organisation-scoped notification record.
 */
export async function createNotification({
    recipientId,
    senderId = null,
    organisationId,
    taskId = null,
    projectId = null,
    type,
    message,
}) {
    return Notification.create({
        recipient: recipientId,
        userId: recipientId,
        sender: senderId,
        organisationId,
        task: taskId,
        project: projectId,
        type,
        message,
    });
}
