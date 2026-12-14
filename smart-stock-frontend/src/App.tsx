import { useState, useEffect, useCallback, useRef } from 'react';
import api from './api';
import './App.css';
import PdvView from './views/PdvView';
import Topbar from './components/Topbar';
import Sidebar from './components/Sidebar';
import ToastContainer from './components/ToastContainer';
import MovimentacaoModal from './components/MovimentacaoModal';
import AjusteModal from './components/AjusteModal';
import InicioView from './views/InicioView';
import ProdutosView from './views/ProdutosView';
import HistoricoView from './views/HistoricoView';
import type { Movimentacao, Produto, VendaResponseDTO, VendaResumoDTO } from './types/dominio';
import type { MostrarToast, PaginaAtiva, Toast, ItemCarrinho } from './types/ui';
import { extrairMensagemErro } from './utils/mensagemErro';

const API_PRODUTOS_URL = '/api/produtos';
const API_MOVIMENTACOES_URL = '/api/movimentacoes';
const API_VENDAS_URL = '/api/vendas';
const API_VENDAS_RESUMO_URL = '/api/vendas/resumo';
const MAX_TOASTS_VISIVEIS = 3;
const STORAGE_TEMA_KEY = 'smartstock-theme';

const RESUMO_VENDAS_INICIAL: VendaResumoDTO = {
  quantidadeVendas: 0,
  faturamentoTotal: 0,
  ticketMedio: 0
};

type Tema = 'light' | 'dark';

