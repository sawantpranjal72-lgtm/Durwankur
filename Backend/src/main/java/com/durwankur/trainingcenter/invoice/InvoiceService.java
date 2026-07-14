package com.durwankur.trainingcenter.invoice;

import com.lowagie.text.Document;
import com.lowagie.text.DocumentException;
import com.lowagie.text.Font;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Table;
import com.lowagie.text.pdf.PdfWriter;
import com.durwankur.trainingcenter.config.AppProperties;
import com.durwankur.trainingcenter.exception.ApiException;
import com.durwankur.trainingcenter.notification.EmailService;
import com.durwankur.trainingcenter.notification.EmailTemplateService;
import com.durwankur.trainingcenter.order.CustomerOrder;
import com.durwankur.trainingcenter.order.OrderItem;
import com.durwankur.trainingcenter.user.AppUser;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayOutputStream;
import java.time.Instant;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class InvoiceService {
    private final InvoiceRepository invoiceRepository;
    private final EmailService emailService;
    private final EmailTemplateService emailTpl;
    private final AppProperties properties;

    @Transactional
    public Invoice generateForOrder(CustomerOrder order) {
        return invoiceRepository.findByOrder(order).orElseGet(() -> {
            byte[] pdf = renderPdf(order);
            Invoice invoice = invoiceRepository.save(Invoice.builder()
                    .invoiceNumber(nextInvoiceNumber())
                    .order(order)
                    .totalAmount(order.getTotalAmount())
                    .pdfData(pdf)
                    .build());
            emailService.sendHtmlWithAttachment(order.getUser().getEmail(),
                    "Your Invoice " + invoice.getInvoiceNumber() + " \u2014 Durwankur",
                    emailTpl.wrap("Invoice " + invoice.getInvoiceNumber(),
                            emailTpl.greeting(order.getUser().getFullName())
                            + emailTpl.heading("\uD83E\uDDFE Payment Received \u2014 Invoice Attached")
                            + emailTpl.paragraph("Thank you for your payment! Your invoice is attached as a PDF to this email.")
                            + emailTpl.detailsTable(java.util.Map.of(
                                    "Invoice Number", invoice.getInvoiceNumber(),
                                    "Order ID", order.getId().toString(),
                                    "Amount Paid", "\u20B9" + order.getTotalAmount().toString()))
                            + emailTpl.successBox("Your order is now being processed. You can track its status anytime from your account.")
                            + emailTpl.button("View My Orders", properties.frontendUrl() + "/orders")
                            + emailTpl.signature()),
                    invoice.getInvoiceNumber() + ".pdf", pdf);
            return invoice;
        });
    }

    @Transactional(readOnly = true)
    public Invoice getForOrder(AppUser user, UUID orderId) {
        Invoice invoice = invoiceRepository.findByOrderId(orderId)
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Invoice not found"));
        if (!invoice.getOrder().getUser().getId().equals(user.getId()) && user.getAuthorities().stream().noneMatch(a -> a.getAuthority().equals("ROLE_ADMIN"))) {
            throw new ApiException(HttpStatus.FORBIDDEN, "Not your invoice");
        }
        return invoice;
    }

    private byte[] renderPdf(CustomerOrder order) {
        try {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            Document document = new Document(PageSize.A4);
            PdfWriter.getInstance(document, out);
            document.open();
            Font titleFont = new Font(Font.HELVETICA, 18, Font.BOLD);
            document.add(new Paragraph("Durwankur Mobile Training Center Invoice", titleFont));
            document.add(new Paragraph("Order: " + order.getOrderNumber()));
            document.add(new Paragraph("Customer: " + order.getUser().getFullName() + " <" + order.getUser().getEmail() + ">"));
            document.add(new Paragraph(" "));

            Table table = new Table(4);
            table.setWidths(new int[]{45, 15, 20, 20});
            table.addCell("Item");
            table.addCell("Qty");
            table.addCell("Unit");
            table.addCell("Subtotal");
            for (OrderItem item : order.getItems()) {
                table.addCell(item.getProductName());
                table.addCell(Integer.toString(item.getQuantity()));
                table.addCell(item.getUnitPrice().toPlainString());
                table.addCell(item.getSubtotal().toPlainString());
            }
            document.add(table);
            document.add(new Paragraph(" "));
            document.add(new Paragraph("Total: INR " + order.getTotalAmount().toPlainString()));
            document.close();
            return out.toByteArray();
        } catch (DocumentException ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Invoice generation failed");
        }
    }

    private String nextInvoiceNumber() {
        return "INV-" + DateTimeFormatter.ofPattern("yyyyMMddHHmmss").withZone(ZoneOffset.UTC).format(Instant.now()) + "-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
    }
}
