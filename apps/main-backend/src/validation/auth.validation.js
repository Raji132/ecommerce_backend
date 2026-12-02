const Joi = require("joi");

const registerSchema = Joi.object({
  name: Joi.string().trim().min(2).max(150).optional(),
  firstName: Joi.string().trim().min(1).max(100).optional(),
  lastName: Joi.string().trim().max(100).allow("", null).optional(),
  email: Joi.string().trim().email().required(),
  phone: Joi.string().trim().allow("", null).optional(),
  phoneNumber: Joi.string().trim().allow("", null).optional(),
  password: Joi.string().min(8).required().messages({
    "string.min": "Password must be at least 8 characters long",
  }),
  role: Joi.string().valid("CUSTOMER", "ADMIN").optional().default("CUSTOMER"),
}).or("name", "firstName");

const loginSchema = Joi.object({
  email: Joi.string().trim().email().required(),
  password: Joi.string().required(),
});

const forgotPasswordSchema = Joi.object({
  email: Joi.string().trim().email().required(),
});

const verifyOtpSchema = Joi.object({
  email: Joi.string().trim().email().required(),
  otp: Joi.string()
    .trim()
    .pattern(/^\d{6}$/)
    .required()
    .messages({
      "string.pattern.base": "Verification code must be a 6-digit number",
    }),
});

const resetPasswordSchema = Joi.object({
  resetToken: Joi.string().required(),
  password: Joi.string().min(8).required().messages({
    "string.min": "Password must be at least 8 characters long",
  }),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: Joi.string().min(8).required().messages({
    "string.min": "New password must be at least 8 characters long",
  }),
});

module.exports = {
  authValidator: {
    register: registerSchema,
    login: loginSchema,
    forgotPassword: forgotPasswordSchema,
    verifyOtp: verifyOtpSchema,
    resetPassword: resetPasswordSchema,
    changePassword: changePasswordSchema,
  },
};
