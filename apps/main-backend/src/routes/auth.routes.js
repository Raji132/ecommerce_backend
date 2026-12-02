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
const { passport, isGoogleOAuthConfigured } = require("../utils/passport");

const getFrontendBaseUrl = () =>
  (process.env.FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");

// Public endpoints
router.post("/register", validate(authValidator.register), registerController);
router.post("/login", validate(authValidator.login), loginController);
router.post("/forgot-password", validate(authValidator.forgotPassword), forgotPasswordController);
router.post("/verify-otp", validate(authValidator.verifyOtp), verifyOtpController);
router.post("/reset-password", validate(authValidator.resetPassword), resetPasswordController);

// Google OAuth endpoints
router.get("/google", (req, res, next) => {
  if (!isGoogleOAuthConfigured()) {
    const msg = encodeURIComponent(
      "Google sign-in is not configured yet. Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env."
    );
    return res.redirect(`${getFrontendBaseUrl()}/login?error=${msg}`);
  }

  return passport.authenticate("google", {
    session: false,
    scope: ["profile", "email"],
    state: req.tenant.shopCode,
  })(req, res, next);
});

router.get("/google/callback", (req, res, next) => {
  const frontendUrl = getFrontendBaseUrl();

  if (!isGoogleOAuthConfigured()) {
    const msg = encodeURIComponent("Google sign-in is not configured yet.");
    return res.redirect(`${frontendUrl}/login?error=${msg}`);
  }

  return passport.authenticate("google", { session: false }, (err, authResult) => {
    if (err || !authResult?.token) {
      const msg = encodeURIComponent(
        err?.message || "Google authentication failed. Please try again."
      );
      return res.redirect(`${frontendUrl}/login?error=${msg}`);
    }

    return res.redirect(
      `${frontendUrl}/auth-success?token=${encodeURIComponent(authResult.token)}`
    );
  })(req, res, next);
});

// Authenticated endpoints
router.get("/me", auth, getMeController);
router.post(
  "/change-password",
  auth,
  validate(authValidator.changePassword),
  changePasswordController
);

module.exports = router;
