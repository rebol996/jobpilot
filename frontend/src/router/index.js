import { createRouter, createWebHistory } from "vue-router";

const routes = [
  {
    path: "/",
    name: "Dashboard",
    component: () => import("@/views/dashboard/Dashboard.vue"),
  },
  {
    path: "/jobs",
    name: "Jobs",
    component: () => import("@/views/jobs/JobList.vue"),
  },
  {
    path: "/jobs/add",
    name: "AddJob",
    component: () => import("@/views/jobs/AddJob.vue"),
  },
  {
    path: "/jobs/:id",
    name: "JobDetail",
    component: () => import("@/views/jobs/JobDetail.vue"),
  },
  {
    path: "/applications",
    name: "Applications",
    component: () => import("@/views/applications/ApplicationList.vue"),
  },
  {
    path: "/settings",
    name: "Settings",
    component: () => import("@/views/settings/RulesSettings.vue"),
  },
  {
    path: "/settings/email",
    name: "EmailSettings",
    component: () => import("@/views/settings/EmailSettings.vue"),
  },
  {
    path: "/notifications",
    name: "Notifications",
    component: () => import("@/views/notifications/EmailNotifications.vue"),
  },
];

const router = createRouter({
  history: createWebHistory(),
  routes,
});

export default router;
