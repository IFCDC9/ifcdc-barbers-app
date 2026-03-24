import { useEffect, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

declare global {
  interface Window {
    paypal?: any;
  }
}

interface PayPalCheckoutButtonProps {
  serviceId: string;
  depositOnly?: boolean;
  email?: string;
  phone?: string;
  date?: string;
  onSuccess?: (details: any) => void;
  onError?: (error: any) => void;
}

export function PayPalCheckoutButton({ serviceId, depositOnly = false, email, phone, date, onSuccess, onError }: PayPalCheckoutButtonProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [sdkReady, setSdkReady] = useState(false);
  const { toast } = useToast();

  const { data: clientData } = useQuery<{ clientId: string }>({
    queryKey: ["/api/paypal/client-id"],
  });

  useEffect(() => {
    if (!clientData?.clientId) return;

    const existingScript = document.querySelector('script[src*="paypal.com/sdk/js"]');
    if (existingScript) {
      setSdkReady(true);
      return;
    }

    const script = document.createElement("script");
    script.src = `https://www.paypal.com/sdk/js?client-id=${clientData.clientId}&currency=USD`;
    script.async = true;
    script.onload = () => setSdkReady(true);
    script.onerror = () => {
      toast({ title: "Failed to load PayPal", variant: "destructive" });
    };
    document.body.appendChild(script);

    return () => {
      if (script.parentNode) {
        script.parentNode.removeChild(script);
      }
    };
  }, [clientData?.clientId, toast]);

  useEffect(() => {
    if (!sdkReady || !window.paypal || !containerRef.current) return;

    containerRef.current.innerHTML = "";

    window.paypal.Buttons({
      createOrder: async () => {
        const res = await fetch("/api/paypal/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ serviceId, depositOnly }),
        });
        const data = await res.json();
        return data.id;
      },
      onApprove: async (data: any) => {
        const res = await fetch(`/api/paypal/capture-order/${data.orderID}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, phone, date, serviceId, depositOnly }),
        });
        const details = await res.json();
        toast({ title: "Payment completed. Appointment confirmed." });
        onSuccess?.(details);
      },
      onError: (err: any) => {
        console.error("PayPal error:", err);
        toast({ title: "Payment failed", variant: "destructive" });
        onError?.(err);
      },
    }).render(containerRef.current);
  }, [sdkReady, serviceId, depositOnly, email, phone, date, onSuccess, onError, toast]);

  if (!clientData?.clientId) {
    return <div className="text-muted-foreground text-sm">Loading payment options...</div>;
  }

  return <div ref={containerRef} data-testid="paypal-checkout-button-container" />;
}
