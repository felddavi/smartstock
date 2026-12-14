import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type MouseEvent,
  type TransitionEvent
} from 'react';
import axios from 'axios';
import { ArrowLeftRight, Pencil, Plus, Scale, Search, Trash2, X } from 'lucide-react';
import api from '../api';
import type { Produto, ProdutoRequestDTO } from '../types/dominio';
import type { ChaveStatusEstoque, MostrarToast } from '../types/ui';
import { obterStatusEstoque } from '../utils/estoqueStatus';
import { extrairMensagemErro } from '../utils/mensagemErro';

const API_PRODUTOS_URL = '/api/produtos';
const DURACAO_FALLBACK_DRAWER_MS = 280;

const formatadorBRL = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL'
});

interface FormularioProduto {
  nome: string;
  categoria: string;
  preco: string;
  precoCusto: string;
  codigoBarras: string;
  quantidade: string;
  estoqueMinimo: string;
}

type StatusFiltro = '' | ChaveStatusEstoque;
type OrdenacaoProduto =
  | 'recentes'
  | 'antigos'
  | 'maior_preco'
  | 'maior_estoque'
  | 'alfabetica';

interface ProdutosViewProps {
  produtos: Produto[];
  carregando: boolean;
  onRecarregar: () => Promise<void> | void;
  onAbrirMovimentacao: (produto: Produto) => void;
  onAbrirAjuste: (produto: Produto) => void;
  mostrarToast: MostrarToast;
}

const FORM_INICIAL: FormularioProduto = {
  nome: '',
  categoria: '',
  preco: '',
  precoCusto: '',
  codigoBarras: '',
  quantidade: '',
  estoqueMinimo: ''
};

