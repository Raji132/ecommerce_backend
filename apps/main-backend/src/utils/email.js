const nodemailer = require("nodemailer");
const AppError = require("./AppError");

async function sendOTPEmail(to, otp) {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = Number(process.env.SMTP_PORT) || 587;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (!smtpHost || !smtpUser || !smtpPass) {
    throw new AppError(
      "Email service is not configured. Please set SMTP_HOST, SMTP_USER, and SMTP_PASS in .env.",
      500
    );
  }

  const transporter = nodemailer.createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: smtpPort === 465,
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || `"APEX Collectibles" <${smtpUser}>`,
    to,
    subject: "Your Password Reset Verification Code",
    html: `
      <div style="font-family: sans-serif; padding: 20px; max-width: 480px;">
        <h2 style="margin-bottom: 12px;">Password Reset Verification</h2>
        <p style="color: #4b5256;">Enter the 6-digit code below to reset your password:</p>
        <h1 style="letter-spacing: 6px; color: #ed3e29; margin: 18px 0;">${otp}</h1>
        <p style="color: #71787c; font-size: 13px;">This code is valid for 10 minutes. If you did not request a password reset, you can safely ignore this email.</p>
      </div>
    `,
  });

  return { delivered: true };
}

module.exports = {
  sendOTPEmail,
};
