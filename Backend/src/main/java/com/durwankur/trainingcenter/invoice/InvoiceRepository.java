package com.durwankur.trainingcenter.invoice;

import com.durwankur.trainingcenter.order.CustomerOrder;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface InvoiceRepository extends JpaRepository<Invoice, UUID> {
    Optional<Invoice> findByOrder(CustomerOrder order);

    Optional<Invoice> findByOrderId(UUID orderId);
}
