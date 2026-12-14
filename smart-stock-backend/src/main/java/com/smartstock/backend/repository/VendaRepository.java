package com.smartstock.backend.repository;

import com.smartstock.backend.model.Venda;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Repository
public interface VendaRepository extends JpaRepository<Venda, Long> {

    @EntityGraph(attributePaths = { "itens", "itens.produto" })
    List<Venda> findAllByOrderByDataHoraDesc();

    @EntityGraph(attributePaths = { "itens", "itens.produto" })
    Optional<Venda> findComItensById(Long id);

    @Query("SELECT SUM(v.valorTotal) FROM Venda v")
    Optional<BigDecimal> somarValorTotal();
}
