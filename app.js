import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import passport from "./passport.js";
import UserRouter from "./routes/usersRoutes.js";
import AuthRouter from "./routes/authRoutes.js";
import ProjectRouter from "./routes/projectsRoutes.js";
import TaskRouter from "./routes/taskRoutes.js";
import CommentRouter from "./routes/commentRoutes.js";
import NotificationRouter from "./routes/notificationRoutes.js";
import ActivityRouter from "./routes/activityRoutes.js";
import OrganisationRouter from "./routes/organisationRoutes.js";

const app = express();

app.use(cors());
app.use(bodyParser.json());
app.use(passport.initialize());

app.get("/", (req, res) => {
    res.status(200).json({ message: "Welcome to Taskflow", status: true, data: null });
});

app.get("/health", (req, res) => {
    res.status(200).json({ message: "Taskflow server is running", status: true, data: null });
});

app.use("/organisations", OrganisationRouter);
app.use("/api/organisations", OrganisationRouter);
app.use("/api/user", UserRouter);
app.use("/api/auth", AuthRouter);
app.use("/api/projects", ProjectRouter);
app.use("/api/tasks", TaskRouter);
app.use("/api/tasks", CommentRouter);
app.use("/api/comments", CommentRouter);
app.use("/api/notifications", NotificationRouter);
app.use("/api/activity", ActivityRouter);

export default app;
