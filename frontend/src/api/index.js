import axios from "axios";

const api = axios.create({
  baseURL: "/api",
  timeout: 10000,
});

export const jobAPI = {
  getAll: (params) => api.get("/jobs", { params }),
  getById: (id) => api.get(`/jobs/${id}`),
  create: (data) => api.post("/jobs", data),
  update: (id, data) => api.put(`/jobs/${id}`, data),
  delete: (id) => api.delete(`/jobs/${id}`),
  analyze: (id) => api.post(`/jobs/${id}/analyze`),
  analyzeAll: (reanalyze = false) => api.post(`/jobs/analyze-all?reanalyze=${reanalyze}`),
};

export const applyAPI = {
  preview: (jobId) => api.post(`/apply/preview/${jobId}`),
};

export const applicationAPI = {
  getAll: (params) => api.get("/applications", { params }),
  getById: (id) => api.get(`/applications/${id}`),
  create: (data) => api.post("/applications", data),
  update: (id, data) => api.put(`/applications/${id}`, data),
  getStats: () => api.get("/applications/stats/summary"),
};

export const ruleAPI = {
  get: () => api.get("/rules"),
  update: (data) => api.put("/rules", data),
};

export const notificationAPI = {
  getAll: (params) => api.get("/notifications", { params }),
  create: (data) => api.post("/notifications", data),
  getStats: () => api.get("/notifications/stats"),
};

export const emailAPI = {
  send: (jobId) => api.post("/emails/send", { jobId }),
  check: () => api.get("/emails/check"),
};

export const emailMonitorAPI = {
  check: () => api.post("/email-monitor/check"),
  mockReply: (data) => api.post("/email-monitor/mock-reply", data),
  getStatus: () => api.get("/email-monitor/status"),
};

export const emailConfigAPI = {
  getConfigStatus: () => api.get("/email/config-status"),
  testSMTP: () => api.post("/email/test-smtp"),
  testIMAP: () => api.post("/email/test-imap"),
  sendTestApplication: () => api.post("/email/send-test-application"),
};

export const applicationEmailAPI = {
  send: (jobId) => api.post(`/application-email/send/${jobId}`),
  batchSend: () => api.post("/application-email/batch-send"),
};

export default api;
