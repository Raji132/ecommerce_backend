const express = require("express");
const router = express.Router();
const validate = require("../validation");
const { userValidator } = require("../validation/user.validation");
const {
  getProfileController,
  updateProfileController,
} = require("../controller/user.controller");
const auth = require("../middleware/auth.middleware");

router.get("/profile", auth, getProfileController);
router.put(
  "/profile",
  auth,
  validate(userValidator.updateProfile),
  updateProfileController
);

module.exports = router;
