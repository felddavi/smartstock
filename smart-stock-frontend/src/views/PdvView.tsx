import { useState } from 'react';
import {
  CircleAlert,
  Minus,
  PackageX,
  Plus,
  Search,
  ShoppingCart,
  Trash2,
  X
} from 'lucide-react';
import api from '../api';
import type { FormaPagamento, Produto, VendaRequestDTO, VendaResponseDTO } from '../types/dominio';
import type { ItemCarrinho, MostrarToast } from '../types/ui';
import { OPCOES_FORMA_PAGAMENTO } from '../utils/formaPagamento';
import { extrairMensagemErro } from '../utils/mensagemErro';

const CENTAVOS_POR_REAL = 100;
const API_VENDAS_URL = '/api/vendas';

interface ItemCarrinhoDetalhado extends ItemCarrinho {
  produto: Produto;
  saldo: number;
  unitarioCentavos: number;
  subtotalCentavos: number;
}

interface PdvViewProps {
  produtos: Produto[];
  carrinho: ItemCarrinho[];
  onAdicionarProduto: (produto: Produto) => void;
  onDecrementarProduto: (produtoId: number) => void;
  onRemoverProduto: (produtoId: number) => void;
  onLimparCarrinho: () => void;
  onVendaConcluida?: () => Promise<void> | void;
  mostrarToast?: MostrarToast;
}

// Converte o preço para centavos inteiros e evita erros de ponto flutuante na soma
const precoEmCentavos = (preco: number | null | undefined): number =>
  Math.round(Number(preco ?? 0) * CENTAVOS_POR_REAL);

const formatarMoeda = (centavos: number): string =>
  `R$ ${(centavos / CENTAVOS_POR_REAL).toFixed(2)}`;

