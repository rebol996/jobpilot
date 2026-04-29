import express from "express";
import nodemailer from "nodemailer";
import { ImapFlow } from "imapflow";
import { PrismaClient } from "@prisma/client";

const router = express.Router();
const prisma = new PrismaClient();

function maskEmail(email) {
  if (!email || !email.includes("@")) return email;
  const [user, domain] = email.split("@");
  if (user.length <= 2) return `${user[0]}***@${domain}`;
  return `${user.substring(0, 2)}***@${domain}`;
}

function checkConfig() {
  const testMode = process.env.EMAIL_TEST_MODE === "true";
  const smtpHost = process.env.SMTP_HOST;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const imapHost = process.env.IMAP_HOST;
  const imapUser = process.env.IMAP_USER;
  const imapPass = process.env.IMAP_PASS;
  const notifyEmail = process.env.NOTIFY_EMAIL;

  return {
    emailTestMode: testMode,
    realApplicationSendEnabled:
      process.env.REAL_APPLICATION_SEND_ENABLED === "true",
    smtpConfigured: !!(smtpHost && smtpUser && smtpPass),
    imapConfigured: !!(imapHost && imapUser && imapPass),
    notifyEmailConfigured: !!notifyEmail,
    smtpUserMasked: maskEmail(smtpUser),
    imapUserMasked: maskEmail(imapUser),
    monitorEnabled: process.env.REPLY_MONITOR_ENABLED === "true",
  };
}

router.get("/config-status", async (req, res) => {
  try {
    const config = checkConfig();
    res.json(config);
  } catch (error) {
    console.error("Failed to get config status:", error);
    res.status(500).json({
      success: false,
      error: "Failed to check configuration status",
    });
  }
});

router.post("/test-smtp", async (req, res) => {
  try {
    const testMode = process.env.EMAIL_TEST_MODE === "true";
    const notifyEmail = process.env.NOTIFY_EMAIL;

    if (testMode) {
      console.log("Test mode - simulating SMTP test");

      await prisma.emailNotification.create({
        data: {
          type: "sent",
          from: process.env.SMTP_USER || "test@example.com",
          to: notifyEmail || "test@example.com",
          subject: "[测试模式] SMTP 配置测试邮件",
          content: "这是一封 JobPilot SMTP 测试邮件（测试模式下未真实发送）",
          sentAt: new Date(),
        },
      });

      return res.json({
        success: true,
        message: "测试模式：SMTP 配置模拟测试成功（未真实发送）",
        testMode: true,
      });
    }

    if (
      !process.env.SMTP_HOST ||
      !process.env.SMTP_USER ||
      !process.env.SMTP_PASS
    ) {
      return res.status(400).json({
        success: false,
        error: "SMTP 配置不完整，请检查环境变量",
      });
    }

    if (!notifyEmail) {
      return res.status(400).json({
        success: false,
        error: "NOTIFY_EMAIL 未配置",
      });
    }

    console.log("Testing SMTP connection...");

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,
    });

    await transporter.verify();

    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: notifyEmail,
      subject: "JobPilot SMTP 配置测试邮件",
      text: `这是一封来自 JobPilot 的 SMTP 配置测试邮件。

如果收到此邮件，说明您的 SMTP 配置正确！

测试时间：${new Date().toLocaleString("zh-CN")}
发件人：${process.env.SMTP_USER}
SMTP 服务器：${process.env.SMTP_HOST}

---
此邮件由 JobPilot 自动发送`,
    });

    console.log("Test email sent:", info.messageId);

    await prisma.emailNotification.create({
      data: {
        type: "sent",
        from: process.env.SMTP_USER,
        to: notifyEmail,
        subject: "JobPilot SMTP 配置测试邮件",
        content: "这是一封来自 JobPilot 的 SMTP 配置测试邮件（已成功发送）",
        sentAt: new Date(),
      },
    });

    res.json({
      success: true,
      message: "SMTP 配置测试成功！测试邮件已发送到您的邮箱",
      messageId: info.messageId,
    });
  } catch (error) {
    console.error("SMTP test failed:", error);

    let errorMessage = "SMTP 配置测试失败";
    if (error.code === "ECONNREFUSED") {
      errorMessage = "无法连接到 SMTP 服务器，请检查 SMTP_HOST 和 SMTP_PORT";
    } else if (error.code === "EAUTH") {
      errorMessage = "SMTP 认证失败，请检查 SMTP_USER 和 SMTP_PASS";
    } else if (error.code === "ETIMEDOUT") {
      errorMessage = "SMTP 连接超时，请检查网络和服务器地址";
    } else if (error.message) {
      errorMessage = `SMTP 测试失败: ${error.message}`;
    }

    res.status(500).json({
      success: false,
      error: errorMessage,
      details: error.code,
    });
  }
});

