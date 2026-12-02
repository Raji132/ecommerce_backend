const passport = require("passport");
const { Strategy: GoogleStrategy } = require("passport-google-oauth20");
const { googleOAuthLoginService } = require("../service/auth.service");

function isGoogleOAuthConfigured() {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );
}

if (isGoogleOAuthConfigured()) {
  passport.use(
    new GoogleStrategy(
      {
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL:
          process.env.GOOGLE_CALLBACK_URL ||
          "http://localhost:5000/api/auth/google/callback",
        passReqToCallback: true,
      },
      async (req, _accessToken, _refreshToken, profile, done) => {
        try {
          const result = await googleOAuthLoginService(req.db, req.tenant, profile);
          done(null, result);
        } catch (error) {
          done(error, null);
        }
      }
    )
  );
}

module.exports = {
  passport,
  isGoogleOAuthConfigured,
};
