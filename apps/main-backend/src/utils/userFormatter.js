const AppError = require("./AppError");

function splitFullName(name, firstName, lastName) {
  if (firstName && String(firstName).trim()) {
    return {
      firstName: String(firstName).trim(),
      lastName: lastName && String(lastName).trim() ? String(lastName).trim() : null,
    };
  }

  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return {
    firstName: parts[0] || "Collector",
    lastName: parts.length > 1 ? parts.slice(1).join(" ") : null,
  };
}

function normalizePhone(rawPhone) {
  if (rawPhone === undefined || rawPhone === null || String(rawPhone).trim() === "") {
    return null;
  }

  const digits = String(rawPhone).replace(/\D/g, "");
  if (!/^[0-9]{10,15}$/.test(digits)) {
    throw new AppError("Phone number must contain 10 to 15 digits.", 400);
  }
  return digits;
}

function formatUserResponse(user) {
  if (!user) return null;
  const fullName = [user.firstName, user.lastName].filter(Boolean).join(" ");
  return {
    id: user.id.toString(),
    firstName: user.firstName,
    lastName: user.lastName,
    name: fullName,
    email: user.email,
    phone: user.phone,
    gender: user.gender || null,
    dateOfBirth: user.dateOfBirth || null,
    profileImageUrl: user.profileImageUrl || null,
    role: user.role,
    status: user.status,
    isEmailVerified: user.isEmailVerified,
    isPhoneVerified: user.isPhoneVerified,
    lastLoginAt: user.lastLoginAt || null,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

module.exports = {
  splitFullName,
  normalizePhone,
  formatUserResponse,
};
