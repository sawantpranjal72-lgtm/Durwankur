package com.durwankur.trainingcenter.invoice;

import com.durwankur.trainingcenter.common.ApiResponse;
import com.durwankur.trainingcenter.security.CurrentUser;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/invoices")
@RequiredArgsConstructor
public class InvoiceController {
    private final InvoiceService invoiceService;
    private final CurrentUser currentUser;

    @GetMapping("/orders/{orderId}")
    ApiResponse<InvoiceDtos.InvoiceSummary> summary(@PathVariable UUID orderId) {
        return ApiResponse.ok("Invoice loaded", InvoiceDtos.InvoiceSummary.from(invoiceService.getForOrder(currentUser.get(), orderId)));
    }

    @GetMapping("/orders/{orderId}/download")
    ResponseEntity<ByteArrayResource> download(@PathVariable UUID orderId) {
        Invoice invoice = invoiceService.getForOrder(currentUser.get(), orderId);
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(invoice.getInvoiceNumber() + ".pdf")
                        .build()
                        .toString())
                .body(new ByteArrayResource(invoice.getPdfData()));
    }
}
