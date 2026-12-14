package com.smartstock.backend.dto;

import com.smartstock.backend.model.Produto;
import java.math.BigDecimal;

public record ProdutoResponseDTO(
        Long id,
        String nome,
        String categoria,
        BigDecimal preco,
        BigDecimal precoCusto,
        String codigoBarras,
        Integer quantidade,
        Integer estoqueMinimo) {
    public static ProdutoResponseDTO from(Produto produto) {
        return new ProdutoResponseDTO(
                produto.getId(),
                produto.getNome(),
                produto.getCategoria(),
                produto.getPreco(),
                produto.getPrecoCusto(),
                produto.getCodigoBarras(),
                produto.getQuantidade(),
                produto.getEstoqueMinimo());
    }
}
