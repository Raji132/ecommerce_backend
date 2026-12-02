const Joi = require("joi");

const updateProfileSchema = Joi.object({
  name: Joi.string().trim().min(2).max(150).optional(),
  firstName: Joi.string().trim().min(1).max(100).optional(),
  lastName: Joi.string().trim().max(100).allow("", null).optional(),
  phone: Joi.string().trim().allow("", null).optional(),
  phoneNumber: Joi.string().trim().allow("", null).optional(),
  gender: Joi.string().valid("MALE", "FEMALE", "OTHER").allow(null, "").optional(),
  dateOfBirth: Joi.date().iso().allow(null, "").optional(),
  profileImageUrl: Joi.string().uri().allow(null, "").optional(),
});

module.exports = {
  userValidator: {
    updateProfile: updateProfileSchema,
  },
};
