import { CircleUser, Menu, Moon, Sun } from 'lucide-react';

interface TopbarProps {
  menuAberto: boolean;
  onAlternarMenu: () => void;
  onIrInicio: () => void;
  tema: 'light' | 'dark';
  onAlternarTema: () => void;
}

function Topbar({ menuAberto, onAlternarMenu, onIrInicio, tema, onAlternarTema }: TopbarProps) {
  return (
    <header className="topbar">
      <button
        type="button"
        className="topbar-logo"
        onClick={onIrInicio}
        aria-label="Ir para a página inicial"
      >
        SMARTSTOCK
      </button>

      <div className="topbar-actions">
        <div className="topbar-user">
          <CircleUser size={22} aria-hidden="true" />
          <span>Operador</span>
        </div>
        <button
          type="button"
          className="topbar-theme-btn"
          onClick={onAlternarTema}
          aria-label={tema === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
          title={tema === 'dark' ? 'Ativar modo claro' : 'Ativar modo escuro'}
        >
          {tema === 'dark' ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
        </button>
        <button
          type="button"
          className="topbar-menu-btn"
          onClick={onAlternarMenu}
          aria-label="Abrir ou fechar menu de navegação"
          aria-expanded={menuAberto}
          aria-controls="menu-lateral"
        >
          <Menu size={22} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}

export default Topbar;
