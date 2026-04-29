import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import jobRoutes from "./routes/jobs.js";
import applicationRoutes from "./routes/applications.js";
import ruleRoutes from "./routes/rules.js";
import notificationRoutes from "./routes/notifications.js";
import emailRoutes from "./routes/emails.js";
import applyRoutes from "./routes/apply.js";
import emailMonitorRoutes from "./routes/emailMonitor.js";
import emailConfigRoutes from "./routes/emailConfig.js";
import applicationEmailRoutes from "./routes/applicationEmail.js";
import { startEmailMonitor } from "./modules/email/emailMonitor.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.use("/api/jobs", jobRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/rules", ruleRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/emails", emailRoutes);
app.use("/api/apply", applyRoutes);
app.use("/api/email-monitor", emailMonitorRoutes);
app.use("/api/email", emailConfigRoutes);
app.use("/api/application-email", applicationEmailRoutes);

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

startEmailMonitor();

app.listen(PORT, () => {
  console.log(`JobPilot API Server running on port ${PORT}`);
});
