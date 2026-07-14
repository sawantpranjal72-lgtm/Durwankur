package com.durwankur.trainingcenter.invoice;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public final class InvoiceDtos {
    private InvoiceDtos() {}

    public record InvoiceSummary(UUID id, String invoiceNumber, UUID orderId, BigDecimal totalAmount, Instant createdAt) {
        public static InvoiceSummary from(Invoice invoice) {
            return new InvoiceSummary(
                    invoice.getId(),
                    invoice.getInvoiceNumber(),
                    invoice.getOrder().getId(),
                    invoice.getTotalAmount(),
                    invoice.getCreatedAt()
            );
        }
    }
}
