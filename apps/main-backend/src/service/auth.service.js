const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const AppError = require("../utils/AppError");
const catchAsyncPrismaError = require("../utils/catchAsyncPrismaError");
const { sendOTPEmail } = require("../utils/email");
const {
  splitFullName,
  normalizePhone,
  formatUserResponse,
} = require("../utils/userFormatter");

function signAccessToken(user, shopCode) {
  return jwt.sign(
    {
      id: user.id.toString(),
      email: user.email,
      role: user.role,
      shopCode,
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE_TIME || "7d" }
  );
}

const registerService = async (db, tenant, payload) => {
  try {
    const email = String(payload.email).trim().toLowerCase();
    const phone = normalizePhone(payload.phone ?? payload.phoneNumber);
    const { firstName, lastName } = splitFullName(
      payload.name,
      payload.firstName,
      payload.lastName
    );

    const existingUser = await db.user.findFirst({
      where: {
        OR: [{ email }, ...(phone ? [{ phone }] : [])],
      },
    });

    if (existingUser) {
      if (existingUser.email === email) {
        throw new AppError("An account with this email already exists.", 409);
      }
      if (phone && existingUser.phone === phone) {
        throw new AppError("An account with this phone number already exists.", 409);
      }
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);

    const user = await db.user.create({
      data: {
        firstName,
        lastName,
        email,
        phone,
        passwordHash,
        role: payload.role || "CUSTOMER",
        status: "ACTIVE",
        lastLoginAt: new Date(),
      },
    });

    const token = signAccessToken(user, tenant.shopCode);

    return {
      token,
      user: formatUserResponse(user),
    };
  } catch (error) {
    throw catchAsyncPrismaError(error);
  }
};

const loginService = async (db, tenant, payload) => {
  try {
    const email = String(payload.email).trim().toLowerCase();
    const user = await db.user.findUnique({ where: { email } });

    if (!user) {
      throw new AppError("Invalid email or password.", 401);
    }

    if (user.status !== "ACTIVE") {
      throw new AppError("Your account has been deactivated or blocked.", 403);
    }

    const isPasswordValid = await bcrypt.compare(payload.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError("Invalid email or password.", 401);
    }

    const updatedUser = await db.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const token = signAccessToken(updatedUser, tenant.shopCode);

    return {
      token,
      user: formatUserResponse(updatedUser),
    };
  } catch (error) {
    throw catchAsyncPrismaError(error);
  }
};

