package com.loansphere.modules.product.repository;

import com.loansphere.modules.product.entity.LoanType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface LoanTypeRepository extends JpaRepository<LoanType, Long> {

    List<LoanType> findByActiveTrueOrderByNameAsc();

    Optional<LoanType> findByIdAndActiveTrue(Long id);
}
