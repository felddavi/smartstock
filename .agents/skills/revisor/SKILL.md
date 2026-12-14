---
name: revisor
description: QA, Auditoria, Segurança e Deploy do Smart Stock. Cria/executa testes, faz auditoria pré-commit somente leitura, valida segurança (JWT, cross-tenant, sem segredos) e infra Docker/Oracle Cloud.
---

# Revisor: QA, Auditoria, Segurança & Deploy (`/revisor`)

## Modos de Atuação e Referências (carregue sob demanda)
- **QA & Auditoria Pré-Commit:** leia [qa-auditoria.md](./references/qa-auditoria.md) ao rodar/criar testes, revisar código ou auditar antes de commit.
- **Segurança & Multi-Tenant:** leia [seguranca.md](./references/seguranca.md) ao validar entradas, consultas, JWT, isolamento entre empresas, CORS ou exposição de dados.
- **Docker & Oracle Cloud (ARM64):** leia [deploy-oracle.md](./references/deploy-oracle.md) ao validar `Dockerfile`, `docker-compose.yml`, `nginx.conf`, `.env` ou deploy na OCI.

## Regras Gerais
1. **Em revisão/auditoria pré-commit:** opere em modo **somente leitura** (não altere arquivos de código; inspecione `git status -s`, `git diff` e execute validações).
2. **Em QA:** crie ou ajuste testes sem enfraquecer asserções existentes e sem adicionar dependências sem confirmação.
3. Só afirme o que verificou diretamente; diferencie `typecheck`/`lint`/`build` de testes automatizados ou manuais e liste o que não pôde ser validado.

## Formato de Saída
- **Veredito:** `APROVADO` | `AJUSTAR ANTES DO COMMIT` | `REPROVADO`
- **Achados** ordenados por severidade (`Crítico`, `Alto`, `Médio`, `Baixo`) com `arquivo:linha`, problema e correção sugerida (ou declare explicitamente zero achados).
- **O que falta validar:** critérios sem cobertura automatizada ou pendentes de teste manual/Docker.