const forgotPasswordService = async (db, _tenant, payload) => {
  try {
    const email = String(payload.email).trim().toLowerCase();
    const user = await db.user.findUnique({ where: { email } });

    if (!user) {
      throw new AppError("No account found with that email address.", 404);
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await db.otpStore.updateMany({
      where: {
        email,
        purpose: "RESET_PASSWORD",
        isUsed: false,
      },
      data: { isUsed: true },
    });

    const createdOtp = await db.otpStore.create({
      data: {
        email,
        otp,
        purpose: "RESET_PASSWORD",
        expiresAt,
      },
    });

    try {
      await sendOTPEmail(email, otp);
    } catch (mailError) {
      await db.otpStore.delete({ where: { id: createdOtp.id } }).catch(() => {});
      throw mailError;
    }

    return {
      email,
      expiresAt,
    };
  } catch (error) {
    throw catchAsyncPrismaError(error);
  }
};

const verifyOtpService = async (db, tenant, payload) => {
  try {
    const email = String(payload.email).trim().toLowerCase();
    const otp = String(payload.otp).trim();

    const otpRecord = await db.otpStore.findFirst({
      where: {
        email,
        purpose: "RESET_PASSWORD",
        isUsed: false,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!otpRecord) {
      throw new AppError("Verification code expired or not found. Request a new one.", 400);
    }

    if (new Date() > new Date(otpRecord.expiresAt)) {
      throw new AppError("Verification code has expired. Please request a new one.", 400);
    }

    if (otpRecord.otp !== otp) {
      throw new AppError("Invalid 6-digit verification code.", 400);
    }

    await db.otpStore.update({
      where: { id: otpRecord.id },
      data: { isUsed: true },
    });

    const resetToken = jwt.sign(
      {
        email,
        purpose: "RESET_PASSWORD",
        shopCode: tenant.shopCode,
      },
      process.env.JWT_SECRET,
      { expiresIn: "15m" }
    );

    return {
      email,
      resetToken,
    };
  } catch (error) {
    throw catchAsyncPrismaError(error);
  }
};

const resetPasswordService = async (db, tenant, payload) => {
  try {
    let decoded;
    try {
      decoded = jwt.verify(payload.resetToken, process.env.JWT_SECRET);
    } catch {
      throw new AppError("Reset session has expired. Please verify your code again.", 401);
    }

    if (
      decoded.purpose !== "RESET_PASSWORD" ||
      (decoded.shopCode && decoded.shopCode !== tenant.shopCode)
    ) {
      throw new AppError("Invalid password reset token.", 403);
    }

    const user = await db.user.findUnique({ where: { email: decoded.email } });
    if (!user) {
      throw new AppError("Account not found.", 404);
    }

    const isSameAsOld = await bcrypt.compare(payload.password, user.passwordHash);
    if (isSameAsOld) {
      throw new AppError(
        "New password cannot be the same as your old password.",
        400
      );
    }

    const passwordHash = await bcrypt.hash(payload.password, 10);

    await db.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return { email: user.email };
  } catch (error) {
    throw catchAsyncPrismaError(error);
  }
};

const getMeService = async (db, userId) => {
  try {
    const user = await db.user.findUnique({
      where: { id: BigInt(userId) },
    });

    if (!user) {
      throw new AppError("User not found.", 404);
    }

    return formatUserResponse(user);
  } catch (error) {
    throw catchAsyncPrismaError(error);
  }
};

const changePasswordService = async (db, userId, payload) => {
  try {
    const user = await db.user.findUnique({
      where: { id: BigInt(userId) },
    });

    if (!user) {
      throw new AppError("User not found.", 404);
    }

    const valid = await bcrypt.compare(payload.currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError("Current password is incorrect.", 400);
    }

    const isSameAsOld = await bcrypt.compare(payload.newPassword, user.passwordHash);
    if (isSameAsOld) {
      throw new AppError(
        "New password cannot be the same as your old password.",
        400
      );
    }

    const passwordHash = await bcrypt.hash(payload.newPassword, 10);

    await db.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return { updated: true };
  } catch (error) {
    throw catchAsyncPrismaError(error);
  }
};

const googleOAuthLoginService = async (db, tenant, profile) => {
  try {
    const rawEmail = profile?.emails?.[0]?.value;
    if (!rawEmail) {
      throw new AppError("Google account did not provide an email address.", 400);
    }

    const email = String(rawEmail).trim().toLowerCase();
    const existingUser = await db.user.findUnique({ where: { email } });

    if (existingUser) {
      if (existingUser.status !== "ACTIVE") {
        throw new AppError("Your account has been deactivated or blocked.", 403);
      }

      const updatedUser = await db.user.update({
        where: { id: existingUser.id },
        data: {
          isEmailVerified: true,
          lastLoginAt: new Date(),
          ...(profile?.photos?.[0]?.value && !existingUser.profileImageUrl
            ? { profileImageUrl: profile.photos[0].value }
            : {}),
        },
      });

      const token = signAccessToken(updatedUser, tenant.shopCode);
      return { token, user: formatUserResponse(updatedUser) };
    }

    const { firstName, lastName } = splitFullName(
      profile.displayName || email.split("@")[0],
      profile.name?.givenName,
      profile.name?.familyName
    );

    const randomSecret = crypto.randomBytes(32).toString("hex");
    const passwordHash = await bcrypt.hash(randomSecret, 10);

    const user = await db.user.create({
      data: {
        firstName,
        lastName,
        email,
        passwordHash,
        profileImageUrl: profile.photos?.[0]?.value || null,
        role: "CUSTOMER",
        status: "ACTIVE",
        isEmailVerified: true,
        lastLoginAt: new Date(),
      },
    });

    const token = signAccessToken(user, tenant.shopCode);
    return { token, user: formatUserResponse(user) };
  } catch (error) {
    throw catchAsyncPrismaError(error);
  }
};

module.exports = {
  signAccessToken,
  registerService,
  loginService,
  forgotPasswordService,
  verifyOtpService,
  resetPasswordService,
  getMeService,
  changePasswordService,
  googleOAuthLoginService,
};
