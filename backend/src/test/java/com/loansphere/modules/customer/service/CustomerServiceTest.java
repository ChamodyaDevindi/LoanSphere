package com.loansphere.modules.customer.service;

import com.loansphere.common.enums.EmploymentType;
import com.loansphere.common.enums.KycStatus;
import com.loansphere.modules.auth.entity.User;
import com.loansphere.modules.auth.repository.UserRepository;
import com.loansphere.modules.customer.dto.CustomerCreateRequest;
import com.loansphere.modules.customer.dto.CustomerDetailsResponse;
import com.loansphere.modules.customer.dto.CustomerListResponse;
import com.loansphere.modules.customer.dto.CustomerUpdateRequest;
import com.loansphere.modules.customer.entity.Customer;
import com.loansphere.modules.customer.exception.CustomerNotFoundException;
import com.loansphere.modules.customer.exception.DuplicateCustomerException;
import com.loansphere.modules.customer.repository.CustomerRepository;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class CustomerServiceTest {

    private final CustomerRepository customerRepository = mock(CustomerRepository.class);
    private final UserRepository userRepository = mock(UserRepository.class);
    private final CustomerService customerService =
        new CustomerService(customerRepository, userRepository);

    @Test
    void createCustomer_savesActorAndReturnsMaskedNationalId() {
        User actor = actor();
        when(userRepository.findByEmailIgnoreCase("officer@example.test"))
            .thenReturn(Optional.of(actor));
        when(customerRepository.existsByNationalIdIgnoreCase("199001011234"))
            .thenReturn(false);
        when(customerRepository.save(any(Customer.class))).thenAnswer(invocation -> {
            Customer customer = invocation.getArgument(0);
            customer.setId(10L);
            ReflectionTestUtils.setField(
                customer,
                "createdAt",
                LocalDateTime.of(2026, 1, 1, 10, 0)
            );
            ReflectionTestUtils.setField(
                customer,
                "updatedAt",
                LocalDateTime.of(2026, 1, 1, 10, 0)
            );
            return customer;
        });

        CustomerDetailsResponse response = customerService.createCustomer(
            createRequest(),
            "officer@example.test"
        );

        assertEquals("********1234", response.nationalIdMasked());
        assertEquals(680, response.creditScore());
        assertEquals(KycStatus.PENDING, response.kycStatus());
        verify(customerRepository).save(any(Customer.class));
    }

    @Test
    void createCustomer_withDuplicateNationalId_rejectsRequest() {
        when(customerRepository.existsByNationalIdIgnoreCase("199001011234"))
            .thenReturn(true);

        assertThrows(
            DuplicateCustomerException.class,
            () -> customerService.createCustomer(createRequest(), "officer@example.test")
        );
    }

    @Test
    void listCustomers_appliesSearchFiltersAndPagination() {
        Customer customer = customer(10L);
        Pageable pageable = PageRequest.of(0, 20);
        when(customerRepository.searchCustomers(
            "nimal",
            "HEAD",
            KycStatus.PENDING,
            pageable
        )).thenReturn(new PageImpl<>(List.of(customer), pageable, 1));

        Page<CustomerListResponse> result = customerService.listCustomers(
            " nimal ",
            " HEAD ",
            KycStatus.PENDING,
            pageable
        );

        assertEquals(1, result.getTotalElements());
        assertEquals("********1234", result.getContent().get(0).nationalIdMasked());
        verify(customerRepository).searchCustomers(
            "nimal",
            "HEAD",
            KycStatus.PENDING,
            pageable
        );
    }

    @Test
    void listCustomers_rejectsOversizedPage() {
        assertThrows(
            IllegalArgumentException.class,
            () -> customerService.listCustomers(
                null,
                null,
                null,
                PageRequest.of(0, 101)
            )
        );
    }

    @Test
    void getCustomer_whenMissing_throwsNotFound() {
        when(customerRepository.findById(99L)).thenReturn(Optional.empty());

        assertThrows(
            CustomerNotFoundException.class,
            () -> customerService.getCustomer(99L)
        );
    }

    @Test
    void updateCustomer_preservesNationalIdAndCreatedBy() {
        Customer customer = customer(10L);
        User originalActor = actor();
        customer.setCreatedBy(originalActor);
        when(customerRepository.findById(10L)).thenReturn(Optional.of(customer));
        when(customerRepository.save(customer)).thenReturn(customer);

        CustomerDetailsResponse response = customerService.updateCustomer(
            10L,
            updateRequest()
        );

        assertEquals("********1234", response.nationalIdMasked());
        assertEquals("Updated Name", response.fullName());
        assertEquals("199001011234", customer.getNationalId());
        assertEquals(originalActor, customer.getCreatedBy());
    }

    private CustomerCreateRequest createRequest() {
        return new CustomerCreateRequest(
            "Test Customer",
            "199001011234",
            "test@example.test",
            "+94 77 123 4567",
            LocalDate.of(1990, 1, 1),
            "Test Address",
            "HEAD",
            EmploymentType.SALARIED_PRIVATE,
            "Test Employer",
            new BigDecimal("250000.00"),
            new BigDecimal("10000.00"),
            null
        );
    }

    private CustomerUpdateRequest updateRequest() {
        return new CustomerUpdateRequest(
            "Updated Name",
            "updated@example.test",
            "+94 77 999 9999",
            LocalDate.of(1990, 1, 1),
            "Updated Address",
            "HEAD",
            EmploymentType.SALARIED_GOVERNMENT,
            "Updated Employer",
            new BigDecimal("300000.00"),
            new BigDecimal("12000.00"),
            720
        );
    }

    private Customer customer(Long id) {
        Customer customer = new Customer();
        customer.setId(id);
        customer.setCustomerNo("CUST-123456789012");
        customer.setNationalId("199001011234");
        customer.setFullName("Test Customer");
        customer.setEmail("test@example.test");
        customer.setPhone("+94 77 123 4567");
        customer.setDateOfBirth(LocalDate.of(1990, 1, 1));
        customer.setAddress("Test Address");
        customer.setBranchCode("HEAD");
        customer.setEmploymentType(EmploymentType.SALARIED_PRIVATE);
        customer.setEmployerName("Test Employer");
        customer.setMonthlyIncome(new BigDecimal("250000.00"));
        customer.setExistingMonthlyDebt(new BigDecimal("10000.00"));
        customer.setCreditScore(680);
        customer.setKycStatus(KycStatus.PENDING);
        ReflectionTestUtils.setField(
            customer,
            "createdAt",
            LocalDateTime.of(2026, 1, 1, 10, 0)
        );
        ReflectionTestUtils.setField(
            customer,
            "updatedAt",
            LocalDateTime.of(2026, 1, 1, 10, 0)
        );
        return customer;
    }

    private User actor() {
        User user = new User();
        user.setId(1L);
        user.setEmail("officer@example.test");
        return user;
    }
}
