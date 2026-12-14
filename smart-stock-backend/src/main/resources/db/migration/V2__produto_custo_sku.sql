ALTER TABLE produtos ADD COLUMN preco_custo DECIMAL(10, 2) NULL;
ALTER TABLE produtos ADD COLUMN codigo_barras VARCHAR(64) NULL;

CREATE INDEX idx_produtos_codigo_barras ON produtos (codigo_barras);
