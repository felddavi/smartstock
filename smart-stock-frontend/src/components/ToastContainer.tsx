import { useEffect } from 'react';
import { CircleAlert, CircleCheck, Info, X, type LucideIcon } from 'lucide-react';
import type { TipoToast, Toast } from '../types/ui';

const DURACAO_TOAST_MS = 4000;

const ICONES_TOAST: Record<TipoToast, LucideIcon> = {
  sucesso: CircleCheck,
  erro: CircleAlert,
  info: Info
};

interface ToastItemProps {
  toast: Toast;
  onFechar: (id: number) => void;
}

interface ToastContainerProps {
  toasts: Toast[];
  onFechar: (id: number) => void;
}

function ToastItem({ toast, onFechar }: ToastItemProps) {
  const { id } = toast;
  const Icone = ICONES_TOAST[toast.tipo] ?? Info;

  useEffect(() => {
    const timer = setTimeout(() => onFechar(id), DURACAO_TOAST_MS);
    return () => clearTimeout(timer);
  }, [id, onFechar]);

  return (
    <div className={`toast toast--${toast.tipo}`}>
      <Icone size={18} className="toast-icone" aria-hidden="true" />
      <span className="toast-mensagem">{toast.mensagem}</span>
      <button type="button" className="toast-fechar" onClick={() => onFechar(id)} aria-label="Fechar notificação">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

function ToastContainer({ toasts, onFechar }: ToastContainerProps) {
  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onFechar={onFechar} />
      ))}
    </div>
  );
}

export default ToastContainer;
