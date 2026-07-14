package com.durwankur.trainingcenter.contact;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ContactInquiryRepository extends JpaRepository<ContactInquiry, UUID> {
    long countByResolvedFalse();
    long countByResolved(boolean resolved);
    Page<ContactInquiry> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
