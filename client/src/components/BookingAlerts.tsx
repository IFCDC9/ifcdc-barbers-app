import { useEffect } from "react";
import { useWebSocket } from "@/hooks/use-websocket";
import { useToast } from "@/hooks/use-toast";
import { useUser } from "@/hooks/use-auth";
import { queryClient } from "@/lib/queryClient";

export function BookingAlerts() {
  const { data: user } = useUser();
  const { subscribe, isConnected } = useWebSocket(user?.id);
  const { toast } = useToast();

  useEffect(() => {
    if (!isConnected) return;

    const unsubscribe = subscribe("booking:created", (data) => {
      toast({
        title: "New Booking!",
        description: data.message || `${data.clientName} booked ${data.serviceName}`,
      });

      queryClient.invalidateQueries({ queryKey: ["/api/appointments"] });
      queryClient.invalidateQueries({ queryKey: ["/api/bookings"] });
    });

    return unsubscribe;
  }, [isConnected, subscribe, toast]);

  return null;
}
