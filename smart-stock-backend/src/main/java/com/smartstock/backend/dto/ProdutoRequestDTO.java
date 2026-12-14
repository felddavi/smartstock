package com.smartstock.backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record ProdutoRequestDTO(
    @NotBlank(message = "O nome é obrigatório")
    String nome,

    @NotBlank(message = "A categoria é obrigatória")
    String categoria,

    @NotNull(message = "O preço é obrigatório")
    @DecimalMin(value = "0.0", inclusive = false, message = "O preço deve ser maior que zero")
    BigDecimal preco,

    @DecimalMin(value = "0.0", inclusive = true, message = "O preço de custo não pode ser negativo")
    BigDecimal precoCusto,

    @Size(max = 64, message = "O código de barras deve ter no máximo 64 caracteres")
    String codigoBarras,

    @NotNull(message = "A quantidade é obrigatória")
    @Min(value = 0, message = "A quantidade não pode ser negativa")
    Integer quantidade,

    @NotNull(message = "O estoque mínimo é obrigatório")
    @Min(value = 0, message = "O estoque mínimo não pode ser negativo")
    Integer estoqueMinimo
) {
    public ProdutoRequestDTO(String nome, String categoria, BigDecimal preco, Integer quantidade, Integer estoqueMinimo) {
        this(nome, categoria, preco, null, null, quantidade, estoqueMinimo);
    }
}
