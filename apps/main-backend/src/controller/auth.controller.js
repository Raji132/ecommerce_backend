const {
  registerService,
  loginService,
  forgotPasswordService,
  verifyOtpService,
  resetPasswordService,
  getMeService,
  changePasswordService,
} = require("../service/auth.service");
const catchAsync = require("../utils/catchAsync");

const registerController = catchAsync(async (req, res) => {
  const result = await registerService(req.db, req.tenant, req.body);
  res.status(201).json({
    message: "Registration successful",
    data: result,
  });
});

const loginController = catchAsync(async (req, res) => {
  const result = await loginService(req.db, req.tenant, req.body);
  res.status(200).json({
    message: "Login successful",
    data: result,
  });
});

const forgotPasswordController = catchAsync(async (req, res) => {
  const result = await forgotPasswordService(req.db, req.tenant, req.body);
  res.status(200).json({
    message: "Verification code sent successfully",
    data: result,
  });
});

const verifyOtpController = catchAsync(async (req, res) => {
  const result = await verifyOtpService(req.db, req.tenant, req.body);
  res.status(200).json({
    message: "Verification code confirmed",
    data: result,
  });
});

const resetPasswordController = catchAsync(async (req, res) => {
  const result = await resetPasswordService(req.db, req.tenant, req.body);
  res.status(200).json({
    message: "Password reset successful",
    data: result,
  });
});

const getMeController = catchAsync(async (req, res) => {
  const result = await getMeService(req.db, req.user.id);
  res.status(200).json({
    message: "User profile fetched successfully",
    data: result,
  });
});

const changePasswordController = catchAsync(async (req, res) => {
  const result = await changePasswordService(req.db, req.user.id, req.body);
  res.status(200).json({
    message: "Password updated successfully",
    data: result,
  });
});

module.exports = {
  registerController,
  loginController,
  forgotPasswordController,
  verifyOtpController,
  resetPasswordController,
  getMeController,
  changePasswordController,
};
