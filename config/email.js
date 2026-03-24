export const emailConfig = {
  user: process.env.EMAIL_USER,
  pass: process.env.EMAIL_PASS,
};

console.log("Email config loaded for:", emailConfig.user);
