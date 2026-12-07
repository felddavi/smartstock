export type PaginaAtiva = 'inicio' | 'produtos' | 'historico' | 'caixa';

export type TipoToast = 'sucesso' | 'erro' | 'info';

export interface Toast {
  id: number;
  tipo: TipoToast;
  mensagem: string;
}

export type MostrarToast = (tipo: TipoToast, mensagem: string) => void;

export type ChaveStatusEstoque = 'esgotado' | 'baixo' | 'normal';

export interface StatusEstoque {
  chave: ChaveStatusEstoque;
  rotulo: string;
  classeBadge: string;
}

export interface ItemCarrinho {
  produtoId: number;
  quantidade: number;
}
