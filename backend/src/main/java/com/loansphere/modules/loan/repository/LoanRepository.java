package com.loansphere.modules.loan.repository;

import com.loansphere.modules.loan.entity.Loan;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface LoanRepository extends JpaRepository<Loan, Long> {

    Optional<Loan> findByApplicationId(Long applicationId);
}
