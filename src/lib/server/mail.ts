import nodemailer from "nodemailer";

// Any SMTP service works: Resend, Brevo, Postmark, Gmail and others.

/** The site's public address, used to build links in emails. */
const appUrl = () => process.env.APP_URL?.replace(/\/+$/, "");

export const hasMail = () =>
  Boolean(process.env.SMTP_URL && process.env.MAIL_FROM && appUrl());

export async function sendPasswordReset(to: string, name: string, token: string) {
  const link = `${appUrl()}/reset?token=${encodeURIComponent(token)}`;
  const transport = nodemailer.createTransport(process.env.SMTP_URL!);
  await transport.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject: "Reset your Rohtwins password",
    text: `Hi ${name},\n\nUse this link to choose a new password. It works once and expires in 1 hour.\n\n${link}\n\nIf you did not ask for this, you can ignore this email. Your password stays the same.`,
  });
}
