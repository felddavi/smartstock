import { useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, FileDown, RotateCcw, Search, X } from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type {
  FormaPagamento,
  Movimentacao,
  TipoMovimentacao,
  VendaResponseDTO,
  VendaResumoDTO
} from '../types/dominio';
import type { MostrarToast } from '../types/ui';
import {
  OPCOES_FORMA_PAGAMENTO,
  obterRotuloFormaPagamento
} from '../utils/formaPagamento';

type AbaHistorico = 'movimentacoes' | 'vendas';
type DirecaoMovimentacao = 'entrada' | 'saida';
type DirecaoFiltro = '' | DirecaoMovimentacao;
type TipoFiltro = '' | TipoMovimentacao;
type FormaPagamentoFiltro = '' | FormaPagamento;

interface InfoTipoMovimentacao {
  rotulo: string;
  direcao: DirecaoMovimentacao;
}

interface OpcaoTipo extends InfoTipoMovimentacao {
  valor: TipoMovimentacao;
}

interface HistoricoViewProps {
  movimentacoes: Movimentacao[];
  vendas?: VendaResponseDTO[];
  resumoVendas?: VendaResumoDTO;
  carregando: boolean;
  mostrarToast: MostrarToast;
}

const TIPOS_MOVIMENTACAO: Record<TipoMovimentacao, InfoTipoMovimentacao> = {
  ENTRADA_REPOSICAO: { rotulo: 'Reposição', direcao: 'entrada' },
  ENTRADA_DEVOLUCAO: { rotulo: 'Devolução', direcao: 'entrada' },
  SAIDA_VENDA: { rotulo: 'Venda', direcao: 'saida' },
  SAIDA_AVARIA: { rotulo: 'Avaria / Perda', direcao: 'saida' }
};

const OPCOES_TIPO: OpcaoTipo[] = (Object.keys(TIPOS_MOVIMENTACAO) as TipoMovimentacao[]).map(
  (valor) => ({
    valor,
    ...TIPOS_MOVIMENTACAO[valor]
  })
);

const formatadorDataHora = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short'
});

const formatadorBRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

