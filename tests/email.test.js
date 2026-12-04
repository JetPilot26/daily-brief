import test from "node:test";
import assert from "node:assert/strict";
import { getEmailConfig, sendDailyTip } from "../src/sender.js";

const config = {
  sender: "ka3life04@gmail.com",
  appPassword: "test-app-password",
  recipient: "ka4life04@yahoo.com"
};

test("sends a daily tip with Gmail SMTP configuration and expected message headers", async () => {
  let transportOptions;
  let message;
  const result = await sendDailyTip("A practical health tip.", {
    config,
    createTransport(options) {
      transportOptions = options;
      return { async sendMail(mail) { message = mail; return { messageId: "test-id" }; } };
    }
  });

  assert.equal(transportOptions.host, "smtp.gmail.com");
  assert.equal(transportOptions.port, 587);
  assert.equal(transportOptions.secure, false);
  assert.equal(transportOptions.auth.user, config.sender);
  assert.equal(transportOptions.auth.pass, config.appPassword);
  assert.equal(message.from, config.sender);
  assert.equal(message.to, config.recipient);
  assert.equal(message.subject, "Your daily health tip");
  assert.equal(message.text, "A practical health tip.");
  assert.equal(result.messageId, "test-id");
});

test("sends a formatted HTML daily brief with its matching plain-text alternative", async () => {
  let message;
  const content = {
    subject: "Daily Brief: Health, AI & Markets",
    text: "Plain-text brief",
    html: "<html><body>Styled brief</body></html>"
  };
  await sendDailyTip(content, {
    config,
    createTransport: () => ({ async sendMail(mail) { message = mail; return { messageId: "brief-id" }; } })
  });

  assert.equal(message.subject, content.subject);
  assert.equal(message.text, content.text);
  assert.equal(message.html, content.html);
});

test("uses sender name in from field when provided", async () => {
  let message;
  const configWithName = { ...config, senderName: "Daily Brief Bot" };
  await sendDailyTip("Test tip", {
    config: configWithName,
    createTransport: () => ({ async sendMail(mail) { message = mail; return { messageId: "test-id" }; } })
  });

  assert.equal(message.from, '"Daily Brief Bot" <ka3life04@gmail.com>');
});

test("rejects missing SMTP credentials before creating a transport", async () => {
  let transportCreated = false;
  await assert.rejects(
    sendDailyTip("Tip", { config: { ...config, appPassword: "" }, createTransport() {
      transportCreated = true;
    } }),
    /SMTP sender and app password are required/
  );
  assert.equal(transportCreated, false);
});

test("loads sender credentials and recipient from environment variables", () => {
  assert.deepEqual(getEmailConfig({
    SMTP_EMAIL: " sender@gmail.com ",
    SMTP_APP_PASSWORD: "abcd efgh ijkl mnop",
    DAILY_EMAIL_TO: "recipient@yahoo.com"
  }), {
    sender: "sender@gmail.com",
    senderName: "",
    appPassword: "abcdefghijklmnop",
    recipient: "recipient@yahoo.com"
  });
});

test("loads sender name from environment variable", () => {
  assert.deepEqual(getEmailConfig({
    SMTP_EMAIL: "sender@gmail.com",
    SMTP_SENDER_NAME: "  My Daily Brief  ",
    SMTP_APP_PASSWORD: "password",
    DAILY_EMAIL_TO: "recipient@yahoo.com"
  }), {
    sender: "sender@gmail.com",
    senderName: "My Daily Brief",
    appPassword: "password",
    recipient: "recipient@yahoo.com"
  });
});

test("rejects a blank tip without sending email", async () => {
  let sent = false;
  await assert.rejects(
    sendDailyTip("  ", { config, createTransport: () => ({ async sendMail() { sent = true; } }) }),
    /tip must not be blank/i
  );
  assert.equal(sent, false);
});
