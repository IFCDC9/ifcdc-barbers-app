import { Router, Request } from "express";
import passport from "passport";
import { Strategy as GoogleStrategy } from "passport-google-oauth20";
import { google } from "googleapis";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { storage } from "../storage";
import { api } from "@shared/routes";
import { ADMIN_EMAIL } from "../../config/auth.js";

const JWT_SECRET = process.env.JWT_SECRET || "fallback-dev-secret-change-in-production";

function generateToken(user: { id: number; role: string }) {
  return jwt.sign(
    { userId: user.id, role: user.role },
    JWT_SECRET,
    { expiresIn: "7d" }
  );
}

const router = Router();

function getCallbackUrl(req?: Request): string {
  if (req) {
    const protocol = req.get('x-forwarded-proto') || req.protocol || 'https';
    const host = req.get('host');
    if (host) {
      return `${protocol}://${host}/auth/google/callback`;
    }
  }
  if (process.env.REPLIT_DEV_DOMAIN) {
    return `https://${process.env.REPLIT_DEV_DOMAIN}/auth/google/callback`;
  }
  if (process.env.REPLIT_DOMAINS) {
    const domains = process.env.REPLIT_DOMAINS.split(',');
    return `https://${domains[0]}/auth/google/callback`;
  }
  return '/auth/google/callback';
}

export function setupGoogleStrategy() {
  if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
    console.log('Google OAuth configured with dynamic callback URL');
    
    passport.use(
      new GoogleStrategy(
        {
          clientID: process.env.GOOGLE_CLIENT_ID,
          clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          callbackURL: getCallbackUrl(),
          passReqToCallback: true,
        },
        async (req: Request, accessToken: string, refreshToken: string, profile: any, done: any) => {
          try {
            const googleId = profile.id;
            const email = profile.emails?.[0]?.value;

            console.log("GOOGLE USER PAYLOAD:", { googleId, email, displayName: profile.displayName });

            if (!email) {
              return done(new Error("No email found from Google"), undefined);
            }

            // Restrict access to admin email only
            if (email !== ADMIN_EMAIL) {
              return done(new Error("Access denied. Only authorized users can sign in."), undefined);
            }

            let user = await storage.getUserByGoogleId(googleId);

            // Admin email always gets admin role
            const isAdminEmail = email === ADMIN_EMAIL;

            if (!user) {
              user = await storage.getUserByEmail(email);
              if (user) {
                user = await storage.updateUser(user.id, {
                  googleAccessToken: accessToken,
                  googleRefreshToken: refreshToken,
                  authProvider: "google",
                  role: isAdminEmail ? "admin" : user.role,
                });
              } else {
                user = await storage.createUser({
                  email,
                  googleId,
                  username: profile.displayName,
                  password: null,
                  authProvider: "google",
                  role: isAdminEmail ? "admin" : "client",
                  isActive: true,
                  googleAccessToken: accessToken,
                  googleRefreshToken: refreshToken,
                });
              }
            } else {
              user = await storage.updateUser(user.id, {
                googleAccessToken: accessToken,
                googleRefreshToken: refreshToken,
                role: isAdminEmail ? "admin" : user.role,
              });
            }
            return done(null, user);
          } catch (err) {
            return done(err as Error, undefined);
          }
        }
      )
    );
  } else {
    console.warn("Missing GOOGLE_CLIENT_ID or GOOGLE_CLIENT_SECRET. Google Auth will not work.");
  }
}

function sanitizeUser(user: any) {
  const { password, googleAccessToken, googleRefreshToken, ...safeUser } = user;
  return safeUser;
}