router.post("/test-imap", async (req, res) => {
  try {
    const testMode = process.env.EMAIL_TEST_MODE === "true";

    if (testMode) {
      console.log("Test mode - simulating IMAP test");

      return res.json({
        success: true,
        message: "测试模式：IMAP 配置模拟测试成功（未真实连接）",
        testMode: true,
      });
    }

    if (
      !process.env.IMAP_HOST ||
      !process.env.IMAP_USER ||
      !process.env.IMAP_PASS
    ) {
      return res.status(400).json({
        success: false,
        error: "IMAP 配置不完整，请检查环境变量",
      });
    }

    console.log("Testing IMAP connection...");

    const client = new ImapFlow({
      host: process.env.IMAP_HOST,
      port: parseInt(process.env.IMAP_PORT || "993"),
      secure: process.env.IMAP_SECURE === "true",
      auth: {
        user: process.env.IMAP_USER,
        pass: process.env.IMAP_PASS,
      },
      logger: false,
      timeout: 10000,
    });

    try {
      await client.connect();
      console.log("IMAP connection successful");

      const lock = await client.getMailboxLock("INBOX");
      try {
        const info = await client.status("INBOX", {
          messages: true,
          unseen: true,
        });
        console.log("Mailbox info:", info);
      } finally {
        lock.release();
      }

      await client.logout();

      res.json({
        success: true,
        message: "IMAP 配置测试成功！能够成功连接邮箱服务器",
        mailboxInfo: {
          totalMessages: "可访问",
          hasUnread: "已检查",
        },
      });
    } catch (imapError) {
      let errorMessage = "IMAP 连接失败";
      if (imapError.code === "ECONNREFUSED") {
        errorMessage = "无法连接到 IMAP 服务器，请检查 IMAP_HOST 和 IMAP_PORT";
      } else if (imapError.code === "EAUTH") {
        errorMessage = "IMAP 认证失败，请检查 IMAP_USER 和 IMAP_PASS";
      } else if (imapError.message) {
        errorMessage = `IMAP 连接失败: ${imapError.message}`;
      }

      throw imapError;
    }
  } catch (error) {
    console.error("IMAP test failed:", error);

    let errorMessage = "IMAP 配置测试失败";
    if (error.code === "ECONNREFUSED") {
      errorMessage = "无法连接到 IMAP 服务器，请检查 IMAP_HOST 和 IMAP_PORT";
    } else if (error.code === "EAUTH") {
      errorMessage = "IMAP 认证失败，请检查 IMAP_USER 和 IMAP_PASS";
    } else if (error.code === "ETIMEDOUT") {
      errorMessage = "IMAP 连接超时，请检查网络和服务器地址";
    } else if (error.message) {
      errorMessage = `IMAP 测试失败: ${error.message}`;
    }

    res.status(500).json({
      success: false,
      error: errorMessage,
      details: error.code,
    });
  }
});

