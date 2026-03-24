import PDFDocument from "pdfkit";

interface PayPalReceiptData {
  amount: string;
  txnId: string;
}

export function generatePayPalReceipt({ amount, txnId }: PayPalReceiptData): PDFKit.PDFDocument {
  const doc = new PDFDocument({ margin: 50 });

  doc.image(
    "https://imperialfoundationcdc.org/assets/brand/ifcdc-logo.png",
    50,
    40,
    { width: 120 }
  );

  doc.moveDown(4);
  doc.fontSize(14).text("Official Receipt");
  doc.moveDown();

  doc.fontSize(12).text(`Payment Method: PayPal`);
  doc.text(`Transaction ID: ${txnId}`);
  doc.text(`Amount: $${amount}`);

  return doc;
}
