const twilio = require('twilio');

const client = twilio(
  process.env.TWILIO_SID,
  process.env.TWILIO_AUTH
);

exports.sendSMS = (to, message) => {
  return client.messages.create({
    from: process.env.TWILIO_PHONE,
    to,
    body: message
  });
};
