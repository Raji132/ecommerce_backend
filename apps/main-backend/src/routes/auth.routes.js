const express = require("express");
const router = express.Router();
const validate = require("../validation");
const { authValidator } = require("../validation/auth.validation");
const {
  registerController,
  loginController,
  forgotPasswordController,
  verifyOtpController,
  resetPasswordController,
  getMeController,
  changePasswordController,
} = require("../controller/auth.controller");
const auth = require("../middleware/auth.middleware");

// Public endpoints
router.post("/register", validate(authValidator.register), registerController);
router.post("/login", validate(authValidator.login), loginController);
router.post("/forgot-password", validate(authValidator.forgotPassword), forgotPasswordController);
router.post("/verify-otp", validate(authValidator.verifyOtp), verifyOtpController);
router.post("/reset-password", validate(authValidator.resetPassword), resetPasswordController);

// Authenticated endpoints
router.get("/me", auth, getMeController);
router.post(
  "/change-password",
  auth,
  validate(authValidator.changePassword),
  changePasswordController
);

module.exports = router;
