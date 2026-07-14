package com.durwankur.trainingcenter.payment;

import com.durwankur.trainingcenter.config.AppProperties;
import com.durwankur.trainingcenter.config.AppProperties.PaymentMode;
import com.durwankur.trainingcenter.exception.ApiException;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Component
@RequiredArgsConstructor
public class PaymentGatewayFactory {
    private final AppProperties properties;
    private final List<PaymentGateway> gateways;

    public PaymentGateway current() {
        PaymentMode mode = properties.payment() == null || properties.payment().mode() == null
                ? PaymentMode.DUMMY
                : properties.payment().mode();
        Map<PaymentMode, PaymentGateway> byMode = new EnumMap<>(PaymentMode.class);
        gateways.forEach(gateway -> byMode.put(gateway.mode(), gateway));
        PaymentGateway gateway = byMode.get(mode);
        if (gateway == null) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "Payment gateway is not configured");
        }
        return gateway;
    }
}
