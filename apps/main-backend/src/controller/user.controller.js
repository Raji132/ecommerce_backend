const {
  getUserProfileService,
  updateUserProfileService,
} = require("../service/user.service");
const catchAsync = require("../utils/catchAsync");

const getProfileController = catchAsync(async (req, res) => {
  const result = await getUserProfileService(req.db, req.user.id);
  res.status(200).json({
    message: "Profile retrieved successfully",
    data: result,
  });
});

const updateProfileController = catchAsync(async (req, res) => {
  const result = await updateUserProfileService(req.db, req.user.id, req.body);
  res.status(200).json({
    message: "Profile updated successfully",
    data: result,
  });
});

module.exports = {
  getProfileController,
  updateProfileController,
};