router.post(api.auth.register.path, async (req, res) => {
  try {
    const { email, password, username } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }

    const existingUser = await storage.getUserByEmail(email);
    if (existingUser) {
      return res.status(400).json({ message: "An account with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    
    const allUsers = await storage.getAllUsers();
    const isFirstUser = allUsers.length === 0;
    
    const user = await storage.createUser({
      email,
      password: hashedPassword,
      username: username || email.split("@")[0],
      authProvider: "email",
      role: isFirstUser ? "admin" : "client",
      isActive: true,
    });

    req.login(user, (err) => {
      if (err) {
        return res.status(500).json({ message: "Failed to log in after registration" });
      }
      const token = generateToken(user);
      res.status(201).json({ ...sanitizeUser(user), token });
    });
  } catch (err: any) {
    console.error("Registration error:", err);
    res.status(500).json({ message: "Registration failed" });
  }
});

router.post(api.auth.login.path, async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password are required" });
    }

    const user = await storage.getUserByEmail(email);
    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: "Account is deactivated" });
    }

    if (!user.password) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    req.login(user, (err) => {
      if (err) {
        return res.status(500).json({ message: "Login failed" });
      }
      const token = generateToken(user);
      res.json({ ...sanitizeUser(user), token });
    });
  } catch (err: any) {
    console.error("Login error:", err);
    res.status(500).json({ message: "Login failed" });
  }
});

router.post("/auth/google/mobile", async (req, res) => {
  try {
    const { idToken, accessToken } = req.body;

    if (!idToken) {
      return res.status(400).json({ message: "idToken is required" });
    }

    const oauth2Client = new google.auth.OAuth2(process.env.GOOGLE_CLIENT_ID);
    const ticket = await oauth2Client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID,
    });

    const payload = ticket.getPayload();
    if (!payload || !payload.email || !payload.sub) {
      return res.status(400).json({ message: "Invalid token payload" });
    }

    const googleId = payload.sub;
    const email = payload.email;

    console.log("GOOGLE USER PAYLOAD (mobile):", { googleId, email, name: payload.name });

    // Restrict access to admin email only
    if (email !== ADMIN_EMAIL) {
      return res.status(403).json({ message: "Access denied. Only authorized users can sign in." });
    }

    let user = await storage.getUserByGoogleId(googleId);

    // Check if this is the admin email
    const isAdminEmail = email === ADMIN_EMAIL;

    if (!user) {
      user = await storage.getUserByEmail(email);
      if (user) {
        user = await storage.updateUser(user.id, {
          googleAccessToken: accessToken,
          authProvider: "google",
          role: isAdminEmail ? "admin" : user.role,
        });
      } else {
        user = await storage.createUser({
          email,
          googleId,
          username: payload.name || email.split("@")[0],
          password: null,
          authProvider: "google",
          role: isAdminEmail ? "admin" : "client",
          isActive: true,
          googleAccessToken: accessToken,
        });
      }
    } else {
      user = await storage.updateUser(user.id, {
        googleAccessToken: accessToken,
        role: isAdminEmail ? "admin" : user.role,
      });
    }

    req.login(user, (err) => {
      if (err) {
        return res.status(500).json({ message: "Login failed" });
      }
      const token = generateToken(user);
      res.json({ ...sanitizeUser(user), token });
    });
  } catch (err: any) {
    console.error("Mobile auth error:", err);
    res.status(401).json({ message: "Invalid token" });
  }
});

router.get(api.auth.google.path, (req, res, next) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(503).json({ message: "Google OAuth is not configured. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET." });
  }
  const callbackURL = getCallbackUrl(req);
  console.log('Initiating Google OAuth with callback:', callbackURL);
  
  passport.authenticate("google", { 
    scope: [
      "https://www.googleapis.com/auth/userinfo.email",
      "https://www.googleapis.com/auth/calendar",
      "profile"
    ],
    accessType: "offline",
    prompt: "consent",
    callbackURL: callbackURL
  })(req, res, next);
});

router.get(
  api.auth.callback.path,
  (req, res, next) => {
    if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
      return res.redirect("/login");
    }
    const callbackURL = getCallbackUrl(req);
    passport.authenticate("google", { 
      failureRedirect: "/login",
      callbackURL: callbackURL
    })(req, res, next);
  },
  (req, res) => {
    const user = req.user as any;
    console.log("GOOGLE USER:", user?.email);
    
    // Session is already created by Passport
    // Redirect admin to dashboard
    res.redirect("/dashboard");
  }
);

router.get(api.auth.me.path, (req, res) => {
  if (req.isAuthenticated()) {
    res.json(sanitizeUser(req.user));
  } else {
    res.status(401).json({ message: "Unauthorized" });
  }
});

router.post(api.auth.logout.path, (req, res, next) => {
  req.logout((err) => {
    if (err) return next(err);
    res.sendStatus(200);
  });
});

export default router;
