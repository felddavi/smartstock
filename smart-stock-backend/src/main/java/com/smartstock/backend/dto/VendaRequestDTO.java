package com.smartstock.backend.dto;

import com.smartstock.backend.model.enums.FormaPagamento;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record VendaRequestDTO(
        @NotNull(message = "A forma de pagamento deve ser informada") FormaPagamento formaPagamento,

        @NotEmpty(message = "A venda deve conter pelo menos um item") List<@Valid ItemVendaDTO> itens) {
}
