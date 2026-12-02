const logger = require("./logger");

async function sendOTPEmail(to, otp) {
  const smtpHost = process.env.SMTP_HOST;
  const smtpPort = process.env.SMTP_PORT;
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;

  if (smtpHost && smtpUser && smtpPass) {
    // Lazy-require nodemailer only if SMTP is configured
    const nodemailer = require("nodemailer");
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(smtpPort) || 587,
      secure: Number(smtpPort) === 465,
      auth: {
        user: smtpUser,
        pass: smtpPass,
      },
    });

    await transporter.sendMail({
      from: process.env.EMAIL_FROM || `"APEX Collectibles" <${smtpUser}>`,
      to,
      subject: "Your Verification Code",
      html: `
        <div style="font-family: sans-serif; padding: 20px;">
          <h2>Verification Code</h2>
          <p>Use the 6-digit code below to reset your password:</p>
          <h1 style="letter-spacing: 6px; color: #ed3e29;">${otp}</h1>
          <p>This code is valid for 10 minutes.</p>
        </div>
      `,
    });

    return { delivered: true };
  }

  logger.info(`[DEV OTP] Email: ${to} | Code: ${otp}`);
  return { delivered: false, devOtp: otp };
}

module.exports = {
  sendOTPEmail,
};
