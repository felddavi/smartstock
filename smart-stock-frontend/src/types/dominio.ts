export type TipoMovimentacao =
  | 'ENTRADA_REPOSICAO'
  | 'ENTRADA_DEVOLUCAO'
  | 'SAIDA_VENDA'
  | 'SAIDA_AVARIA';

export interface Produto {
  id: number;
  nome: string;
  categoria: string;
  preco: number;
  quantidade: number;
  estoqueMinimo: number;
}

export interface ProdutoRequestDTO {
  nome: string;
  categoria: string;
  preco: number;
  quantidade: number;
  estoqueMinimo: number;
}

export interface Movimentacao {
  id: number;
  produto: Produto;
  tipoMovimentacao: TipoMovimentacao;
  quantidade: number;
  motivo: string | null;
  dataHora: string;
}

export interface MovimentacaoRequestDTO {
  produtoId: number;
  tipo: TipoMovimentacao;
  quantidade: number;
  motivo: string | null;
}

export interface ItemVendaDTO {
  produtoId: number;
  quantidade: number;
}

export interface VendaRequestDTO {
  itens: ItemVendaDTO[];
}

export interface ItemVendaResponseDTO {
  id: number;
  produtoId: number;
  produtoNome: string;
  quantidade: number;
  precoUnitario: number;
  subtotal: number;
}

export interface VendaResponseDTO {
  id: number;
  dataHora: string;
  valorTotal: number;
  itens: ItemVendaResponseDTO[];
}
