-- 1. Tabela de tenants (empresas / lojas)
CREATE TABLE empresas (
    id BIGINT NOT NULL AUTO_INCREMENT,
    nome VARCHAR(120) NOT NULL,
    slug VARCHAR(80) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em DATETIME(6) NOT NULL,
    PRIMARY KEY(id),
    CONSTRAINT uk_empresas_slug UNIQUE (slug)
);
-- 2. Empresa padrão para preservar registros legados
INSERT INTO empresas (nome, slug, ativo, criado_em)
VALUES (
        'Loja Padrão',
        'loja-padrao',
        TRUE,
        CURRENT_TIMESTAMP
    );
-- 3. Tabela de usuários vinculados a uma empresa
CREATE TABLE usuarios (
    id BIGINT NOT NULL AUTO_INCREMENT,
    empresa_id BIGINT NOT NULL,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    perfil VARCHAR(32) NOT NULL,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_usuarios_email UNIQUE (email),
    CONSTRAINT fk_usuarios_empresa FOREIGN KEY (empresa_id) REFERENCES empresas (id)
);
CREATE INDEX idx_usuarios_empresa ON usuarios (empresa_id);
-- 4. Adiciona empresa_id inicialmente nullable nas tabelas de negócio
ALTER TABLE produtos
ADD COLUMN empresa_id BIGINT NULL;
ALTER TABLE movimentacoes
ADD COLUMN empresa_id BIGINT NULL;
ALTER TABLE vendas
ADD COLUMN empresa_id BIGINT NULL;
-- 5. Backfill dos registros legados para a empresa padrão
UPDATE produtos
SET empresa_id = (
        SELECT MIN(id)
        FROM empresas
    )
WHERE empresa_id IS NULL;
UPDATE movimentacoes
SET empresa_id = (
        SELECT MIN(id)
        FROM empresas
    )
WHERE empresa_id IS NULL;
UPDATE vendas
SET empresa_id = (
        SELECT MIN(id)
        FROM empresas
    )
WHERE empresa_id IS NULL;
-- 6. Aplica NOT NULL (sintaxe compatível com MySQL 8.4 e H2 MODE=MySQL)
ALTER TABLE produtos
MODIFY COLUMN empresa_id BIGINT NOT NULL;
ALTER TABLE movimentacoes
MODIFY COLUMN empresa_id BIGINT NOT NULL;
ALTER TABLE vendas
MODIFY COLUMN empresa_id BIGINT NOT NULL;
-- 7. Chaves estrangeiras
ALTER TABLE produtos
ADD CONSTRAINT fk_produtos_empresa FOREIGN KEY (empresa_id) REFERENCES empresas (id);
ALTER TABLE movimentacoes
ADD CONSTRAINT fk_movimentacoes_empresa FOREIGN KEY (empresa_id) REFERENCES empresas (id);
ALTER TABLE vendas
ADD CONSTRAINT fk_vendas_empresa FOREIGN KEY (empresa_id) REFERENCES empresas (id);
-- 8. Índices compostos multi-tenant e unicidade de SKU por empresa
CREATE INDEX idx_produtos_empresa_nome ON produtos (empresa_id, nome);
CREATE INDEX idx_movimentacoes_empresa_data ON movimentacoes (empresa_id, data_hora);
CREATE INDEX idx_vendas_empresa_data ON vendas (empresa_id, data_hora);
ALTER TABLE produtos
ADD CONSTRAINT uk_produtos_empresa_codigo_barras UNIQUE (empresa_id, codigo_barras);