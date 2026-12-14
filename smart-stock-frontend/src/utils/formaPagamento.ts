import type { FormaPagamento } from '../types/dominio';

export const ROTULOS_FORMA_PAGAMENTO: Record<FormaPagamento, string> = {
  DINHEIRO: 'Dinheiro',
  PIX: 'PIX',
  CARTAO_DEBITO: 'Cartão de Débito',
  CARTAO_CREDITO: 'Cartão de Crédito',
};

export interface OpcaoFormaPagamento {
  valor: FormaPagamento;
  rotulo: string;
}

export const OPCOES_FORMA_PAGAMENTO: OpcaoFormaPagamento[] = (
  Object.keys(ROTULOS_FORMA_PAGAMENTO) as FormaPagamento[]
).map((valor) => ({
  valor,
  rotulo: ROTULOS_FORMA_PAGAMENTO[valor],
}));

export function obterRotuloFormaPagamento(
  forma: FormaPagamento | string | null | undefined
): string {
  if (forma && forma in ROTULOS_FORMA_PAGAMENTO) {
    return ROTULOS_FORMA_PAGAMENTO[forma as FormaPagamento];
  }
  return forma ? String(forma) : '-';
}
