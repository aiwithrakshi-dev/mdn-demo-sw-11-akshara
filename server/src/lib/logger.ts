// Design and developed by https://www.mydesignnexus.in/ | Contact Us (WhatsApp): +91 8861 241984
import pino from "pino";

export const logger = pino({
  level: process.env.LOG_LEVEL || "info",
  redact: {
    paths: [
      "req.headers.cookie",
      "req.headers.authorization",
      "password",
      "passwordHash",
      "nickname",
      "childId",
      "child_id",
      "parentContact",
      "parentContactEnc",
      "token",
      "tokenHash",
    ],
    censor: "[REDACTED]",
  },
});
