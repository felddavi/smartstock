import axios from 'axios';

interface RespostaErroApi {
  message?: unknown;
}

// Extrai o texto de erro retornado pela API (corpo texto puro ou JSON) ou a mensagem do Axios
export function extrairMensagemErro(erro: unknown, mensagemPadrao: string): string {
  if (axios.isAxiosError(erro)) {
    const dados: unknown = erro.response?.data;
    if (typeof dados === 'string' && dados) return dados;
    if (dados && typeof dados === 'object' && 'message' in dados) {
      const { message } = dados as RespostaErroApi;
      if (typeof message === 'string' && message) return message;
    }
    return erro.message || mensagemPadrao;
  }

  if (erro instanceof Error && erro.message) {
    return erro.message;
  }

  return mensagemPadrao;
}