function normalizarTexto(valor: string | null | undefined): string {
  return String(valor ?? '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function formatarDataHora(valor: string | null | undefined): string {
  if (!valor) return '-';
  const data = new Date(valor);
  if (Number.isNaN(data.getTime())) return String(valor);
  return formatadorDataHora.format(data);
}

function obterInfoTipo(tipoMovimentacao: TipoMovimentacao | string | undefined): InfoTipoMovimentacao {
  if (tipoMovimentacao && tipoMovimentacao in TIPOS_MOVIMENTACAO) {
    return TIPOS_MOVIMENTACAO[tipoMovimentacao as TipoMovimentacao];
  }
  return {
    rotulo: tipoMovimentacao || '-',
    direcao: 'saida'
  };
}

function HistoricoView({
  movimentacoes,
  vendas,
  resumoVendas,
  carregando,
  mostrarToast
}: HistoricoViewProps) {
  const [abaAtiva, setAbaAtiva] = useState<AbaHistorico>('movimentacoes');
  const tabMovimentacoesRef = useRef<HTMLButtonElement>(null);
  const tabVendasRef = useRef<HTMLButtonElement>(null);

  const selecionarAbaComFoco = (novaAba: AbaHistorico) => {
    setAbaAtiva(novaAba);
    if (novaAba === 'movimentacoes') {
      tabMovimentacoesRef.current?.focus();
    } else {
      tabVendasRef.current?.focus();
    }
  };

  const aoPressionarTeclaAba = (evento: KeyboardEvent<HTMLButtonElement>) => {
    switch (evento.key) {
      case 'ArrowLeft':
      case 'ArrowRight': {
        evento.preventDefault();
        selecionarAbaComFoco(abaAtiva === 'movimentacoes' ? 'vendas' : 'movimentacoes');
        break;
      }
      case 'Home': {
        evento.preventDefault();
        selecionarAbaComFoco('movimentacoes');
        break;
      }
      case 'End': {
        evento.preventDefault();
        selecionarAbaComFoco('vendas');
        break;
      }
      default:
        break;
    }
  };

  // Filtros de Movimentações
  const [direcaoFiltro, setDirecaoFiltro] = useState<DirecaoFiltro>('');
  const [tipoFiltro, setTipoFiltro] = useState<TipoFiltro>('');
  const [busca, setBusca] = useState('');

  // Filtros de Vendas
  const [formaPagamentoFiltro, setFormaPagamentoFiltro] = useState<FormaPagamentoFiltro>('');
  const [buscaVendas, setBuscaVendas] = useState('');

  const listaMovimentacoes = useMemo<Movimentacao[]>(
    () => (Array.isArray(movimentacoes) ? movimentacoes.filter(Boolean) : []),
    [movimentacoes]
  );

  const listaVendas = useMemo<VendaResponseDTO[]>(
    () => (Array.isArray(vendas) ? vendas.filter(Boolean) : []),
    [vendas]
  );

  const resumo: VendaResumoDTO = resumoVendas ?? {
    quantidadeVendas: listaVendas.length,
    faturamentoTotal: 0,
    ticketMedio: 0
  };

  const opcoesTipoDisponiveis = useMemo<OpcaoTipo[]>(() => {
    if (!direcaoFiltro) return OPCOES_TIPO;
    return OPCOES_TIPO.filter((item) => item.direcao === direcaoFiltro);
  }, [direcaoFiltro]);

  const movimentacoesFiltradas = useMemo<Movimentacao[]>(() => {
    const termoBusca = normalizarTexto(busca);

    return listaMovimentacoes.filter((mov) => {
      const info = obterInfoTipo(mov.tipo);
      const correspondeDirecao = !direcaoFiltro || info.direcao === direcaoFiltro;
      const correspondeTipo = !tipoFiltro || mov.tipo === tipoFiltro;
      const nomeProduto = normalizarTexto(mov.produto?.nome);
      const correspondeBusca = !termoBusca || nomeProduto.includes(termoBusca);

      return correspondeDirecao && correspondeTipo && correspondeBusca;
    });
  }, [listaMovimentacoes, direcaoFiltro, tipoFiltro, busca]);

  const vendasFiltradas = useMemo<VendaResponseDTO[]>(() => {
    const termo = normalizarTexto(buscaVendas);

    return listaVendas.filter((venda) => {
      const correspondeForma =
        !formaPagamentoFiltro || venda.formaPagamento === formaPagamentoFiltro;

      if (!termo) return correspondeForma;

      const idMatch = `#${venda.id}`.includes(termo) || String(venda.id).includes(termo);
      const formaMatch = normalizarTexto(obterRotuloFormaPagamento(venda.formaPagamento)).includes(
        termo
      );
      const itensMatch = (venda.itens ?? []).some((item) =>
        normalizarTexto(item.produtoNome).includes(termo)
      );

      return correspondeForma && (idMatch || formaMatch || itensMatch);
    });
  }, [listaVendas, formaPagamentoFiltro, buscaVendas]);

  const temFiltroAtivo = Boolean(direcaoFiltro || tipoFiltro || busca.trim());
  const temFiltroVendasAtivo = Boolean(formaPagamentoFiltro || buscaVendas.trim());

  const aoAlterarDirecao = (novaDirecao: DirecaoFiltro) => {
    setDirecaoFiltro(novaDirecao);
    if (tipoFiltro && novaDirecao) {
      const infoTipoAtual = TIPOS_MOVIMENTACAO[tipoFiltro];
      if (infoTipoAtual && infoTipoAtual.direcao !== novaDirecao) {
        setTipoFiltro('');
      }
    }
  };

  const limparFiltros = () => {
    setDirecaoFiltro('');
    setTipoFiltro('');
    setBusca('');
  };

  const limparFiltrosVendas = () => {
    setFormaPagamentoFiltro('');
    setBuscaVendas('');
  };

  const exportarPdfMovimentacoes = () => {
    if (movimentacoesFiltradas.length === 0) {
      mostrarToast?.('info', 'Não há movimentações filtradas para exportar.');
      return;
    }

    const agora = new Date();
    const doc = new jsPDF();

    doc.setFontSize(14);
    doc.text('SMARTSTOCK - Relatório de Movimentações', 14, 16);

    doc.setFontSize(9.5);
    doc.text(`Emitido em: ${formatadorDataHora.format(agora)}`, 14, 23);

    const partesFiltro: string[] = [];
    if (direcaoFiltro) {
      partesFiltro.push(`Direção: ${direcaoFiltro === 'entrada' ? 'Entradas' : 'Saídas'}`);
    }
    if (tipoFiltro) {
      partesFiltro.push(`Tipo: ${obterInfoTipo(tipoFiltro).rotulo}`);
    }
    if (busca.trim()) {
      partesFiltro.push(`Produto: "${busca.trim()}"`);
    }

    let inicioTabelaY = 29;
    if (partesFiltro.length > 0) {
      doc.text(`Filtros ativos: ${partesFiltro.join(' | ')}`, 14, 29);
      inicioTabelaY = 35;
    }

    const linhas: string[][] = movimentacoesFiltradas.map((mov) => {
      const info = obterInfoTipo(mov.tipo);
      const sinal = info.direcao === 'entrada' ? '+' : '-';
      const qtd = mov.quantidade != null ? `${sinal}${mov.quantidade}` : '-';
      const motivo = mov.motivo && String(mov.motivo).trim() ? String(mov.motivo).trim() : '-';

      return [
        formatarDataHora(mov.dataHora),
        mov.produto?.nome || '-',
        `${info.direcao === 'entrada' ? 'Entrada' : 'Saída'} - ${info.rotulo}`,
        qtd,
        motivo
      ];
    });

    autoTable(doc, {
      startY: inicioTabelaY,
      head: [['Data/Hora', 'Produto', 'Tipo', 'Quantidade', 'Motivo']],
      body: linhas,
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      headStyles: { fillColor: [31, 35, 38] }
    });

    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, '0');
    const dia = String(agora.getDate()).padStart(2, '0');
    doc.save(`smartstock-movimentacoes-${ano}-${mes}-${dia}.pdf`);

    mostrarToast?.('sucesso', 'Relatório PDF exportado com sucesso!');
  };

  const exportarPdfVendas = () => {
    if (vendasFiltradas.length === 0) {
      mostrarToast?.('info', 'Não há vendas filtradas para exportar.');
      return;
    }

    const agora = new Date();
    const doc = new jsPDF();

    doc.setFontSize(14);
    doc.text('SMARTSTOCK - Relatório de Vendas', 14, 16);

    doc.setFontSize(9.5);
    doc.text(`Emitido em: ${formatadorDataHora.format(agora)}`, 14, 23);

    const partesFiltro: string[] = [];
    if (formaPagamentoFiltro) {
      partesFiltro.push(`Pagamento: ${obterRotuloFormaPagamento(formaPagamentoFiltro)}`);
    }
    if (buscaVendas.trim()) {
      partesFiltro.push(`Busca: "${buscaVendas.trim()}"`);
    }

    let inicioTabelaY = 29;
    if (partesFiltro.length > 0) {
      doc.text(`Filtros ativos: ${partesFiltro.join(' | ')}`, 14, 29);
      inicioTabelaY = 35;
    }

    const linhas: string[][] = vendasFiltradas.map((venda) => {
      const resumoItens =
        (venda.itens ?? [])
          .map((item) => `${item.produtoNome} (${item.quantidade}x)`)
          .join(', ') || '-';

      return [
        `#${venda.id}`,
        formatarDataHora(venda.dataHora),
        obterRotuloFormaPagamento(venda.formaPagamento),
        resumoItens,
        formatadorBRL.format(Number(venda.valorTotal ?? 0))
      ];
    });

    autoTable(doc, {
      startY: inicioTabelaY,
      head: [['Venda', 'Data/Hora', 'Pagamento', 'Itens', 'Total']],
      body: linhas,
      styles: { fontSize: 8.5, cellPadding: 2.5 },
      headStyles: { fillColor: [31, 35, 38] }
    });

    const ano = agora.getFullYear();
    const mes = String(agora.getMonth() + 1).padStart(2, '0');
    const dia = String(agora.getDate()).padStart(2, '0');
    doc.save(`smartstock-vendas-${ano}-${mes}-${dia}.pdf`);

    mostrarToast?.('sucesso', 'Relatório PDF de vendas exportado com sucesso!');
  };

  const exportarPdfAtivo = () => {
    if (abaAtiva === 'vendas') {
      exportarPdfVendas();
      return;
    }
    exportarPdfMovimentacoes();
  };

  const botaoPdfDesabilitado =
    carregando ||
    (abaAtiva === 'movimentacoes'
      ? movimentacoesFiltradas.length === 0
      : vendasFiltradas.length === 0);

  return (
    <div className="historico-container">
      <header className="historico-header">
        <div>
          <h2 className="historico-titulo">Histórico e Relatórios</h2>
          <p className="historico-subtitulo">
            Auditoria de movimentações de estoque e consulta comercial de vendas no PDV.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary historico-btn-pdf"
          onClick={exportarPdfAtivo}
          disabled={botaoPdfDesabilitado}
          aria-busy={carregando}
        >
          <FileDown size={18} aria-hidden="true" />
          Exportar PDF
        </button>
      </header>

      <div className="historico-tabs" role="tablist" aria-label="Visões do histórico">
        <button
          ref={tabMovimentacoesRef}
          id="tab-movimentacoes"
          type="button"
          role="tab"
          aria-selected={abaAtiva === 'movimentacoes'}
          aria-controls="painel-movimentacoes"
          tabIndex={abaAtiva === 'movimentacoes' ? 0 : -1}
          className={`historico-tab ${abaAtiva === 'movimentacoes' ? 'is-active' : ''}`}
          onClick={() => setAbaAtiva('movimentacoes')}
          onKeyDown={aoPressionarTeclaAba}
        >
          Movimentações ({listaMovimentacoes.length})
        </button>
        <button
          ref={tabVendasRef}
          id="tab-vendas"
          type="button"
          role="tab"
          aria-selected={abaAtiva === 'vendas'}
          aria-controls="painel-vendas"
          tabIndex={abaAtiva === 'vendas' ? 0 : -1}
          className={`historico-tab ${abaAtiva === 'vendas' ? 'is-active' : ''}`}
          onClick={() => setAbaAtiva('vendas')}
          onKeyDown={aoPressionarTeclaAba}
        >
          Vendas ({listaVendas.length})
        </button>
      </div>

      {abaAtiva === 'movimentacoes' ? (
        <div id="painel-movimentacoes" role="tabpanel" aria-labelledby="tab-movimentacoes" className="historico-tab-panel">
          <section className="cloud-surface historico-filtros" aria-label="Filtros do histórico">
            <div className="historico-filtros-campos">
              <div className="historico-busca-wrapper">
                <Search size={16} className="historico-busca-icone" aria-hidden="true" />
                <input
                  type="text"
                  className="form-control historico-busca-input"
                  placeholder="Buscar por nome do produto..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  aria-label="Buscar movimentações por nome do produto"
                />
                {Boolean(busca) && (
                  <button
                    type="button"
                    className="btn-clear-search"
                    onClick={() => setBusca('')}
                    aria-label="Limpar busca"
                    title="Limpar busca"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="historico-filtro-select-grupo">
                <label htmlFor="filtro-direcao" className="historico-filtro-label">
                  Direção
                </label>
                <select
                  id="filtro-direcao"
                  className="form-control"
                  value={direcaoFiltro}
                  onChange={(e) => aoAlterarDirecao(e.target.value as DirecaoFiltro)}
                >
                  <option value="">Todas</option>
                  <option value="entrada">Entradas</option>
                  <option value="saida">Saídas</option>
                </select>
              </div>

              <div className="historico-filtro-select-grupo">
                <label htmlFor="filtro-tipo" className="historico-filtro-label">
                  Tipo de movimentação
                </label>
                <select
                  id="filtro-tipo"
                  className="form-control"
                  value={tipoFiltro}
                  onChange={(e) => setTipoFiltro(e.target.value as TipoFiltro)}
                >
                  <option value="">Todos</option>
                  {opcoesTipoDisponiveis.map((opcao) => (
                    <option key={opcao.valor} value={opcao.valor}>
                      {`${opcao.direcao === 'entrada' ? 'Entrada' : 'Saída'} - ${opcao.rotulo}`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="historico-filtros-meta">
              <span className="historico-contador">
                {`Exibindo ${movimentacoesFiltradas.length} de ${listaMovimentacoes.length} ${
                  listaMovimentacoes.length === 1 ? 'registro' : 'registros'
                }`}
              </span>

              {temFiltroAtivo && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={limparFiltros}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Limpar filtros
                </button>
              )}
            </div>
          </section>

          <section className="cloud-surface historico-tabela-card">
            {carregando ? (
              <div className="historico-estado" aria-live="polite">
                <p className="historico-estado-texto">Carregando movimentações...</p>
              </div>
            ) : listaMovimentacoes.length === 0 ? (
              <div className="historico-estado">
                <p className="historico-estado-titulo">Nenhuma movimentação registrada ainda.</p>
                <p className="historico-estado-texto">
                  As entradas, saídas, vendas e ajustes aparecerão aqui automaticamente.
                </p>
              </div>
            ) : movimentacoesFiltradas.length === 0 ? (
              <div className="historico-estado">
                <p className="historico-estado-titulo">
                  Nenhuma movimentação encontrada para os filtros ativos.
                </p>
                <button type="button" className="btn btn-secondary btn-sm" onClick={limparFiltros}>
                  <RotateCcw size={14} aria-hidden="true" />
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="historico-table-wrapper">
                <table className="cloud-table">
                  <thead>
                    <tr>
                      <th>Data/Hora</th>
                      <th>Produto</th>
                      <th>Tipo</th>
                      <th>Quantidade</th>
                      <th>Motivo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {movimentacoesFiltradas.map((mov, idx) => {
                      const info = obterInfoTipo(mov.tipo);
                      const ehEntrada = info.direcao === 'entrada';
                      const sinal = ehEntrada ? '+' : '-';
                      const motivo =
                        mov.motivo && String(mov.motivo).trim()
                          ? String(mov.motivo).trim()
                          : '-';

                      return (
                        <tr key={mov.id != null ? `mov-${mov.id}` : `mov-idx-${idx}`}>
                          <td className="historico-data-cell">{formatarDataHora(mov.dataHora)}</td>
                          <td className="historico-produto-cell">{mov.produto?.nome || '-'}</td>
                          <td>
                            <span
                              className={`cloud-badge ${
                                ehEntrada ? 'cloud-badge--normal' : 'cloud-badge--baixo'
                              }`}
                            >
                              {ehEntrada ? (
                                <ArrowDownLeft size={14} aria-hidden="true" />
                              ) : (
                                <ArrowUpRight size={14} aria-hidden="true" />
                              )}
                              {info.rotulo}
                            </span>
                          </td>
                          <td
                            className={`historico-qtd-cell ${
                              ehEntrada ? 'historico-qtd--entrada' : 'historico-qtd--saida'
                            }`}
                          >
                            {mov.quantidade != null ? `${sinal}${mov.quantidade}` : '-'}
                          </td>
                          <td className="historico-motivo-cell">{motivo}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div id="painel-vendas" role="tabpanel" aria-labelledby="tab-vendas" className="historico-tab-panel">
          <section className="historico-resumo-grid" aria-label="Resumo comercial de vendas">
            <article className="cloud-surface historico-resumo-card">
              <span className="historico-resumo-label">Vendas realizadas</span>
              <strong className="historico-resumo-valor">{resumo.quantidadeVendas}</strong>
            </article>
            <article className="cloud-surface historico-resumo-card">
              <span className="historico-resumo-label">Faturamento total</span>
              <strong className="historico-resumo-valor">
                {formatadorBRL.format(Number(resumo.faturamentoTotal ?? 0))}
              </strong>
            </article>
            <article className="cloud-surface historico-resumo-card">
              <span className="historico-resumo-label">Ticket médio</span>
              <strong className="historico-resumo-valor">
                {formatadorBRL.format(Number(resumo.ticketMedio ?? 0))}
              </strong>
            </article>
          </section>

          <section className="cloud-surface historico-filtros" aria-label="Filtros de vendas">
            <div className="historico-vendas-filtros">
              <div className="historico-busca-wrapper">
                <Search size={16} className="historico-busca-icone" aria-hidden="true" />
                <input
                  type="text"
                  className="form-control historico-busca-input"
                  placeholder="Buscar por #ID, produto ou forma de pagamento..."
                  value={buscaVendas}
                  onChange={(e) => setBuscaVendas(e.target.value)}
                  aria-label="Buscar vendas por número, produto ou forma de pagamento"
                />
                {Boolean(buscaVendas) && (
                  <button
                    type="button"
                    className="btn-clear-search"
                    onClick={() => setBuscaVendas('')}
                    aria-label="Limpar busca de vendas"
                    title="Limpar busca"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="historico-filtro-select-grupo">
                <label htmlFor="filtro-forma-pagamento" className="historico-filtro-label">
                  Forma de pagamento
                </label>
                <select
                  id="filtro-forma-pagamento"
                  className="form-control"
                  value={formaPagamentoFiltro}
                  onChange={(e) => setFormaPagamentoFiltro(e.target.value as FormaPagamentoFiltro)}
                >
                  <option value="">Todas</option>
                  {OPCOES_FORMA_PAGAMENTO.map((opcao) => (
                    <option key={opcao.valor} value={opcao.valor}>
                      {opcao.rotulo}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="historico-filtros-meta">
              <span className="historico-contador">
                {`Exibindo ${vendasFiltradas.length} de ${listaVendas.length} ${
                  listaVendas.length === 1 ? 'venda' : 'vendas'
                }`}
              </span>

              {temFiltroVendasAtivo && (
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={limparFiltrosVendas}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Limpar filtros
                </button>
              )}
            </div>
          </section>

          <section className="cloud-surface historico-tabela-card">
            {carregando ? (
              <div className="historico-estado" aria-live="polite">
                <p className="historico-estado-texto">Carregando vendas...</p>
              </div>
            ) : listaVendas.length === 0 ? (
              <div className="historico-estado">
                <p className="historico-estado-titulo">Nenhuma venda registrada ainda.</p>
                <p className="historico-estado-texto">
                  As vendas finalizadas no Caixa / PDV aparecerão aqui com seus itens e pagamento.
                </p>
              </div>
            ) : vendasFiltradas.length === 0 ? (
              <div className="historico-estado">
                <p className="historico-estado-titulo">
                  Nenhuma venda encontrada para os filtros ativos.
                </p>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={limparFiltrosVendas}
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Limpar filtros
                </button>
              </div>
            ) : (
              <div className="historico-table-wrapper">
                <table className="cloud-table">
                  <thead>
                    <tr>
                      <th>Venda</th>
                      <th>Data/Hora</th>
                      <th>Pagamento</th>
                      <th>Itens</th>
                      <th>Valor Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vendasFiltradas.map((venda) => (
                      <tr key={`venda-${venda.id}`}>
                        <td className="historico-produto-cell">{`#${venda.id}`}</td>
                        <td className="historico-data-cell">{formatarDataHora(venda.dataHora)}</td>
                        <td>
                          <span className="produtos-categoria-tag">
                            {obterRotuloFormaPagamento(venda.formaPagamento)}
                          </span>
                        </td>
                        <td>
                          <ul className="historico-itens-lista">
                            {(venda.itens ?? []).map((item) => (
                              <li key={`venda-${venda.id}-item-${item.id}`}>
                                {`${item.produtoNome} × ${item.quantidade}`}
                              </li>
                            ))}
                          </ul>
                        </td>
                        <td className="historico-valor-cell">
                          {formatadorBRL.format(Number(venda.valorTotal ?? 0))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default HistoricoView;