function normalizarTexto(valor: string | null | undefined): string {
  return String(valor ?? '')
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function formatarMoedaInput(valorBruto: string): string {
  const digitos = valorBruto.replace(/\D/g, '');
  if (!digitos) return '';
  const centavos = Number(digitos);
  return (centavos / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function formatarNumeroParaMoedaInput(valor: number | null | undefined): string {
  if (valor == null || !Number.isFinite(Number(valor))) return '';
  return Number(valor).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

function converterMoedaParaNumero(valorFormatado: string): number {
  const limpo = valorFormatado.trim();
  if (!limpo) return Number.NaN;
  const normalizado = limpo.replace(/\./g, '').replace(',', '.');
  return Number(normalizado);
}

type ErrosFormularioProduto = Partial<Record<keyof FormularioProduto, string>>;

function validarFormularioProduto(valores: FormularioProduto): ErrosFormularioProduto {
  const erros: ErrosFormularioProduto = {};

  if (!valores.nome.trim()) {
    erros.nome = 'O nome é obrigatório';
  }

  if (!valores.categoria.trim()) {
    erros.categoria = 'A categoria é obrigatória';
  }

  if (valores.preco.trim() === '') {
    erros.preco = 'O preço é obrigatório';
  } else {
    const precoNumero = converterMoedaParaNumero(valores.preco);
    if (!Number.isFinite(precoNumero) || precoNumero <= 0) {
      erros.preco = 'O preço deve ser maior que zero';
    }
  }

  if (valores.precoCusto.trim() !== '') {
    const custoNumero = converterMoedaParaNumero(valores.precoCusto);
    if (!Number.isFinite(custoNumero) || custoNumero < 0) {
      erros.precoCusto = 'O preço de custo não pode ser negativo';
    }
  }

  if (valores.codigoBarras.trim().length > 64) {
    erros.codigoBarras = 'O código de barras deve ter no máximo 64 caracteres';
  }

  if (valores.quantidade === '' || valores.quantidade == null) {
    erros.quantidade = 'A quantidade é obrigatória';
  } else {
    const qtdNumero = Number(valores.quantidade);
    if (!Number.isInteger(qtdNumero) || qtdNumero < 0) {
      erros.quantidade = 'A quantidade não pode ser negativa';
    }
  }

  if (valores.estoqueMinimo === '' || valores.estoqueMinimo == null) {
    erros.estoqueMinimo = 'O estoque mínimo é obrigatório';
  } else {
    const minNumero = Number(valores.estoqueMinimo);
    if (!Number.isInteger(minNumero) || minNumero < 0) {
      erros.estoqueMinimo = 'O estoque mínimo não pode ser negativo';
    }
  }

  return erros;
}

function ProdutosView({
  produtos,
  carregando,
  onRecarregar,
  onAbrirMovimentacao,
  onAbrirAjuste,
  mostrarToast
}: ProdutosViewProps) {
  const [busca, setBusca] = useState('');
  const [categoriaFiltro, setCategoriaFiltro] = useState('');
  const [statusFiltro, setStatusFiltro] = useState<StatusFiltro>('');
  const [ordenacao, setOrdenacao] = useState<OrdenacaoProduto>('recentes');

  // Estados do Drawer lateral de Produto (Cadastro / Edição)
  const [drawerMontado, setDrawerMontado] = useState(false);
  const [drawerAberto, setDrawerAberto] = useState(false);
  const [produtoEditando, setProdutoEditando] = useState<Produto | null>(null);
  const [formulario, setFormulario] = useState<FormularioProduto>(FORM_INICIAL);
  const [errosForm, setErrosForm] = useState<ErrosFormularioProduto>({});
  const [enviando, setEnviando] = useState(false);

  const botaoNovoProdutoRef = useRef<HTMLButtonElement>(null);
  const primeiroCampoRef = useRef<HTMLInputElement>(null);
  const timerFechamentoRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const listaProdutos = useMemo<Produto[]>(
    () => (Array.isArray(produtos) ? produtos.filter(Boolean) : []),
    [produtos]
  );

  const categoriasDisponiveis = useMemo<string[]>(() => {
    const unicas = new Set<string>();
    listaProdutos.forEach((produto) => {
      const cat = String(produto.categoria ?? '').trim();
      if (cat) unicas.add(cat);
    });
    return Array.from(unicas).sort((a, b) => a.localeCompare(b, 'pt-BR'));
  }, [listaProdutos]);

  const produtosFiltrados = useMemo<Produto[]>(() => {
    const termoBusca = normalizarTexto(busca);
    return listaProdutos.filter((produto) => {
      const correspondeBusca =
        !termoBusca ||
        normalizarTexto(produto.nome).includes(termoBusca) ||
        normalizarTexto(produto.codigoBarras).includes(termoBusca);

      const correspondeCategoria =
        !categoriaFiltro || String(produto.categoria ?? '').trim() === categoriaFiltro;

      const status = obterStatusEstoque(produto);
      const correspondeStatus = !statusFiltro || status.chave === statusFiltro;

      return correspondeBusca && correspondeCategoria && correspondeStatus;
    });
  }, [listaProdutos, busca, categoriaFiltro, statusFiltro]);

  const produtosOrdenados = useMemo<Produto[]>(() => {
    const copia = [...produtosFiltrados];
    switch (ordenacao) {
      case 'antigos':
        return copia.sort((a, b) => a.id - b.id);
      case 'maior_preco':
        return copia.sort((a, b) => Number(b.preco ?? 0) - Number(a.preco ?? 0));
      case 'maior_estoque':
        return copia.sort((a, b) => Number(b.quantidade ?? 0) - Number(a.quantidade ?? 0));
      case 'alfabetica':
        return copia.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR'));
      case 'recentes':
      default:
        return copia.sort((a, b) => b.id - a.id);
    }
  }, [produtosFiltrados, ordenacao]);

  const temFiltroAtivo = Boolean(busca.trim() || categoriaFiltro || statusFiltro);

  const limparFiltros = () => {
    setBusca('');
    setCategoriaFiltro('');
    setStatusFiltro('');
  };

  const abrirDrawerComEstado = () => {
    if (timerFechamentoRef.current) {
      clearTimeout(timerFechamentoRef.current);
      timerFechamentoRef.current = null;
    }
    setErrosForm({});
    setDrawerMontado(true);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setDrawerAberto(true);
      });
    });
  };

  const abrirDrawerNovo = () => {
    setProdutoEditando(null);
    setFormulario(FORM_INICIAL);
    abrirDrawerComEstado();
  };

  const abrirDrawerEdicao = (produto: Produto) => {
    setProdutoEditando(produto);
    setFormulario({
      nome: produto.nome ?? '',
      categoria: produto.categoria ?? '',
      preco: formatarNumeroParaMoedaInput(produto.preco),
      precoCusto: formatarNumeroParaMoedaInput(produto.precoCusto),
      codigoBarras: produto.codigoBarras ?? '',
      quantidade: String(produto.quantidade ?? 0),
      estoqueMinimo: String(produto.estoqueMinimo ?? 0)
    });
    abrirDrawerComEstado();
  };

  const finalizarFechamentoDrawer = () => {
    if (timerFechamentoRef.current) {
      clearTimeout(timerFechamentoRef.current);
      timerFechamentoRef.current = null;
    }
    setDrawerMontado(false);
    setProdutoEditando(null);
    setFormulario(FORM_INICIAL);
    setErrosForm({});
    requestAnimationFrame(() => {
      botaoNovoProdutoRef.current?.focus();
    });
  };

  const fecharDrawer = () => {
    if (enviando) return;
    setDrawerAberto(false);

    const semAnimacao =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (semAnimacao) {
      finalizarFechamentoDrawer();
      return;
    }

    timerFechamentoRef.current = setTimeout(
      finalizarFechamentoDrawer,
      DURACAO_FALLBACK_DRAWER_MS
    );
  };

  // Foco no primeiro campo ao abrir e bloqueio do scroll de fundo enquanto montado
  useEffect(() => {
    if (!drawerMontado) return undefined;

    const overflowAnterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timerFoco = setTimeout(() => {
      primeiroCampoRef.current?.focus();
    }, 30);

    return () => {
      clearTimeout(timerFoco);
      document.body.style.overflow = overflowAnterior;
    };
  }, [drawerMontado]);

  // Fechar Drawer com tecla Esc
  useEffect(() => {
    if (!drawerMontado) return undefined;

    const aoPressionarTecla = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape' && !enviando) {
        setDrawerAberto(false);
        const semAnimacao = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        if (semAnimacao) {
          finalizarFechamentoDrawer();
        } else {
          timerFechamentoRef.current = setTimeout(
            finalizarFechamentoDrawer,
            DURACAO_FALLBACK_DRAWER_MS
          );
        }
      }
    };

    document.addEventListener('keydown', aoPressionarTecla);
    return () => document.removeEventListener('keydown', aoPressionarTecla);
  }, [drawerMontado, enviando]);

  useEffect(() => {
    return () => {
      if (timerFechamentoRef.current) {
        clearTimeout(timerFechamentoRef.current);
      }
    };
  }, []);

  const aoAlterarCampo =
    (campo: keyof FormularioProduto) => (evento: ChangeEvent<HTMLInputElement>) => {
      const { value } = evento.target;
      const valorFinal =
        campo === 'preco' || campo === 'precoCusto' ? formatarMoedaInput(value) : value;
      setFormulario((anterior) => ({ ...anterior, [campo]: valorFinal }));
      if (errosForm[campo]) {
        setErrosForm((anterior) => ({ ...anterior, [campo]: '' }));
      }
    };

  const aoClicarNoBackdrop = (evento: MouseEvent<HTMLDivElement>) => {
    if (evento.target === evento.currentTarget) fecharDrawer();
  };

  const aoFinalizarTransicaoDrawer = (evento: TransitionEvent<HTMLElement>) => {
    if (evento.target === evento.currentTarget && !drawerAberto) {
      finalizarFechamentoDrawer();
    }
  };

  const handleSalvarProduto = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const erros = validarFormularioProduto(formulario);
    if (Object.keys(erros).length > 0) {
      setErrosForm(erros);
      return;
    }

    const precoCustoTrim = formulario.precoCusto.trim();
    const codigoBarrasTrim = formulario.codigoBarras.trim();

    const payload: ProdutoRequestDTO = {
      nome: formulario.nome.trim(),
      categoria: formulario.categoria.trim(),
      preco: Number(converterMoedaParaNumero(formulario.preco).toFixed(2)),
      precoCusto: precoCustoTrim
        ? Number(converterMoedaParaNumero(precoCustoTrim).toFixed(2))
        : null,
      codigoBarras: codigoBarrasTrim ? codigoBarrasTrim : null,
      quantidade: Number(formulario.quantidade),
      estoqueMinimo: Number(formulario.estoqueMinimo)
    };

    setEnviando(true);
    try {
      if (produtoEditando) {
        await api.put<Produto>(`${API_PRODUTOS_URL}/${produtoEditando.id}`, payload);
        mostrarToast('sucesso', 'Produto atualizado com sucesso!');
      } else {
        await api.post<Produto>(API_PRODUTOS_URL, payload);
        mostrarToast('sucesso', 'Produto cadastrado com sucesso!');
      }

      setEnviando(false);
      setDrawerAberto(false);
      const semAnimacao = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (semAnimacao) {
        finalizarFechamentoDrawer();
      } else {
        timerFechamentoRef.current = setTimeout(
          finalizarFechamentoDrawer,
          DURACAO_FALLBACK_DRAWER_MS
        );
      }
      onRecarregar();
    } catch (erroApi: unknown) {
      console.error('Erro ao salvar produto:', erroApi);
      mostrarToast(
        'erro',
        extrairMensagemErro(erroApi, 'Erro ao salvar produto. Verifique os campos.')
      );
      setEnviando(false);
    }
  };

  const handleExcluirProduto = async (produto: Produto) => {
    if (!window.confirm(`Tem certeza que deseja excluir "${produto.nome}"?`)) return;

    try {
      await api.delete(`${API_PRODUTOS_URL}/${produto.id}`);
      mostrarToast('info', 'Produto excluído com sucesso.');
      onRecarregar();
    } catch (erroExclusao: unknown) {
      console.error('Erro ao excluir produto:', erroExclusao);
      const statusHttp = axios.isAxiosError(erroExclusao)
        ? erroExclusao.response?.status
        : undefined;
      const dados: unknown = axios.isAxiosError(erroExclusao)
        ? erroExclusao.response?.data
        : undefined;
      const ehErroGenericoVinculo =
        statusHttp === 500 ||
        statusHttp === 409 ||
        (dados !== null &&
          typeof dados === 'object' &&
          'error' in dados &&
          (dados as { error?: unknown }).error === 'Internal Server Error');

      if (ehErroGenericoVinculo) {
        mostrarToast(
          'erro',
          'Não foi possível excluir: o produto possui movimentações ou vendas vinculadas.'
        );
      } else {
        mostrarToast(
          'erro',
          extrairMensagemErro(erroExclusao, 'Falha ao excluir o produto.')
        );
      }
    }
  };

  return (
    <div className="produtos-container">
      <header className="produtos-header">
        <div>
          <h2 className="produtos-titulo">Produtos</h2>
          <p className="produtos-subtitulo">
            Catálogo, níveis de estoque, movimentações e balanço de inventário.
          </p>
        </div>

        <button
          ref={botaoNovoProdutoRef}
          type="button"
          className="btn btn-primary produtos-btn-novo"
          onClick={abrirDrawerNovo}
        >
          <Plus size={18} aria-hidden="true" />
          Novo Produto
        </button>
      </header>

      <section className="cloud-surface produtos-filtros" aria-label="Filtros de produtos">
        <div className="produtos-filtros-campos">
          <div className="produtos-busca-wrapper">
            <Search size={16} className="produtos-busca-icone" aria-hidden="true" />
            <input
              type="text"
              className="form-control produtos-busca-input"
              placeholder="Buscar produto por nome ou código de barras..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              aria-label="Buscar produto por nome ou código de barras"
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

          <div className="produtos-filtro-select-grupo">
            <label htmlFor="filtro-categoria" className="produtos-filtro-label">
              Categoria
            </label>
            <select
              id="filtro-categoria"
              className="form-control"
              value={categoriaFiltro}
              onChange={(e) => setCategoriaFiltro(e.target.value)}
            >
              <option value="">Todas</option>
              {categoriasDisponiveis.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="produtos-filtro-select-grupo">
            <label htmlFor="filtro-status" className="produtos-filtro-label">
              Status
            </label>
            <select
              id="filtro-status"
              className="form-control"
              value={statusFiltro}
              onChange={(e) => setStatusFiltro(e.target.value as StatusFiltro)}
            >
              <option value="">Todos</option>
              <option value="normal">Normal</option>
              <option value="baixo">Estoque Baixo</option>
              <option value="esgotado">Esgotado</option>
            </select>
          </div>

          <div className="produtos-filtro-select-grupo">
            <label htmlFor="filtro-ordenacao" className="produtos-filtro-label">
              Ordenar por
            </label>
            <select
              id="filtro-ordenacao"
              className="form-control"
              value={ordenacao}
              onChange={(e) => setOrdenacao(e.target.value as OrdenacaoProduto)}
            >
              <option value="recentes">Mais recentes</option>
              <option value="antigos">Mais antigos</option>
              <option value="maior_preco">Mais caro</option>
              <option value="maior_estoque">Maior estoque</option>
              <option value="alfabetica">Ordem alfabética (A–Z)</option>
            </select>
          </div>
        </div>

        <div className="produtos-filtros-meta">
          <span className="produtos-contador">
            {`${produtosFiltrados.length} de ${listaProdutos.length} ${
              listaProdutos.length === 1 ? 'produto' : 'produtos'
            }`}
          </span>

          {temFiltroAtivo && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={limparFiltros}
            >
              Limpar filtros
            </button>
          )}
        </div>
      </section>

      <section className="cloud-surface produtos-tabela-card">
        {carregando ? (
          <div className="produtos-estado" aria-live="polite">
            <p className="produtos-estado-texto">Carregando produtos...</p>
          </div>
        ) : listaProdutos.length === 0 ? (
          <div className="produtos-estado">
            <p className="produtos-estado-titulo">Nenhum produto cadastrado.</p>
            <p className="produtos-estado-texto">
              Cadastre o primeiro item para começar a controlar o estoque.
            </p>
            <button type="button" className="btn btn-primary" onClick={abrirDrawerNovo}>
              <Plus size={16} aria-hidden="true" />
              Novo Produto
            </button>
          </div>
        ) : produtosFiltrados.length === 0 ? (
          <div className="produtos-estado">
            <p className="produtos-estado-titulo">Nenhum produto encontrado para os filtros aplicados.</p>
            <button type="button" className="btn btn-secondary btn-sm" onClick={limparFiltros}>
              Limpar filtros
            </button>
          </div>
        ) : (
          <div className="produtos-table-wrapper">
            <table className="cloud-table">
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>Categoria</th>
                  <th>Preço</th>
                  <th>Saldo</th>
                  <th>Mínimo</th>
                  <th>Status</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                {produtosOrdenados.map((produto) => {
                  const status = obterStatusEstoque(produto);
                  return (
                    <tr key={`produto-${produto.id}`}>
                      <td className="produtos-nome-cell">
                        <div>{produto.nome}</div>
                        {produto.codigoBarras && (
                          <span className="produtos-sku-sub">{`SKU: ${produto.codigoBarras}`}</span>
                        )}
                      </td>
                      <td>
                        <span className="produtos-categoria-tag">{produto.categoria}</span>
                      </td>
                      <td>{formatadorBRL.format(Number(produto.preco ?? 0))}</td>
                      <td className="produtos-saldo-cell">{produto.quantidade}</td>
                      <td>{produto.estoqueMinimo}</td>
                      <td>
                        <span className={status.classeBadge}>{status.rotulo}</span>
                      </td>
                      <td>
                        <div className="produtos-acoes">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => abrirDrawerEdicao(produto)}
                            title="Editar produto"
                            aria-label={`Editar ${produto.nome}`}
                          >
                            <Pencil size={15} aria-hidden="true" />
                            <span>Editar</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => onAbrirMovimentacao(produto)}
                            title="Movimentar estoque"
                            aria-label={`Movimentar estoque de ${produto.nome}`}
                          >
                            <ArrowLeftRight size={15} aria-hidden="true" />
                            <span>Movimentar</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => onAbrirAjuste(produto)}
                            title="Ajustar"
                            aria-label={`Ajustar inventário de ${produto.nome}`}
                          >
                            <Scale size={15} aria-hidden="true" />
                            <span>Ajustar</span>
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-outline btn-sm"
                            onClick={() => handleExcluirProduto(produto)}
                            title="Excluir produto"
                            aria-label={`Excluir ${produto.nome}`}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                            <span>Excluir</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {drawerMontado && (
        <>
          <div
            className={`drawer-backdrop ${drawerAberto ? 'is-open' : ''}`}
            onMouseDown={aoClicarNoBackdrop}
            aria-hidden="true"
          />

          <aside
            className={`drawer-panel ${drawerAberto ? 'is-open' : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-drawer-produto"
            onTransitionEnd={aoFinalizarTransicaoDrawer}
          >
            <div className="drawer-header">
              <h3 id="titulo-drawer-produto" className="produtos-drawer-titulo">
                {produtoEditando ? 'Editar Produto' : 'Novo Produto'}
              </h3>
              <button
                type="button"
                className="produtos-drawer-fechar"
                onClick={fecharDrawer}
                disabled={enviando}
                aria-label="Fechar painel"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <div className="drawer-body">
              <form
                id="form-novo-produto"
                onSubmit={handleSalvarProduto}
                className="produtos-drawer-form"
                noValidate
              >
                <div className="input-group">
                  <label htmlFor="drawer-produto-nome">Nome do Produto</label>
                  <input
                    id="drawer-produto-nome"
                    ref={primeiroCampoRef}
                    className={`form-control ${errosForm.nome ? 'produtos-input-erro' : ''}`}
                    type="text"
                    placeholder="Ex: Teclado Mecânico"
                    value={formulario.nome}
                    onChange={aoAlterarCampo('nome')}
                    aria-invalid={Boolean(errosForm.nome)}
                    required
                  />
                  {errosForm.nome && (
                    <span className="produtos-campo-erro" role="alert">
                      {errosForm.nome}
                    </span>
                  )}
                </div>

                <div className="input-group">
                  <label htmlFor="drawer-produto-categoria">Categoria</label>
                  <input
                    id="drawer-produto-categoria"
                    className={`form-control ${errosForm.categoria ? 'produtos-input-erro' : ''}`}
                    type="text"
                    placeholder="Ex: Periféricos"
                    value={formulario.categoria}
                    onChange={aoAlterarCampo('categoria')}
                    aria-invalid={Boolean(errosForm.categoria)}
                    required
                  />
                  {errosForm.categoria && (
                    <span className="produtos-campo-erro" role="alert">
                      {errosForm.categoria}
                    </span>
                  )}
                </div>

                <div className="input-group">
                  <label htmlFor="novo-preco">Preço de Venda (R$)</label>
                  <input
                    id="novo-preco"
                    className={`form-control ${errosForm.preco ? 'produtos-input-erro' : ''}`}
                    type="text"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={formulario.preco}
                    onChange={aoAlterarCampo('preco')}
                    aria-invalid={Boolean(errosForm.preco)}
                    required
                  />
                  {errosForm.preco && (
                    <span className="produtos-campo-erro" role="alert">
                      {errosForm.preco}
                    </span>
                  )}
                </div>

                <div className="input-group">
                  <label htmlFor="drawer-produto-preco-custo">Preço de Custo (R$) — opcional</label>
                  <input
                    id="drawer-produto-preco-custo"
                    className={`form-control ${errosForm.precoCusto ? 'produtos-input-erro' : ''}`}
                    type="text"
                    inputMode="decimal"
                    placeholder="0,00"
                    value={formulario.precoCusto}
                    onChange={aoAlterarCampo('precoCusto')}
                    aria-invalid={Boolean(errosForm.precoCusto)}
                  />
                  {errosForm.precoCusto && (
                    <span className="produtos-campo-erro" role="alert">
                      {errosForm.precoCusto}
                    </span>
                  )}
                </div>

                <div className="input-group">
                  <label htmlFor="drawer-produto-codigo-barras">Código de Barras / SKU — opcional</label>
                  <input
                    id="drawer-produto-codigo-barras"
                    className={`form-control ${errosForm.codigoBarras ? 'produtos-input-erro' : ''}`}
                    type="text"
                    maxLength={64}
                    placeholder="Ex: 7891234567890"
                    value={formulario.codigoBarras}
                    onChange={aoAlterarCampo('codigoBarras')}
                    aria-invalid={Boolean(errosForm.codigoBarras)}
                  />
                  {errosForm.codigoBarras && (
                    <span className="produtos-campo-erro" role="alert">
                      {errosForm.codigoBarras}
                    </span>
                  )}
                </div>

                <div className="input-group">
                  <label htmlFor="drawer-produto-quantidade">
                    {produtoEditando ? 'Saldo Atual' : 'Quantidade Inicial'}
                  </label>
                  <input
                    id="drawer-produto-quantidade"
                    className={`form-control ${errosForm.quantidade ? 'produtos-input-erro' : ''}`}
                    type="number"
                    step="1"
                    min="0"
                    placeholder="0"
                    value={formulario.quantidade}
                    onChange={aoAlterarCampo('quantidade')}
                    aria-invalid={Boolean(errosForm.quantidade)}
                    required
                  />
                  {errosForm.quantidade && (
                    <span className="produtos-campo-erro" role="alert">
                      {errosForm.quantidade}
                    </span>
                  )}
                </div>

                <div className="input-group">
                  <label htmlFor="drawer-produto-minimo">Estoque Mínimo</label>
                  <input
                    id="drawer-produto-minimo"
                    className={`form-control ${errosForm.estoqueMinimo ? 'produtos-input-erro' : ''}`}
                    type="number"
                    step="1"
                    min="0"
                    placeholder="Ex: 5"
                    value={formulario.estoqueMinimo}
                    onChange={aoAlterarCampo('estoqueMinimo')}
                    aria-invalid={Boolean(errosForm.estoqueMinimo)}
                    required
                  />
                  {errosForm.estoqueMinimo && (
                    <span className="produtos-campo-erro" role="alert">
                      {errosForm.estoqueMinimo}
                    </span>
                  )}
                </div>
              </form>
            </div>

            <div className="drawer-footer">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={fecharDrawer}
                disabled={enviando}
              >
                Cancelar
              </button>
              <button
                type="submit"
                form="form-novo-produto"
                className="btn btn-primary"
                disabled={enviando}
                aria-busy={enviando}
              >
                {enviando ? 'Salvando...' : produtoEditando ? 'Salvar Alterações' : 'Salvar Produto'}
              </button>
            </div>
          </aside>
        </>
      )}
    </div>
  );
}

export default ProdutosView;
