import dotenv from "dotenv";
import "./config/db.js";
import app from "./app.js";

dotenv.config();

const PORT = process.env.PORT || 3000;
app.listen(PORT);
