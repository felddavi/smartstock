package com.smartstock.backend.dto;

import com.smartstock.backend.model.Movimentacao;
import com.smartstock.backend.model.enums.TipoMovimentacao;
import java.time.LocalDateTime;

public record MovimentacaoResponseDTO(
        Long id,
        ProdutoResponseDTO produto,
        TipoMovimentacao tipo,
        Integer quantidade,
        String motivo,
        LocalDateTime dataHora) {
    public static MovimentacaoResponseDTO from(Movimentacao movimentacao) {
        return new MovimentacaoResponseDTO(
                movimentacao.getId(),
                movimentacao.getProduto() != null ? ProdutoResponseDTO.from(movimentacao.getProduto()) : null,
                movimentacao.getTipoMovimentacao(),
                movimentacao.getQuantidade(),
                movimentacao.getMotivo(),
                movimentacao.getDataHora());
    }
}
