package com.durwankur.trainingcenter.payment;

import com.durwankur.trainingcenter.config.AppProperties;
import com.durwankur.trainingcenter.config.AppProperties.PaymentMode;
import com.durwankur.trainingcenter.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class RazorpayPaymentGateway implements PaymentGateway {
    private final AppProperties properties;
    private final RestClient restClient = RestClient.builder().baseUrl("https://api.razorpay.com/v1").build();

    @Override
    public PaymentMode mode() {
        return PaymentMode.RAZORPAY;
    }

    @Override
    public String keyId() {
        return properties.razorpay().keyId();
    }

    @Override
    public boolean dummy() {
        return false;
    }

    @Override
    public PaymentGatewayOrder createOrder(long amountPaise, String currency, String receipt) {
        if (isBlank(properties.razorpay().keyId()) || isBlank(properties.razorpay().keySecret())) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Razorpay credentials are not configured");
        }
        Map<?, ?> response = restClient.post()
                .uri("/orders")
                .headers(headers -> headers.setBasicAuth(properties.razorpay().keyId(), properties.razorpay().keySecret()))
                .body(Map.of(
                        "amount", amountPaise,
                        "currency", currency,
                        "receipt", receipt,
                        "payment_capture", 1
                ))
                .retrieve()
                .body(Map.class);
        if (response == null || response.get("id") == null) {
            throw new ApiException(HttpStatus.BAD_GATEWAY, "Razorpay order creation failed");
        }
        return new PaymentGatewayOrder(response.get("id").toString(), keyId(), false);
    }

    @Override
    public void verifyPayment(PaymentTransaction transaction, PaymentDtos.VerifyPaymentRequest request) {
        verifySignature(request.razorpayOrderId() + "|" + request.razorpayPaymentId(),
                request.razorpaySignature(), properties.razorpay().keySecret());
    }

    @Override
    public void verifyWebhook(String body, String signature) {
        verifySignature(body, signature, properties.razorpay().webhookSecret());
    }

    private void verifySignature(String payload, String signature, String secret) {
        if (isBlank(secret) || isBlank(signature)) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "Missing payment signature");
        }
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            String expected = HexFormat.of().formatHex(mac.doFinal(payload.getBytes(StandardCharsets.UTF_8)));
            if (!MessageDigest.isEqual(expected.getBytes(StandardCharsets.UTF_8), signature.getBytes(StandardCharsets.UTF_8))) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid payment signature");
            }
        } catch (ApiException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new ApiException(HttpStatus.INTERNAL_SERVER_ERROR, "Payment signature verification failed");
        }
    }

    private boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
