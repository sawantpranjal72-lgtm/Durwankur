package com.durwankur.trainingcenter.config;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.env.Environment;
import org.springframework.stereotype.Component;

/**
 * Fails loudly (in prod) or warns (elsewhere) if the app is about to run
 * with the DUMMY payment gateway - i.e. real customers could go through
 * checkout, believe they paid, and never actually be charged. This is a
 * one-line config default (PAYMENT_MODE unset -> DUMMY) that's easy to
 * forget when deploying, so it's checked explicitly at startup instead of
 * only surfacing as a support ticket after go-live.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class PaymentModeStartupCheck implements ApplicationRunner {
    private final AppProperties properties;
    private final Environment environment;

    @Override
    public void run(ApplicationArguments args) {
        AppProperties.PaymentMode mode = properties.payment() == null || properties.payment().mode() == null
                ? AppProperties.PaymentMode.DUMMY
                : properties.payment().mode();
        boolean isProd = java.util.Arrays.asList(environment.getActiveProfiles()).contains("prod");

        if (mode == AppProperties.PaymentMode.DUMMY && isProd) {
            log.error("=========================================================================");
            log.error(" REFUSING TO START: PAYMENT_MODE is DUMMY while running the 'prod' profile.");
            log.error(" Customers would complete checkout believing they paid, with no real");
            log.error(" charge ever occurring. Set PAYMENT_MODE=RAZORPAY (and RAZORPAY_KEY_ID /");
            log.error(" RAZORPAY_KEY_SECRET / RAZORPAY_WEBHOOK_SECRET) before deploying to");
            log.error(" production. If this is intentional (e.g. a prod-profile staging");
            log.error(" environment with no real payments), set ALLOW_DUMMY_PAYMENTS_IN_PROD=true");
            log.error(" to bypass this check.");
            log.error("=========================================================================");
            if (!"true".equalsIgnoreCase(environment.getProperty("ALLOW_DUMMY_PAYMENTS_IN_PROD"))) {
                throw new IllegalStateException(
                        "Refusing to start: PAYMENT_MODE=DUMMY in the 'prod' profile. " +
                        "Set PAYMENT_MODE=RAZORPAY with real credentials, or set " +
                        "ALLOW_DUMMY_PAYMENTS_IN_PROD=true if this is intentional.");
            }
        } else if (mode == AppProperties.PaymentMode.DUMMY) {
            log.warn("Payment gateway is running in DUMMY mode - no real payments will be processed.");
        } else {
            log.info("Payment gateway is running in {} mode.", mode);
        }
    }
}
