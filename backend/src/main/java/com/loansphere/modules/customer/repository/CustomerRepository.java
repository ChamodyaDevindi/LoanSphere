package com.loansphere.modules.customer.repository;

import com.loansphere.common.enums.KycStatus;
import com.loansphere.modules.customer.entity.Customer;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface CustomerRepository extends JpaRepository<Customer, Long> {

    Optional<Customer> findByNationalIdIgnoreCase(String nationalId);

    boolean existsByNationalIdIgnoreCase(String nationalId);

    @Query("""
        SELECT c FROM Customer c
        WHERE (:query IS NULL OR
               LOWER(c.fullName) LIKE LOWER(CONCAT('%', :query, '%')) OR
               LOWER(c.customerNo) LIKE LOWER(CONCAT('%', :query, '%')) OR
               LOWER(c.nationalId) LIKE LOWER(CONCAT('%', :query, '%')) OR
               LOWER(c.email) LIKE LOWER(CONCAT('%', :query, '%')))
          AND (:branchCode IS NULL OR c.branchCode = :branchCode)
          AND (:kycStatus IS NULL OR c.kycStatus = :kycStatus)
        """)
    Page<Customer> searchCustomers(
        @Param("query") String query,
        @Param("branchCode") String branchCode,
        @Param("kycStatus") KycStatus kycStatus,
        Pageable pageable
    );
}
