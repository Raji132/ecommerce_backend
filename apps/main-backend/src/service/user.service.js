const AppError = require("../utils/AppError");
const catchAsyncPrismaError = require("../utils/catchAsyncPrismaError");
const {
  splitFullName,
  normalizePhone,
  formatUserResponse,
} = require("../utils/userFormatter");

const getUserProfileService = async (db, userId) => {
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

const updateUserProfileService = async (db, userId, payload) => {
  try {
    const updateData = {};

    if (payload.name !== undefined || payload.firstName !== undefined) {
      const { firstName, lastName } = splitFullName(
        payload.name,
        payload.firstName,
        payload.lastName
      );
      updateData.firstName = firstName;
      updateData.lastName = lastName;
    } else if (payload.lastName !== undefined) {
      updateData.lastName = payload.lastName ? String(payload.lastName).trim() : null;
    }

    if (payload.phone !== undefined || payload.phoneNumber !== undefined) {
      updateData.phone = normalizePhone(payload.phone ?? payload.phoneNumber);
    }

    if (payload.gender !== undefined) {
      updateData.gender = payload.gender || null;
    }

    if (payload.dateOfBirth !== undefined) {
      updateData.dateOfBirth = payload.dateOfBirth ? new Date(payload.dateOfBirth) : null;
    }

    if (payload.profileImageUrl !== undefined) {
      updateData.profileImageUrl = payload.profileImageUrl || null;
    }

    const updatedUser = await db.user.update({
      where: { id: BigInt(userId) },
      data: updateData,
    });

    return formatUserResponse(updatedUser);
  } catch (error) {
    throw catchAsyncPrismaError(error);
  }
};

module.exports = {
  getUserProfileService,
  updateUserProfileService,
};
