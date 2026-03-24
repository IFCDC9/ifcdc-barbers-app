import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Clock } from "lucide-react";
import type { Availability } from "@shared/schema";

const DAYS_OF_WEEK = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

function formatTime(time: string): string {
  const [hours, minutes] = time.split(":");
  const hour = parseInt(hours, 10);
  const ampm = hour >= 12 ? "PM" : "AM";
  const formattedHour = hour % 12 || 12;
  return `${formattedHour}:${minutes} ${ampm}`;
}

export default function AvailabilityPage() {
  const { data: availabilityList, isLoading } = useQuery<Availability[]>({
    queryKey: ["/availability"],
  });

  const groupedByDay = availabilityList?.reduce(
    (acc, slot) => {
      const day = slot.dayOfWeek;
      if (!acc[day]) {
        acc[day] = [];
      }
      acc[day].push(slot);
      return acc;
    },
    {} as Record<number, Availability[]>
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading availability...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold text-foreground mb-2">
            Availability
          </h1>
          <p className="text-muted-foreground">
            View our weekly schedule and available hours.
          </p>
        </div>

        <div className="grid gap-4">
          {DAYS_OF_WEEK.map((dayName, dayIndex) => {
            const slots = groupedByDay?.[dayIndex] || [];
            const enabledSlots = slots.filter((s) => s.isActive);

            return (
              <Card key={dayIndex} className="glass-card">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-medium flex items-center gap-2">
                    <Clock className="w-4 h-4 text-primary" />
                    {dayName}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {enabledSlots.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {enabledSlots.map((slot) => (
                        <span
                          key={slot.id}
                          className="inline-flex items-center px-3 py-1 rounded-md bg-primary/10 text-primary text-sm font-medium"
                          data-testid={`slot-${slot.id}`}
                        >
                          {formatTime(slot.startTime)} - {formatTime(slot.endTime)}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground text-sm">Closed</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>

        {(!availabilityList || availabilityList.length === 0) && (
          <Card className="mt-8 glass-card">
            <CardContent className="py-8 text-center">
              <p className="text-muted-foreground">
                No availability schedule has been set up yet.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
