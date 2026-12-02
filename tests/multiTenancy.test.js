import { beforeEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import app from "../app.js";
import Organisation from "../models/organisations.js";
import User from "../models/users.js";
import Notification from "../models/notifications.js";
import { WORK_TYPES } from "../constants/workTypes.js";
import { generateToken } from "../middleware/authMiddleware.js";
import { createInMemoryStore } from "./helpers/inMemoryMongoose.js";
import { dispatchRequest } from "./helpers/dispatchRequest.js";

const store = createInMemoryStore();

async function api(path, options = {}) {
    return dispatchRequest(app, path, options);
}

async function seedOrgAndUsers({ name, workType = WORK_TYPES.IT_SOFTWARE, isActive = true }) {
    const orgId = new mongoose.Types.ObjectId();
    const adminId = new mongoose.Types.ObjectId();

    const org = await Organisation.create({
        _id: orgId,
        name,
        description: `${name} description`,
        location: { country: "India", state: "UP", city: "Noida", address: "Secret Internal Address" },
        workType,
        industry: "Software",
        email: `internal@${name.toLowerCase().replace(/\s+/g, "")}.com`,
        createdBy: adminId,
        isActive,
    });

    const superAdmin = await User.create({
        _id: adminId,
        name: `${name} SuperAdmin`,
        email: `super_${orgId}@example.com`,
        password: "Password123!",
        role: "super_admin",
        organisationId: org._id,
        organisationName: org.name,
    });

    const orgAdmin = await User.create({
        name: `${name} OrgAdmin`,
        email: `orgadmin_${orgId}@example.com`,
        password: "Password123!",
        role: "org_admin",
        organisationId: org._id,
        organisationName: org.name,
    });

    const member = await User.create({
        name: `${name} Member`,
        email: `member_${orgId}@example.com`,
        password: "Password123!",
        role: "user",
        organisationId: org._id,
        organisationName: org.name,
    });

    return {
        org,
        superAdmin,
        orgAdmin,
        member,
        superToken: generateToken(superAdmin),
        orgAdminToken: generateToken(orgAdmin),
        memberToken: generateToken(member),
    };
}

beforeEach(() => {
    store.clear();
});

describe("TaskFlow Organisation Multi-Tenancy", () => {
    it("1. Organisation creation, validation, and permissions", async () => {
        const ctx = await seedOrgAndUsers({ name: "Seed Org" });

        // Unauthenticated blocked
        const unauth = await api("/organisations", {
            method: "POST",
            body: { name: "X" },
        });
        assert.equal(unauth.status, 401);

        // Regular user & org_admin cannot create arbitrary organisations
        const userForbidden = await api("/organisations", {
            method: "POST",
            token: ctx.memberToken,
            body: { name: "X" },
        });
        assert.equal(userForbidden.status, 403);

        const orgAdminForbidden = await api("/organisations", {
            method: "POST",
            token: ctx.orgAdminToken,
            body: { name: "X" },
        });
        assert.equal(orgAdminForbidden.status, 403);

        // Invalid workType rejected with 400
        const invalidWorkType = await api("/organisations", {
            method: "POST",
            token: ctx.superToken,
            body: {
                name: "Bad Org",
                description: "Desc",
                location: { country: "India", state: "KA", city: "Bengaluru" },
                workType: "INVALID_TYPE",
                industry: "Tech",
            },
        });
        assert.equal(invalidWorkType.status, 400);

        // Valid super_admin creation succeeds
        const created = await api("/organisations", {
            method: "POST",
            token: ctx.superToken,
            body: {
                name: "Acme Cloud",
                description: "Cloud engineering firm",
                location: { country: "India", state: "KA", city: "Bengaluru", address: "MG Road" },
                workType: WORK_TYPES.IT_SERVICES,
                industry: "Cloud Computing",
                website: "https://acme.example.com",
                email: "hello@acme.example.com",
            },
        });
        assert.equal(created.status, 201);
        assert.equal(created.json.data.name, "Acme Cloud");
        assert.equal(created.json.data.workType, WORK_TYPES.IT_SERVICES);

        // Login-page public organisation registration creates org + org_admin + accessToken
        const onboarded = await api("/organisations/register", {
            method: "POST",
            body: {
                name: "Nova Labs",
                description: "Product studio",
                location: { country: "India", state: "MH", city: "Pune" },
                workType: WORK_TYPES.IT_SOFTWARE,
                industry: "SaaS",
                admin: {
                    name: "Kabir Mehta",
                    email: "kabir@novalabs.example.com",
                    password: "Password123!",
                },
            },
        });
        assert.equal(onboarded.status, 201);
        assert.equal(onboarded.json.data.organisation.name, "Nova Labs");
        assert.equal(onboarded.json.data.user.role, "org_admin");
        assert.ok(onboarded.json.data.accessToken);
    });

    it("2. Fetching active organisations excludes inactive ones and internal fields", async () => {
        await seedOrgAndUsers({ name: "Active Alpha", workType: WORK_TYPES.FINANCE, isActive: true });
        await seedOrgAndUsers({ name: "Inactive Beta", workType: WORK_TYPES.FINANCE, isActive: false });

        const res = await api("/organisations?search=Alpha&workType=FINANCE");
        assert.equal(res.status, 200);
        assert.equal(res.json.data.length, 1);
        assert.equal(res.json.data[0].name, "Active Alpha");
        assert.equal(res.json.data[0].createdBy, undefined);
        assert.equal(res.json.data[0].email, undefined);
        assert.equal(res.json.data[0].location.address, undefined);
    });

    it("3 & 4. Signup validates active organisationId and rejects invalid or inactive ones", async () => {
        const activeCtx = await seedOrgAndUsers({ name: "Org Active", isActive: true });
        const inactiveCtx = await seedOrgAndUsers({ name: "Org Inactive", isActive: false });

        const missingOrg = await api("/api/auth/signup", {
            method: "POST",
            body: { name: "New", email: "new1@example.com", password: "Password123!" },
        });
        assert.equal(missingOrg.status, 400);

        const invalidId = await api("/api/auth/signup", {
            method: "POST",
            body: {
                name: "New",
                email: "new1@example.com",
                password: "Password123!",
                organisationId: "not-an-id",
            },
        });
        assert.equal(invalidId.status, 400);

        const inactiveSignup = await api("/api/auth/signup", {
            method: "POST",
            body: {
                name: "New",
                email: "new1@example.com",
                password: "Password123!",
                organisationId: inactiveCtx.org._id.toString(),
            },
        });
        assert.equal(inactiveSignup.status, 400);

        const validSignup = await api("/api/auth/signup", {
            method: "POST",
            body: {
                name: "Riya Singh",
                email: "riya@example.com",
                password: "Password123!",
                organisationId: activeCtx.org._id.toString(),
            },
        });
        assert.equal(validSignup.status, 200);
        assert.ok(validSignup.json.data.token);
        assert.equal(validSignup.json.data.user.organisationName, "Org Active");
        assert.equal(validSignup.json.data.user.password, undefined);
    });

    it("5 & 6. Project isolation, admin-only creation, and spoofed organisationId rejection", async () => {
        const orgA = await seedOrgAndUsers({ name: "Org A" });
        const orgB = await seedOrgAndUsers({ name: "Org B" });

        // Regular member cannot create projects
        const memberCreate = await api("/api/projects", {
            method: "POST",
            token: orgA.memberToken,
            body: { name: "Blocked", description: "Desc" },
        });
        assert.equal(memberCreate.status, 403);

        // Client attempts to spoof organisationId = orgB._id; backend must ignore and bind to orgA
        const created = await api("/api/projects", {
            method: "POST",
            token: orgA.orgAdminToken,
            body: {
                name: "Alpha Project",
                description: "Internal A project",
                organisationId: orgB.org._id.toString(),
            },
        });
        assert.equal(created.status, 200);
        assert.equal(created.json.data.organisationId.toString(), orgA.org._id.toString());

        const projectId = created.json.data._id;

        // Creator (owner) sees it
        const listOwner = await api("/api/projects", { token: orgA.orgAdminToken });
        assert.equal(listOwner.status, 200);
        assert.equal(listOwner.json.data.length, 1);

        // Same-org non-member cannot see it until added as a member
        const listNonMember = await api("/api/projects", { token: orgA.memberToken });
        assert.equal(listNonMember.status, 200);
        assert.equal(listNonMember.json.data.length, 0);
        assert.equal(
            (await api(`/api/projects/${projectId}`, { token: orgA.memberToken })).status,
            404
        );

        // Once added as a member, same-org member sees it on list and detail endpoints
        const added = await api(`/api/projects/${projectId}/members`, {
            method: "POST",
            token: orgA.orgAdminToken,
            body: { userId: orgA.member._id.toString() },
        });
        assert.equal(added.status, 200);

        const listMember = await api("/api/projects", { token: orgA.memberToken });
        assert.equal(listMember.status, 200);
        assert.equal(listMember.json.data.length, 1);
        assert.equal(
            (await api(`/api/projects/${projectId}`, { token: orgA.memberToken })).status,
            200
        );

        // Another same-org user who is neither creator nor member still does not see it
        const listOtherSameOrg = await api("/api/projects", { token: orgA.superToken });
        assert.equal(listOtherSameOrg.status, 200);
        assert.equal(listOtherSameOrg.json.data.length, 0);

        // Org B cannot list, view, update, or delete Org A's project
        const listB = await api("/api/projects", { token: orgB.orgAdminToken });
        assert.equal(listB.status, 200);
        assert.equal(listB.json.data.length, 0);

        const getB = await api(`/api/projects/${projectId}`, { token: orgB.orgAdminToken });
        assert.equal(getB.status, 404);

        const putB = await api(`/api/projects/${projectId}`, {
            method: "PUT",
            token: orgB.orgAdminToken,
            body: { name: "Hijacked" },
        });
        assert.equal(putB.status, 404);

        const delB = await api(`/api/projects/${projectId}`, {
            method: "DELETE",
            token: orgB.orgAdminToken,
        });
        assert.equal(delB.status, 404);
    });

    it("7. Task isolation, admin-only creation/assignment, and cross-org validation", async () => {
        const orgA = await seedOrgAndUsers({ name: "Org A" });
        const orgB = await seedOrgAndUsers({ name: "Org B" });

        const projA = await api("/api/projects", {
            method: "POST",
            token: orgA.orgAdminToken,
            body: { name: "Proj A", description: "Desc" },
        });
        const projectIdA = projA.json.data._id;

        // Regular member cannot create tasks
        const memberTaskCreate = await api("/api/tasks", {
            method: "POST",
            token: orgA.memberToken,
            body: { title: "Blocked", description: "Desc", project: projectIdA },
        });
        assert.equal(memberTaskCreate.status, 403);

        // Org B admin cannot create a task under Org A's project
        const crossTaskCreate = await api("/api/tasks", {
            method: "POST",
            token: orgB.orgAdminToken,
            body: { title: "Cross", description: "Desc", project: projectIdA },
        });
        assert.equal(crossTaskCreate.status, 404);

        // Org A admin cannot assign task to Org B user on creation
        const crossAssignCreate = await api("/api/tasks", {
            method: "POST",
            token: orgA.orgAdminToken,
            body: {
                title: "Bad Assign",
                description: "Desc",
                project: projectIdA,
                assignedTo: orgB.member._id.toString(),
            },
        });
        assert.equal(crossAssignCreate.status, 404);

        // Valid task creation inherits organisationId
        const taskRes = await api("/api/tasks", {
            method: "POST",
            token: orgA.orgAdminToken,
            body: {
                title: "Valid Task",
                description: "Desc",
                project: projectIdA,
                assignedTo: orgA.member._id.toString(),
            },
        });
        assert.equal(taskRes.status, 200);
        assert.equal(taskRes.json.data.organisationId.toString(), orgA.org._id.toString());
        const taskId = taskRes.json.data._id;

        // Regular member cannot assign tasks
        assert.equal(
            (
                await api(`/api/tasks/${taskId}/assign`, {
                    method: "PATCH",
                    token: orgA.memberToken,
                    body: { assignedTo: orgA.orgAdmin._id.toString() },
                })
            ).status,
            403
        );

        // Cross-org access & assignment blocked
        assert.equal((await api(`/api/tasks/${taskId}`, { token: orgB.orgAdminToken })).status, 404);
        assert.equal(
            (
                await api(`/api/tasks/${taskId}/status`, {
                    method: "PATCH",
                    token: orgB.memberToken,
                    body: { status: "Completed" },
                })
            ).status,
            404
        );
        assert.equal(
            (
                await api(`/api/tasks/${taskId}/assign`, {
                    method: "PATCH",
                    token: orgA.orgAdminToken,
                    body: { assignedTo: orgB.member._id.toString() },
                })
            ).status,
            404
        );

        // Same-org member can update status of task assigned to them
        const statusRes = await api(`/api/tasks/${taskId}/status`, {
            method: "PATCH",
            token: orgA.memberToken,
            body: { status: "Completed" },
        });
        assert.equal(statusRes.status, 200);
        assert.equal(statusRes.json.data.status, "Completed");
        assert.ok(statusRes.json.data.completedAt);

        // Second task created by orgAdmin, not assigned to orgA.member
        const privateTaskRes = await api("/api/tasks", {
            method: "POST",
            token: orgA.orgAdminToken,
            body: {
                title: "Admin Only Task",
                description: "Desc",
                project: projectIdA,
            },
        });
        assert.equal(privateTaskRes.status, 200);
        const privateTaskId = privateTaskRes.json.data._id;

        // Creator (orgAdmin) sees both tasks; assignee (member) sees only Valid Task; unrelated same-org user sees 0
        const adminTasks = await api("/api/tasks", { token: orgA.orgAdminToken });
        assert.equal(adminTasks.status, 200);
        assert.equal(adminTasks.json.data.length, 2);

        const memberTasks = await api("/api/tasks", { token: orgA.memberToken });
        assert.equal(memberTasks.status, 200);
        assert.equal(memberTasks.json.data.length, 1);
        assert.equal(memberTasks.json.data[0]._id, taskId);

        assert.equal(
            (await api(`/api/tasks/${privateTaskId}`, { token: orgA.memberToken })).status,
            404
        );
        assert.equal(
            (
                await api(`/api/tasks/${privateTaskId}/status`, {
                    method: "PATCH",
                    token: orgA.memberToken,
                    body: { status: "inProgress" },
                })
            ).status,
            404
        );

        const unrelatedTasks = await api("/api/tasks", { token: orgA.superToken });
        assert.equal(unrelatedTasks.status, 200);
        assert.equal(unrelatedTasks.json.data.length, 0);

        // Once assigned to member, member can see and update its status
        const reassigned = await api(`/api/tasks/${privateTaskId}/assign`, {
            method: "PATCH",
            token: orgA.orgAdminToken,
            body: { assignedTo: orgA.member._id.toString() },
        });
        assert.equal(reassigned.status, 200);

        const memberTasksAfter = await api("/api/tasks", { token: orgA.memberToken });
        assert.equal(memberTasksAfter.status, 200);
        assert.equal(memberTasksAfter.json.data.length, 2);
    });

    it("8 & 9. Member list isolation and admin-only same-org member assignment", async () => {
        const orgA = await seedOrgAndUsers({ name: "Org A" });
        const orgB = await seedOrgAndUsers({ name: "Org B" });

        const usersA = await api("/api/user", { token: orgA.memberToken });
        assert.equal(usersA.status, 200);
        assert.ok(usersA.json.data.every((u) => u.organisationId._id.toString() === orgA.org._id.toString()));

        const projA = await api("/api/projects", {
            method: "POST",
            token: orgA.orgAdminToken,
            body: { name: "Team A", description: "Desc" },
        });
        const projectIdA = projA.json.data._id;

        // Regular member cannot add members
        const memberAddBlocked = await api(`/api/projects/${projectIdA}/members`, {
            method: "POST",
            token: orgA.memberToken,
            body: { userId: orgA.member._id.toString() },
        });
        assert.equal(memberAddBlocked.status, 403);

        const addCross = await api(`/api/projects/${projectIdA}/members`, {
            method: "POST",
            token: orgA.orgAdminToken,
            body: { userId: orgB.member._id.toString() },
        });
        assert.equal(addCross.status, 404);

        const addSame = await api(`/api/projects/${projectIdA}/members`, {
            method: "POST",
            token: orgA.orgAdminToken,
            body: { userId: orgA.member._id.toString() },
        });
        assert.equal(addSame.status, 200);
        assert.equal(addSame.json.data.members.length, 1);
    });

    it("10. Comment and activity isolation across organisations", async () => {
        const orgA = await seedOrgAndUsers({ name: "Org A" });
        const orgB = await seedOrgAndUsers({ name: "Org B" });

        const projA = await api("/api/projects", {
            method: "POST",
            token: orgA.orgAdminToken,
            body: { name: "Proj A", description: "Desc" },
        });
        const taskA = await api("/api/tasks", {
            method: "POST",
            token: orgA.orgAdminToken,
            body: { title: "Task A", description: "Desc", project: projA.json.data._id },
        });
        const taskIdA = taskA.json.data._id;

        const commentA = await api(`/api/tasks/${taskIdA}/comments`, {
            method: "POST",
            token: orgA.memberToken,
            body: { message: "Org A comment" },
        });
        assert.equal(commentA.status, 200);
        assert.equal(commentA.json.data.organisationId.toString(), orgA.org._id.toString());

        // Org B cannot comment on or read comments of Org A task
        assert.equal(
            (
                await api(`/api/tasks/${taskIdA}/comments`, {
                    method: "POST",
                    token: orgB.memberToken,
                    body: { message: "Sneaky" },
                })
            ).status,
            404
        );
        assert.equal(
            (await api(`/api/tasks/${taskIdA}/comments`, { token: orgB.memberToken })).status,
            404
        );

        // Activity feeds only show own organisation
        const actA = await api("/api/activity", { token: orgA.memberToken });
        const actB = await api("/api/activity", { token: orgB.memberToken });
        assert.equal(actA.status, 200);
        assert.ok(actA.json.data.length >= 3);
        assert.equal(actB.status, 200);
        assert.equal(actB.json.data.length, 0);

        // Cross-org project/task activity queries blocked
        assert.equal(
            (await api(`/api/activity/project/${projA.json.data._id}`, { token: orgB.memberToken })).status,
            404
        );
        assert.equal(
            (await api(`/api/activity/task/${taskIdA}`, { token: orgB.memberToken })).status,
            404
        );
    });

    it("11. Notification access control per recipient and organisation", async () => {
        const orgA = await seedOrgAndUsers({ name: "Org A" });
        const orgB = await seedOrgAndUsers({ name: "Org B" });

        const notifForA = await Notification.create({
            recipient: orgA.orgAdmin._id,
            sender: orgA.member._id,
            organisationId: orgA.org._id,
            type: "task_assigned",
            message: "Task assigned in Org A",
        });

        // Org A member (different user) and Org B user cannot read or mark orgA.orgAdmin's notification
        const listOtherUser = await api("/api/notifications", { token: orgA.memberToken });
        assert.equal(listOtherUser.status, 200);
        assert.equal(listOtherUser.json.data.length, 0);

        const markByCrossUser = await api(`/api/notifications/${notifForA._id}/read`, {
            method: "PATCH",
            token: orgB.memberToken,
        });
        assert.equal(markByCrossUser.status, 404);

        const listOwner = await api("/api/notifications", { token: orgA.orgAdminToken });
        assert.equal(listOwner.status, 200);
        assert.equal(listOwner.json.data.length, 1);

        const markByOwner = await api(`/api/notifications/${notifForA._id}/read`, {
            method: "PATCH",
            token: orgA.orgAdminToken,
        });
        assert.equal(markByOwner.status, 200);
        assert.equal(markByOwner.json.data.isRead, true);
    });

    it("12. Organisation update, name sync, and status management permissions", async () => {
        const orgA = await seedOrgAndUsers({ name: "Org A" });
        const orgB = await seedOrgAndUsers({ name: "Org B" });

        // Regular user cannot update own org
        assert.equal(
            (
                await api(`/organisations/${orgA.org._id}`, {
                    method: "PUT",
                    token: orgA.memberToken,
                    body: { name: "Renamed" },
                })
            ).status,
            403
        );

        // Org A admin cannot update Org B
        assert.equal(
            (
                await api(`/organisations/${orgB.org._id}`, {
                    method: "PUT",
                    token: orgA.orgAdminToken,
                    body: { name: "Renamed B" },
                })
            ).status,
            403
        );

        // Org A admin can update Org A and syncs organisationName on dependent users
        const updatedA = await api(`/organisations/${orgA.org._id}`, {
            method: "PUT",
            token: orgA.orgAdminToken,
            body: { name: "Org A Renamed" },
        });
        assert.equal(updatedA.status, 200);
        assert.equal(updatedA.json.data.name, "Org A Renamed");

        const meRes = await api("/api/auth/me", { token: orgA.memberToken });
        assert.equal(meRes.status, 200);
        assert.equal(meRes.json.data.organisationName, "Org A Renamed");

        // Only super_admin can toggle status
        assert.equal(
            (
                await api(`/organisations/${orgA.org._id}/status`, {
                    method: "PATCH",
                    token: orgA.orgAdminToken,
                    body: { isActive: false },
                })
            ).status,
            403
        );

        const deactivated = await api(`/organisations/${orgA.org._id}/status`, {
            method: "PATCH",
            token: orgA.superToken,
            body: { isActive: false },
        });
        assert.equal(deactivated.status, 200);
        assert.equal(deactivated.json.data.isActive, false);

        // Once deactivated, members of Org A are blocked from accessing protected routes
        const blockedRes = await api("/api/projects", { token: orgA.memberToken });
        assert.equal(blockedRes.status, 403);
    });
});
