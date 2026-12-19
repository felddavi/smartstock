package com.smartstock.backend.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;
import lombok.ToString;
import java.math.BigDecimal;

@Entity
@Table(name = "produtos")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Produto {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "empresa_id", nullable = false)
    @ToString.Exclude
    @EqualsAndHashCode.Exclude
    private Empresa empresa;

    @Column(nullable = false, length = 100)
    private String nome;

    @Column(nullable = false, length = 50)
    private String categoria;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal preco;

    @Column(name = "preco_custo", precision = 10, scale = 2)
    private BigDecimal precoCusto;

    @Column(name = "codigo_barras", length = 64)
    private String codigoBarras;

    @Column(nullable = false)
    private Integer quantidade;

    @Column(nullable = false)
    private Integer estoqueMinimo;

    public Produto(Long id, String nome, String categoria, BigDecimal preco, Integer quantidade, Integer estoqueMinimo) {
        this(id, null, nome, categoria, preco, null, null, quantidade, estoqueMinimo);
    }

    public Produto(Long id, String nome, String categoria, BigDecimal preco, BigDecimal precoCusto,
                   String codigoBarras, Integer quantidade, Integer estoqueMinimo) {
        this(id, null, nome, categoria, preco, precoCusto, codigoBarras, quantidade, estoqueMinimo);
    }
}