router.post("/send-test-application", async (req, res) => {
  try {
    const testMode = process.env.EMAIL_TEST_MODE === "true";
    const notifyEmail = process.env.NOTIFY_EMAIL;

    if (!notifyEmail) {
      return res.status(400).json({
        success: false,
        error: "NOTIFY_EMAIL 未配置，无法发送测试邮件",
      });
    }

    const testJob = {
      companyName: "测试公司（Test Company）",
      jobTitle: "测试岗位（Test Position）",
      hrEmail: "test@notify-email-only.com",
    };

    const greetingMessage =
      process.env.GREETING_MESSAGE || "您好，感谢您查看我的求职申请。";

    const portfolioUrl =
      process.env.PORTFOLIO_URL || "https://example.com/portfolio";
    const githubUrl =
      process.env.GITHUB_URL || "https://github.com/yourusername";

    const emailSubject = `【JobPilot 测试邮件】应聘 ${testJob.jobTitle} - ${testJob.companyName}`;

    const emailContent = `
========================================
这是一封 JobPilot 测试求职邮件
========================================
⚠️ 重要提示：这是一封测试邮件，不会投递到真实 HR！

公司名称：${testJob.companyName}
岗位名称：${testJob.jobTitle}

========================================
邮件正文
========================================

${greetingMessage}

我是一名有经验的 Web 开发工程师，对贵公司的 ${testJob.jobTitle} 岗位非常感兴趣。

【技能介绍】
- 前端：Vue.js, React, JavaScript, TypeScript, HTML5, CSS3
- 后端：Node.js, Express, Python, Django
- 数据库：MySQL, PostgreSQL, MongoDB
- 工具：Git, Docker, Webpack, Vite

【项目经验】
- 企业级 Web 应用开发
- 前后端分离架构
- 响应式界面设计
- API 接口开发

【作品集】
${portfolioUrl}

【GitHub】
${githubUrl}

附件：我的简历（测试模式下未真实附加）

========================================
感谢您的阅读！
========================================

---
此邮件由 JobPilot 自动发送（测试模式）
发送时间：${new Date().toLocaleString("zh-CN")}
========================================
`.trim();

    if (testMode) {
      console.log("Test mode - simulating test application email");

      await prisma.emailNotification.create({
        data: {
          type: "sent",
          from: process.env.SMTP_USER || "test@example.com",
          to: notifyEmail,
          subject: `[测试模式] ${emailSubject}`,
          content: emailContent,
          relatedJobId: null,
          sentAt: new Date(),
        },
      });

      return res.json({
        success: true,
        message: "测试模式：测试求职邮件模拟发送成功（未真实发送）",
        testMode: true,
        email: {
          to: notifyEmail,
          subject: emailSubject,
          content: emailContent,
        },
      });
    }

    if (
      !process.env.SMTP_HOST ||
      !process.env.SMTP_USER ||
      !process.env.SMTP_PASS
    ) {
      return res.status(400).json({
        success: false,
        error: "SMTP 配置不完整，请先完成 SMTP 配置测试",
      });
    }

    console.log("Sending test application email...");

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || "587"),
      secure: process.env.SMTP_SECURE === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 10000,
    });

    await transporter.verify();

    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || process.env.SMTP_USER,
      to: notifyEmail,
      subject: emailSubject,
      text: emailContent,
    });

    console.log("Test application email sent:", info.messageId);

    await prisma.emailNotification.create({
      data: {
        type: "sent",
        from: process.env.SMTP_USER,
        to: notifyEmail,
        subject: emailSubject,
        content: emailContent,
        relatedJobId: null,
        sentAt: new Date(),
      },
    });

    res.json({
      success: true,
      message: "测试求职邮件发送成功！请检查您的邮箱",
      messageId: info.messageId,
      note: "此邮件仅发送到您的通知邮箱，不是真实投递",
    });
  } catch (error) {
    console.error("Test application email failed:", error);

    let errorMessage = "测试求职邮件发送失败";
    if (error.code === "ECONNREFUSED") {
      errorMessage = "无法连接到 SMTP 服务器，请先完成 SMTP 配置测试";
    } else if (error.code === "EAUTH") {
      errorMessage = "SMTP 认证失败，请检查 SMTP 配置";
    } else if (error.message) {
      errorMessage = `发送失败: ${error.message}`;
    }

    res.status(500).json({
      success: false,
      error: errorMessage,
    });
  }
});

export default router;
