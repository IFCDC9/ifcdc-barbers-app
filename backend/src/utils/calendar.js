const { google } = require('googleapis');

const createCalendarEvent = async (accessToken, appointment) => {
  const auth = new google.auth.OAuth2();
  auth.setCredentials({ access_token: accessToken });

  const calendar = google.calendar({ version: 'v3', auth });

  const event = await calendar.events.insert({
    calendarId: 'primary',
    resource: {
      summary: 'IFCDC Barbers Appointment',
      start: { dateTime: appointment.start_time },
      end: { dateTime: appointment.end_time }
    }
  });

  return event.data.id;
};

module.exports = { createCalendarEvent };
