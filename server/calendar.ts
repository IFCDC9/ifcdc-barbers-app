import ics, { EventAttributes } from "ics";
import { buildDynamicMapPinLink } from "./mapPin";

interface ICSDetails {
  date: string;
  service: string;
}

export const generateICS = ({ date, service }: ICSDetails): string => {
  return `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
SUMMARY:IFCDC Barbers App – Appointment
DTSTART:${date.replace(/-/g, "")}T100000
DTEND:${date.replace(/-/g, "")}T110000
DESCRIPTION:Service provided by IFCDC Barbers App – ${service}
END:VEVENT
END:VCALENDAR
`;
};

interface BookingICSParams {
  id: string;
  service: string;
  clientName: string;
  barber: string;
  start: [number, number, number, number, number]; // [YYYY, MM, DD, HH, MM]
  end: [number, number, number, number, number];
}

export async function buildICS(booking: BookingICSParams): Promise<string> {
  const mapLink = await buildDynamicMapPinLink();
  
  const { error, value } = ics.createEvent({
    title: `Barber Appointment – ${booking.service}`,
    description: `Tap for meeting location:\n${mapLink}`,
    location: "Map Pin Only",
    start: booking.start,
    end: booking.end,
    uid: `booking-${booking.id}@ifcdc`
  });
  if (error) throw error;
  return value as string;
}

interface CalendarInviteParams {
  title: string;
  description: string;
  start: [number, number, number, number, number]; // [YYYY, M, D, H, M]
  duration: { hours?: number; minutes?: number };
}

export const createCalendarInvite = ({ title, description, start, duration }: CalendarInviteParams): Promise<string> => {
  return new Promise((resolve, reject) => {
    const event: EventAttributes = {
      title,
      description,
      start,
      duration,
    };

    ics.createEvent(event, (error, value) => {
      if (error) reject(error);
      else resolve(value);
    });
  });
};
