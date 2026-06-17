import nodemailer, { type Transport } from "nodemailer";
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { env } from "../config/env.js";

type MailAddress = string | { address: string; name?: string };

interface MailPayload {
  to: string;
  subject: string;
  text: string;
  html: string;
}

// Dev transport: writes each outgoing email to a JSON file in the outbox dir
// and echoes a summary (including the verification link) to stdout. This makes
// the flow testable without a real SMTP server.
class FileOutboxTransport implements Transport {
  public name = "file-outbox";
  public version = "1.0.0";

  private outboxDir: string;

  constructor(outboxDir: string) {
    this.outboxDir = path.resolve(outboxDir);
    fs.mkdirSync(this.outboxDir, { recursive: true });
  }

  send(
    mail: { data: { to?: MailAddress | MailAddress[]; from?: MailAddress; subject?: string; text?: unknown; html?: unknown } },
    callback: (err: Error | null, info: { messageId: string; envelope: unknown; response: string }) => void,
  ): void {
    try {
      const to = Array.isArray(mail.data.to) ? mail.data.to[0] : mail.data.to;
      const toAddress = typeof to === "string" ? to : to?.address ?? "unknown";
      const text = typeof mail.data.text === "string" ? mail.data.text : "";
      const html = typeof mail.data.html === "string" ? mail.data.html : "";
      const payload: MailPayload = {
        to: toAddress,
        subject: mail.data.subject ?? "",
        text,
        html,
      };

      const id = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}`;
      const file = path.join(this.outboxDir, `${id}.json`);
      fs.writeFileSync(file, JSON.stringify(payload, null, 2), "utf8");

      const linkMatch = payload.text.match(/https?:\/\/\S+/);
      console.log(`\n[MAIL] to=${toAddress} subject="${payload.subject}"`);
      console.log(`[MAIL] outbox file: ${file}`);
      if (linkMatch) {
        console.log(`[MAIL] link: ${linkMatch[0]}\n`);
      }

      callback(null, {
        messageId: `<${id}@file-outbox.local>`,
        envelope: { from: typeof mail.data.from === "string" ? mail.data.from : mail.data.from?.address, to: [toAddress] },
        response: "queued to file outbox",
      });
    } catch (err) {
      callback(err as Error, { messageId: "", envelope: {}, response: "" });
    }
  }
}

function createTransport() {
  if (env.mail.host && env.mail.user) {
    return nodemailer.createTransport({
      host: env.mail.host,
      port: env.mail.port,
      secure: env.mail.port === 465,
      auth: { user: env.mail.user, pass: env.mail.pass },
    });
  }
  return nodemailer.createTransport(new FileOutboxTransport(env.mail.devOutbox));
}

const transporter = createTransport();

export async function sendMail(payload: MailPayload): Promise<void> {
  await transporter.sendMail({
    from: env.mail.from,
    to: payload.to,
    subject: payload.subject,
    text: payload.text,
    html: payload.html,
  });
}
