import dotenv from "dotenv";
import mongoose from "mongoose";
import Organisation from "../models/organisations.js";
import User from "../models/users.js";
import Project from "../models/projects.js";
import Task from "../models/tasks.js";
import Comment from "../models/comments.js";
import Notification from "../models/notifications.js";
import Activity from "../models/activity.js";
import ActivityLog from "../models/activitylogs.js";
import { WORK_TYPES } from "../constants/workTypes.js";

dotenv.config();

function parseArgs(argv) {
    const args = { commit: false, orgId: null, createDefaultOrg: null };
    for (const token of argv) {
        if (token === "--commit") args.commit = true;
        else if (token.startsWith("--org-id=")) args.orgId = token.slice("--org-id=".length);
        else if (token.startsWith("--create-default-org=")) {
            args.createDefaultOrg = token.slice("--create-default-org=".length);
        }
    }
    return args;
}

async function resolveTargetOrganisation({ commit, orgId, createDefaultOrg }) {
    if (orgId) {
        if (!mongoose.Types.ObjectId.isValid(orgId)) {
            throw new Error(`Invalid --org-id value: ${orgId}`);
        }
        const org = await Organisation.findById(orgId);
        if (!org) {
            throw new Error(`Organisation not found for --org-id=${orgId}`);
        }
        return org;
    }

    if (createDefaultOrg) {
        const existing = await Organisation.findOne({ name: createDefaultOrg.trim() });
        if (existing) return existing;

        const firstAdminOrUser = await User.findOne().sort({ createdAt: 1 });
        if (!firstAdminOrUser) {
            throw new Error("Cannot create default organisation without an existing user for createdBy");
        }

        if (!commit) {
            return {
                _id: new mongoose.Types.ObjectId(),
                name: createDefaultOrg.trim(),
                isVirtualDryRun: true,
            };
        }

        return Organisation.create({
            name: createDefaultOrg.trim(),
            description: "Migrated legacy TaskFlow workspace",
            location: { country: "Unknown", state: "Unknown", city: "Unknown" },
            workType: WORK_TYPES.OTHER,
            industry: "General",
            createdBy: firstAdminOrUser._id,
            isActive: true,
        });
    }

    return null;
}

async function run() {
    const args = parseArgs(process.argv.slice(2));
    if (!process.env.MONGO_URI) {
        throw new Error("MONGO_URI is required");
    }

    await mongoose.connect(process.env.MONGO_URI);

    try {
        const missingFilter = {
            $or: [{ organisationId: { $exists: false } }, { organisationId: null }],
        };

        const counts = {
            users: await User.countDocuments(missingFilter),
            projects: await Project.countDocuments(missingFilter),
            tasks: await Task.countDocuments(missingFilter),
            comments: await Comment.countDocuments(missingFilter),
            notifications: await Notification.countDocuments(missingFilter),
            activities: await Activity.countDocuments(missingFilter),
            activityLogs: await ActivityLog.countDocuments(missingFilter),
        };

        console.log("Records missing organisationId:", counts);

        const targetOrg = await resolveTargetOrganisation(args);
        if (!targetOrg) {
            console.log(
                "Dry-run inspection complete. Pass --org-id=<ObjectId> or --create-default-org=\"<Name>\" with --commit to apply backfill."
            );
            return;
        }

        if (!args.commit) {
            console.log(
                `Dry-run mode: would backfill missing records into organisation "${targetOrg.name}" (${targetOrg._id}). Pass --commit to execute.`
            );
            return;
        }

        const userRes = await User.updateMany(missingFilter, {
            $set: { organisationId: targetOrg._id, organisationName: targetOrg.name },
        });

        const projectsMissing = await Project.find(missingFilter);
        let projectUpdated = 0;
        for (const project of projectsMissing) {
            const owner = project.owner ? await User.findById(project.owner) : null;
            const orgId = owner?.organisationId || targetOrg._id;
            const orgName = owner?.organisationName || targetOrg.name;
            await Project.updateOne(
                { _id: project._id },
                { $set: { organisationId: orgId, organisationName: orgName } }
            );
            projectUpdated += 1;
        }

        const tasksMissing = await Task.find(missingFilter);
        let taskUpdated = 0;
        for (const task of tasksMissing) {
            const project = task.project ? await Project.findById(task.project) : null;
            const orgId = project?.organisationId || targetOrg._id;
            const orgName = project?.organisationName || targetOrg.name;
            await Task.updateOne(
                { _id: task._id },
                { $set: { organisationId: orgId, organisationName: orgName } }
            );
            taskUpdated += 1;
        }

        const commentsMissing = await Comment.find(missingFilter);
        let commentUpdated = 0;
        for (const comment of commentsMissing) {
            const task = comment.task ? await Task.findById(comment.task) : null;
            const orgId = task?.organisationId || targetOrg._id;
            await Comment.updateOne({ _id: comment._id }, { $set: { organisationId: orgId } });
            commentUpdated += 1;
        }

        const notifMissing = await Notification.find(missingFilter);
        let notifUpdated = 0;
        for (const notif of notifMissing) {
            const task = notif.task ? await Task.findById(notif.task) : null;
            const project = !task && notif.project ? await Project.findById(notif.project) : null;
            const recipient =
                !task && !project && notif.recipient ? await User.findById(notif.recipient) : null;
            const orgId =
                task?.organisationId ||
                project?.organisationId ||
                recipient?.organisationId ||
                targetOrg._id;
            await Notification.updateOne(
                { _id: notif._id },
                {
                    $set: {
                        organisationId: orgId,
                        userId: notif.userId || notif.recipient,
                    },
                }
            );
            notifUpdated += 1;
        }

        let activityUpdated = 0;
        for (const Model of [Activity, ActivityLog]) {
            const docs = await Model.find(missingFilter);
            for (const doc of docs) {
                const task = doc.task ? await Task.findById(doc.task) : null;
                const project = !task && doc.project ? await Project.findById(doc.project) : null;
                const actor = !task && !project && doc.user ? await User.findById(doc.user) : null;
                const orgId =
                    task?.organisationId ||
                    project?.organisationId ||
                    actor?.organisationId ||
                    targetOrg._id;
                await Model.updateOne(
                    { _id: doc._id },
                    { $set: { organisationId: orgId, userId: doc.userId || doc.user } }
                );
                activityUpdated += 1;
            }
        }

        console.log("Migration committed:", {
            usersUpdated: userRes.modifiedCount,
            projectsUpdated: projectUpdated,
            tasksUpdated: taskUpdated,
            commentsUpdated: commentUpdated,
            notificationsUpdated: notifUpdated,
            activitiesUpdated: activityUpdated,
        });
    } finally {
        await mongoose.disconnect();
    }
}

run().catch((err) => {
    console.error("Migration failed:", err);
    process.exit(1);
});
