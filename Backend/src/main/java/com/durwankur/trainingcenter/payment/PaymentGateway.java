package com.durwankur.trainingcenter.payment;

import com.durwankur.trainingcenter.config.AppProperties.PaymentMode;

public interface PaymentGateway {
    PaymentMode mode();

    String keyId();

    boolean dummy();

    PaymentGatewayOrder createOrder(long amountPaise, String currency, String receipt);

    void verifyPayment(PaymentTransaction transaction, PaymentDtos.VerifyPaymentRequest request);

    default void verifyWebhook(String body, String signature) {
        throw new UnsupportedOperationException("Webhooks are not supported for " + mode());
    }
}