const normalizarTexto = (valor: string | null | undefined): string =>
  String(valor ?? '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

/**
 * Balcão de Venda Rápida (PDV).
 */
function PdvView({
  produtos,
  carrinho,
  onAdicionarProduto,
  onDecrementarProduto,
  onRemoverProduto,
  onLimparCarrinho,
  onVendaConcluida,
  mostrarToast
}: PdvViewProps) {
  const [buscaPdv, setBuscaPdv] = useState('');
  const [formaPagamento, setFormaPagamento] = useState<FormaPagamento>('DINHEIRO');
  const [enviandoVenda, setEnviandoVenda] = useState(false);
  const [mensagemErro, setMensagemErro] = useState('');

  const limparMensagens = () => {
    setMensagemErro('');
  };

  const listaProdutos: Produto[] = Array.isArray(produtos) ? produtos : [];
  const produtosPorId = new Map<number, Produto>(listaProdutos.map((p) => [p.id, p]));

  const termo = normalizarTexto(buscaPdv);
  const produtosFiltrados = listaProdutos.filter(
    (p) =>
      !termo ||
      normalizarTexto(p.nome).includes(termo) ||
      normalizarTexto(p.categoria).includes(termo) ||
      normalizarTexto(p.codigoBarras).includes(termo)
  );

  const quantidadeNoCarrinho = (produtoId: number): number =>
    carrinho.find((item) => item.produtoId === produtoId)?.quantidade ?? 0;

  const adicionarProduto = (produto: Produto) => {
    limparMensagens();
    onAdicionarProduto(produto);
  };

  const decrementarProduto = (produtoId: number) => {
    limparMensagens();
    onDecrementarProduto(produtoId);
  };

  const removerProduto = (produtoId: number) => {
    limparMensagens();
    onRemoverProduto(produtoId);
  };

  // Itens do carrinho combinados com os dados atuais do produto
  const itensCarrinho: ItemCarrinhoDetalhado[] = carrinho
    .map((item): ItemCarrinhoDetalhado | null => {
      const produto = produtosPorId.get(item.produtoId);
      if (!produto) return null;
      const unitarioCentavos = precoEmCentavos(produto.preco);
      return {
        ...item,
        produto,
        saldo: Number(produto.quantidade) || 0,
        unitarioCentavos,
        subtotalCentavos: unitarioCentavos * item.quantidade
      };
    })
    .filter((item): item is ItemCarrinhoDetalhado => item !== null);

  const totalCentavos = itensCarrinho.reduce((soma, item) => soma + item.subtotalCentavos, 0);
  const totalUnidades = itensCarrinho.reduce((soma, item) => soma + item.quantidade, 0);

  const handleFinalizarVenda = async () => {
    if (enviandoVenda || itensCarrinho.length === 0) return;

    setEnviandoVenda(true);
    setMensagemErro('');

    const payload: VendaRequestDTO = {
      formaPagamento,
      itens: itensCarrinho.map((item) => ({
        produtoId: item.produtoId,
        quantidade: item.quantidade
      }))
    };

    try {
      const resposta = await api.post<VendaResponseDTO>(API_VENDAS_URL, payload);
      const venda = resposta.data;
      const idVenda = venda?.id ? ` #${venda.id}` : '';
      onLimparCarrinho();
      mostrarToast?.('sucesso', `Venda${idVenda} finalizada com sucesso!`);
      if (typeof onVendaConcluida === 'function') {
        await onVendaConcluida();
      }
    } catch (erro: unknown) {
      console.error('Erro ao finalizar venda:', erro);
      const textoErro = extrairMensagemErro(erro, 'Falha ao finalizar venda.');
      setMensagemErro(textoErro);
      mostrarToast?.('erro', textoErro);

      // Recarrega produtos para refletir saldos atualizados caso outro usuário tenha vendido
      if (typeof onVendaConcluida === 'function') {
        try {
          await onVendaConcluida();
        } catch (eRecarga: unknown) {
          console.error('Erro ao recarregar produtos após falha na venda:', eRecarga);
        }
      }
    } finally {
      setEnviandoVenda(false);
    }
  };

  return (
    <div className="pdv-container">
      <header className="pdv-header">
        <h2 className="pdv-titulo">Caixa / PDV</h2>
        <p className="pdv-subtitulo">
          Seleção rápida de itens, conferência de saldo em tempo real e venda atômica.
        </p>
      </header>

      <section className="pdv-layout" aria-label="Balcão de Venda Rápida">
        {/* Coluna esquerda: Catálogo Rápido */}
        <div className="cloud-surface pdv-coluna">
          <div className="panel-header">
            <h3 className="panel-title">
              <Search size={18} aria-hidden="true" />
              <span>Catálogo Rápido</span>
            </h3>
            <span className="panel-badge">
              {`${produtosFiltrados.length} ${produtosFiltrados.length === 1 ? 'produto' : 'produtos'}`}
            </span>
          </div>

          <label htmlFor="pdv-busca" className="pdv-sr-only">
            Buscar produto por nome, categoria ou código de barras
          </label>
          <div className="pdv-busca-wrapper">
            <Search size={16} className="pdv-busca-icone" aria-hidden="true" />
            <input
              id="pdv-busca"
              type="text"
              className="form-control pdv-busca-input"
              placeholder="Buscar por nome, categoria ou código de barras..."
              value={buscaPdv}
              onChange={(e) => setBuscaPdv(e.target.value)}
              autoFocus
            />
            {Boolean(buscaPdv) && (
              <button
                type="button"
                className="btn-clear-search"
                onClick={() => setBuscaPdv('')}
                aria-label="Limpar busca"
                title="Limpar busca"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          <ul className="pdv-lista">
            {produtosFiltrados.length === 0 ? (
              <li key="pdv-catalogo-vazio" className="pdv-vazio">
                {listaProdutos.length === 0
                  ? 'Nenhum produto cadastrado. Cadastre produtos na tela Produtos.'
                  : 'Nenhum produto encontrado para essa busca.'}
              </li>
            ) : (
              produtosFiltrados.map((p) => {
                const saldo = Number(p.quantidade) || 0;
                const semEstoque = saldo <= 0;
                const noLimite = !semEstoque && quantidadeNoCarrinho(p.id) >= saldo;

                return (
                  <li key={`pdv-prod-${p.id}`} className={`pdv-produto ${semEstoque ? 'pdv-produto--sem-estoque' : ''}`}>
                    <div className="pdv-produto-info">
                      <span className="product-name">{p.nome}</span>
                      <span className="category-tag">{p.categoria}</span>
                    </div>
                    <div className="pdv-produto-meta">
                      <span className="pdv-preco">{formatarMoeda(precoEmCentavos(p.preco))}</span>
                      {semEstoque ? (
                        <span key="saldo-zerado" className="cloud-badge cloud-badge--esgotado">
                          <PackageX size={13} aria-hidden="true" />
                          <span>Sem estoque</span>
                        </span>
                      ) : (
                        <span key="saldo-ok" className="pdv-saldo">{`Saldo: ${saldo}`}</span>
                      )}
                    </div>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => adicionarProduto(p)}
                      disabled={enviandoVenda || semEstoque || noLimite}
                      aria-label={`Adicionar ${p.nome} ao carrinho`}
                      title={semEstoque ? 'Sem estoque' : noLimite ? 'Limite do saldo atingido' : undefined}
                    >
                      <Plus size={15} aria-hidden="true" />
                      <span>Adicionar</span>
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        </div>

        {/* Coluna direita: Carrinho / Comanda */}
        <div className="cloud-surface pdv-coluna pdv-coluna--carrinho">
          <div className="panel-header">
            <h3 className="panel-title">
              <ShoppingCart size={18} aria-hidden="true" />
              <span>Carrinho / Comanda</span>
            </h3>
            <span className="panel-badge">
              {`${totalUnidades} ${totalUnidades === 1 ? 'unidade' : 'unidades'}`}
            </span>
          </div>

          <ul className="pdv-lista">
            {itensCarrinho.length === 0 ? (
              <li key="pdv-carrinho-vazio" className="pdv-vazio">
                Carrinho vazio. Use "Adicionar" no catálogo para incluir produtos.
              </li>
            ) : (
              itensCarrinho.map((item) => (
                <li key={`pdv-item-${item.produtoId}`} className="pdv-item">
                  <div className="pdv-produto-info">
                    <span className="product-name">{item.produto.nome}</span>
                    <span className="pdv-saldo">{`${formatarMoeda(item.unitarioCentavos)} / un.`}</span>
                  </div>

                  <div className="pdv-qtd" role="group" aria-label={`Quantidade de ${item.produto.nome}`}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => decrementarProduto(item.produtoId)}
                      disabled={enviandoVenda || item.quantidade <= 1}
                      aria-label={`Diminuir quantidade de ${item.produto.nome}`}
                    >
                      <Minus size={14} aria-hidden="true" />
                    </button>
                    <span className="pdv-qtd-valor" aria-live="polite">{item.quantidade}</span>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => adicionarProduto(item.produto)}
                      disabled={enviandoVenda || item.quantidade >= item.saldo}
                      aria-label={`Aumentar quantidade de ${item.produto.nome}`}
                      title={item.quantidade >= item.saldo ? 'Limite do saldo atingido' : undefined}
                    >
                      <Plus size={14} aria-hidden="true" />
                    </button>
                  </div>

                  <span className="pdv-subtotal">{formatarMoeda(item.subtotalCentavos)}</span>

                  <button
                    type="button"
                    className="btn btn-danger-outline btn-sm"
                    onClick={() => removerProduto(item.produtoId)}
                    disabled={enviandoVenda}
                    aria-label={`Remover ${item.produto.nome} do carrinho`}
                    title="Remover item"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                    <span>Remover</span>
                  </button>
                </li>
              ))
            )}
          </ul>

          <div className="pdv-total">
            <span>Total geral</span>
            <strong>{formatarMoeda(totalCentavos)}</strong>
          </div>

          <div className="pdv-pagamento-grupo">
            <label htmlFor="pdv-forma-pagamento" className="pdv-pagamento-label">
              Forma de pagamento
            </label>
            <select
              id="pdv-forma-pagamento"
              className="form-control"
              value={formaPagamento}
              onChange={(e) => setFormaPagamento(e.target.value as FormaPagamento)}
              disabled={enviandoVenda}
            >
              {OPCOES_FORMA_PAGAMENTO.map((opcao) => (
                <option key={opcao.valor} value={opcao.valor}>
                  {opcao.rotulo}
                </option>
              ))}
            </select>
          </div>

          {mensagemErro && (
            <div className="pdv-feedback pdv-feedback--erro" role="alert">
              <CircleAlert size={16} aria-hidden="true" />
              <span>{mensagemErro}</span>
            </div>
          )}

          <button
            type="button"
            className="btn btn-primary pdv-finalizar"
            onClick={handleFinalizarVenda}
            disabled={enviandoVenda || itensCarrinho.length === 0}
            aria-busy={enviandoVenda}
          >
            {enviandoVenda ? 'Finalizando...' : 'Finalizar Venda'}
          </button>
        </div>
      </section>
    </div>
  );
}

export default PdvView;
