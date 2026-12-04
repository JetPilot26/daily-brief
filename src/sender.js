import nodemailer from "nodemailer";

export function getEmailConfig(env = process.env) {
  return {
    sender: env.SMTP_EMAIL?.trim() ?? "",
    senderName: env.SMTP_SENDER_NAME?.trim() ?? "",
    appPassword: env.SMTP_APP_PASSWORD?.replace(/\s/g, "") ?? "",
    recipient: env.DAILY_EMAIL_TO?.trim() || "ka4life04@yahoo.com"
  };
}

export async function sendDailyTip(content, { config = getEmailConfig(), createTransport = nodemailer.createTransport } = {}) {
  let subject, text, html;

  if (typeof content === "string") {
    if (!content.trim()) {
      throw new Error("Daily tip must not be blank.");
    }
    subject = "Your daily health tip";
    text = content.trim();
    html = undefined;
  } else if (content && typeof content === "object") {
    if (!content.text?.trim()) {
      throw new Error("Daily brief text must not be blank.");
    }
    subject = content.subject || "Daily Brief";
    text = content.text.trim();
    html = content.html;
  } else {
    throw new Error("Daily content must be a string or an object with text/html.");
  }

  if (!config.sender || !config.appPassword) {
    throw new Error("SMTP sender and app password are required.");
  }
  if (!config.recipient) {
    throw new Error("Daily email recipient is required.");
  }

  const transport = createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    requireTLS: true,
    auth: { user: config.sender, pass: config.appPassword }
  });

  const from = config.senderName ? `"${config.senderName}" <${config.sender}>` : config.sender;

  return transport.sendMail({
    from,
    to: config.recipient,
    subject,
    text,
    html
  });
}
