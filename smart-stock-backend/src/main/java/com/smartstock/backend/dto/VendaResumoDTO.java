package com.smartstock.backend.dto;

import java.math.BigDecimal;

public record VendaResumoDTO(
        long quantidadeVendas,
        BigDecimal faturamentoTotal,
        BigDecimal ticketMedio) {
}
