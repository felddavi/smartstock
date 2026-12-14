package com.smartstock.backend.dto;

import com.smartstock.backend.model.enums.FormaPagamento;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record VendaResponseDTO(
        Long id,
        LocalDateTime dataHora,
        BigDecimal valorTotal,
        FormaPagamento formaPagamento,
        List<ItemVendaResponseDTO> itens) {
}