function obterTemaInicial(): Tema {
  if (typeof window === 'undefined') return 'light';
  const salvo = window.localStorage.getItem(STORAGE_TEMA_KEY);
  if (salvo === 'light' || salvo === 'dark') return salvo;
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function App() {
  // Estado global de dados
  const [produtos, setProdutos] = useState<Produto[]>([]);
  const [movimentacoes, setMovimentacoes] = useState<Movimentacao[]>([]);
  const [vendas, setVendas] = useState<VendaResponseDTO[]>([]);
  const [resumoVendas, setResumoVendas] = useState<VendaResumoDTO>(RESUMO_VENDAS_INICIAL);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  // Navegação por estado: 'inicio' | 'produtos' | 'historico' | 'caixa'
  const [paginaAtiva, setPaginaAtiva] = useState<PaginaAtiva>('inicio');
  const [sidebarRecolhida, setSidebarRecolhida] = useState(false);
  const [sidebarMobileAberta, setSidebarMobileAberta] = useState(false);
  const [tema, setTema] = useState<Tema>(obterTemaInicial);

  // Modais de estoque (produto selecionado ou null)
  const [produtoMovimentacao, setProdutoMovimentacao] = useState<Produto | null>(null);
  const [produtoAjuste, setProdutoAjuste] = useState<Produto | null>(null);

  // Carrinho persistente do PDV
  const [carrinho, setCarrinho] = useState<ItemCarrinho[]>([]);

  // Toasts
  const [toasts, setToasts] = useState<Toast[]>([]);
  const proximoToastId = useRef(0);

  const mostrarToast = useCallback<MostrarToast>((tipo, mensagem) => {
    proximoToastId.current += 1;
    const novoToast: Toast = { id: proximoToastId.current, tipo, mensagem: String(mensagem) };
    setToasts((anteriores) => [...anteriores, novoToast].slice(-MAX_TOASTS_VISIVEIS));
  }, []);

  const fecharToast = useCallback((id: number) => {
    setToasts((anteriores) => anteriores.filter((toast) => toast.id !== id));
  }, []);

  // Carrega produtos, movimentações, vendas e resumo comercial em paralelo
  const recarregar = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const [respostaProdutos, respostaMovimentacoes, respostaVendas, respostaResumo] = await Promise.all([
        api.get<Produto[]>(API_PRODUTOS_URL),
        api.get<Movimentacao[]>(API_MOVIMENTACOES_URL),
        api.get<VendaResponseDTO[]>(API_VENDAS_URL),
        api.get<VendaResumoDTO>(API_VENDAS_RESUMO_URL)
      ]);
      setProdutos(Array.isArray(respostaProdutos.data) ? respostaProdutos.data : []);
      setMovimentacoes(Array.isArray(respostaMovimentacoes.data) ? respostaMovimentacoes.data : []);
      setVendas(Array.isArray(respostaVendas.data) ? respostaVendas.data : []);
      setResumoVendas(respostaResumo.data ?? RESUMO_VENDAS_INICIAL);
    } catch (erroCarga: unknown) {
      console.error('Erro ao carregar dados:', erroCarga);
      const mensagem = extrairMensagemErro(erroCarga, 'Falha ao carregar os dados.');
      setErro(mensagem);
      mostrarToast('erro', mensagem);
    } finally {
      setCarregando(false);
    }
  }, [mostrarToast]);

  useEffect(() => {
    let ativo = true;
    void Promise.resolve().then(() => {
      if (ativo) {
        void recarregar();
      }
    });
    return () => {
      ativo = false;
    };
  }, [recarregar]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', tema);
    window.localStorage.setItem(STORAGE_TEMA_KEY, tema);
  }, [tema]);

  const alternarTema = useCallback(() => {
    setTema((atual) => (atual === 'dark' ? 'light' : 'dark'));
  }, []);

  const navegarPara = (pagina: PaginaAtiva) => {
    setPaginaAtiva(pagina);
    setSidebarMobileAberta(false);
  };

  const fecharModalMovimentacao = useCallback(() => setProdutoMovimentacao(null), []);
  const fecharModalAjuste = useCallback(() => setProdutoAjuste(null), []);

  const adicionarProdutoAoCarrinho = useCallback((produto: Produto) => {
    const saldo = Number(produto.quantidade) || 0;
    setCarrinho((atual) => {
      const existente = atual.find((item) => item.produtoId === produto.id);
      if (!existente) {
        return saldo > 0 ? [...atual, { produtoId: produto.id, quantidade: 1 }] : atual;
      }
      if (existente.quantidade >= saldo) return atual;
      return atual.map((item) =>
        item.produtoId === produto.id ? { ...item, quantidade: item.quantidade + 1 } : item
      );
    });
  }, []);

  const decrementarProdutoDoCarrinho = useCallback((produtoId: number) => {
    setCarrinho((atual) =>
      atual.map((item) =>
        item.produtoId === produtoId && item.quantidade > 1
          ? { ...item, quantidade: item.quantidade - 1 }
          : item
      )
    );
  }, []);

  const removerProdutoDoCarrinho = useCallback((produtoId: number) => {
    setCarrinho((atual) => atual.filter((item) => item.produtoId !== produtoId));
  }, []);

  const limparCarrinho = useCallback(() => setCarrinho([]), []);

  return (
    <div className="cloud-shell">
      <Topbar
        menuAberto={sidebarMobileAberta}
        onAlternarMenu={() => setSidebarMobileAberta((aberta) => !aberta)}
        onIrInicio={() => navegarPara('inicio')}
        tema={tema}
        onAlternarTema={alternarTema}
      />

      <div className="cloud-body">
        <Sidebar
          paginaAtiva={paginaAtiva}
          onNavegar={navegarPara}
          recolhida={sidebarRecolhida}
          onAlternarRecolhida={() => setSidebarRecolhida((recolhida) => !recolhida)}
          mobileAberta={sidebarMobileAberta}
          onFecharMobile={() => setSidebarMobileAberta(false)}
        />

        <main className="app-main cloud-content">
          {erro && (
            <div className="alert-banner" role="alert">
              <div>
                <strong>Falha ao carregar:</strong> {erro}{' '}
                <button type="button" className="btn btn-secondary btn-sm" onClick={recarregar} disabled={carregando}>
                  Tentar novamente
                </button>
              </div>
            </div>
          )}

          {paginaAtiva === 'inicio' && (
            <InicioView
              produtos={produtos}
              movimentacoes={movimentacoes}
              resumoVendas={resumoVendas}
              carregando={carregando}
              onAbrirMovimentacao={setProdutoMovimentacao}
              onNavegar={navegarPara}
            />
          )}

          {paginaAtiva === 'historico' && (
            <HistoricoView
              movimentacoes={movimentacoes}
              vendas={vendas}
              resumoVendas={resumoVendas}
              carregando={carregando}
              mostrarToast={mostrarToast}
            />
          )}

          {paginaAtiva === 'produtos' && (
            <ProdutosView
              produtos={produtos}
              carregando={carregando}
              onRecarregar={recarregar}
              onAbrirMovimentacao={setProdutoMovimentacao}
              onAbrirAjuste={setProdutoAjuste}
              mostrarToast={mostrarToast}
            />
          )}

          {paginaAtiva === 'caixa' && (
            <PdvView
              produtos={produtos}
              carrinho={carrinho}
              onAdicionarProduto={adicionarProdutoAoCarrinho}
              onDecrementarProduto={decrementarProdutoDoCarrinho}
              onRemoverProduto={removerProdutoDoCarrinho}
              onLimparCarrinho={limparCarrinho}
              onVendaConcluida={recarregar}
              mostrarToast={mostrarToast}
            />
          )}
        </main>
      </div>

      {produtoMovimentacao && (
        <MovimentacaoModal
          produto={produtoMovimentacao}
          onFechar={fecharModalMovimentacao}
          onConcluido={recarregar}
          mostrarToast={mostrarToast}
        />
      )}

      {produtoAjuste && (
        <AjusteModal
          produto={produtoAjuste}
          onFechar={fecharModalAjuste}
          onConcluido={recarregar}
          mostrarToast={mostrarToast}
        />
      )}

      <ToastContainer toasts={toasts} onFechar={fecharToast} />
    </div>
  );
}

export default App;
