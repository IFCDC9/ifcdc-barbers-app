import express from "express";
import paypalClient from "../paypalClient";
import paypal from "@paypal/checkout-server-sdk";
import { services } from "@shared/services";
import { sendReceiptEmail } from "../email";
import { sendSMS } from "../sms";
import { generateICS } from "../calendar";
import { generatePayPalReceipt } from "../utils/pdf-receipt";

const router = express.Router();

const bookings = new Map<string, { date: string; service: string }>();

router.get("/api/paypal/client-id", (req, res) => {
  res.json({ clientId: process.env.PAYPAL_CLIENT_ID });
});

router.get("/api/services", (req, res) => {
  res.json(services);
});

router.post("/api/paypal/create-order", async (req, res) => {
  const { serviceId, depositOnly } = req.body;

  const service = services.find(s => s.id === serviceId);
  if (!service) {
    return res.status(400).send("Invalid service");
  }

  const amount = depositOnly ? service.deposit : service.fullPrice;

  const request = new paypal.orders.OrdersCreateRequest();
  request.requestBody({
    intent: "CAPTURE",
    purchase_units: [{
      amount: {
        currency_code: "USD",
        value: amount.toFixed(2)
      },
      description: `IFCDC Barbers App – ${service.name} (${depositOnly ? "Deposit" : "Full Payment"})`
    }]
  });

  try {
    const order = await paypalClient.execute(request);
    res.json({ id: order.result.id });
  } catch (err) {
    console.error(err);
    res.status(500).send("PayPal order creation failed");
  }
});

router.post("/payments/paypal/capture", async (req, res) => {
  const { orderID, email, phone, date, serviceId, depositOnly } = req.body;
  
  if (!orderID) {
    return res.status(400).json({ error: "orderID required" });
  }
  
  const request = new paypal.orders.OrdersCaptureRequest(orderID);
  request.requestBody({});

  try {
    const capture = await paypalClient.execute(request);
    
    const service = services.find(s => s.id === serviceId);
    if (service && email) {
      const amount = depositOnly ? service.deposit.toFixed(2) : service.fullPrice.toFixed(2);
      
      bookings.set(orderID, { date, service: service.name });
      
      await sendReceiptEmail(email, {
        service: service.name,
        date,
        amount
      });

      if (phone) {
        await sendSMS(phone, 
          `IFCDC Barbers App: ${service.name} booked for ${date}. Amount paid $${amount}.`
        );
      }
    }
    
    res.json({ ...capture.result, bookingId: orderID });
  } catch (err) {
    console.error(err);
    res.status(500).send("Payment capture failed");
  }
});

router.get("/api/calendar/:id", (req, res) => {
  const booking = bookings.get(req.params.id);
  if (!booking) {
    return res.status(404).send("Booking not found");
  }
  
  const ics = generateICS(booking);
  res.setHeader("Content-Type", "text/calendar");
  res.setHeader("Content-Disposition", `attachment; filename="appointment.ics"`);
  res.send(ics);
});

router.get("/api/receipt/:orderId", (req, res) => {
  const { orderId } = req.params;
  const booking = bookings.get(orderId);
  
  if (!booking) {
    return res.status(404).send("Booking not found");
  }

  const doc = generatePayPalReceipt({
    txnId: orderId,
    amount: "0.00"
  });

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="receipt-${orderId}.pdf"`);
  doc.pipe(res);
  doc.end();
});

router.post("/api/paypal/webhook", express.raw({ type: "application/json" }), async (req, res) => {
  const event = JSON.parse(req.body.toString());
  
  if (event.event_type === "PAYMENT.CAPTURE.COMPLETED") {
    const capture = event.resource;
    const orderId = capture.supplementary_data?.related_ids?.order_id || capture.id;
    
    console.log(`[WEBHOOK] PAYMENT.CAPTURE.COMPLETED for order: ${orderId}`);
  }
  
  res.status(200).send("OK");
});

export default router;
