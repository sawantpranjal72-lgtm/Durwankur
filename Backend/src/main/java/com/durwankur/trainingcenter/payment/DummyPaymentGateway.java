package com.durwankur.trainingcenter.payment;

import com.durwankur.trainingcenter.config.AppProperties.PaymentMode;
import com.durwankur.trainingcenter.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class DummyPaymentGateway implements PaymentGateway {
    @Override
    public PaymentMode mode() {
        return PaymentMode.DUMMY;
    }

    @Override
    public String keyId() {
        return "dummy_key_id";
    }

    @Override
    public boolean dummy() {
        return true;
    }

    @Override
    public PaymentGatewayOrder createOrder(long amountPaise, String currency, String receipt) {
        String sanitizedReceipt = receipt.replaceAll("[^A-Za-z0-9_-]", "_");
        String orderId = "dummy_order_" + sanitizedReceipt + "_" + UUID.randomUUID().toString().substring(0, 8);
        return new PaymentGatewayOrder(orderId, keyId(), true);
    }

    @Override
    public void verifyPayment(PaymentTransaction transaction, PaymentDtos.VerifyPaymentRequest request) {
        if (!request.razorpayOrderId().startsWith("dummy_order_")
                || !request.razorpayPaymentId().startsWith("dummy_pay_")
                || !"dummy_signature".equals(request.razorpaySignature())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid dummy payment payload");
        }
        if (!transaction.getRazorpayOrderId().equals(request.razorpayOrderId())) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Dummy payment order mismatch");
        }
    }
}
