package com.smartstock.backend.service;

import com.smartstock.backend.dto.AuthResponseDTO;
import com.smartstock.backend.dto.LoginRequestDTO;
import com.smartstock.backend.dto.RegistrarLojaRequestDTO;
import com.smartstock.backend.model.Empresa;
import com.smartstock.backend.model.Usuario;
import com.smartstock.backend.model.enums.PerfilUsuario;
import com.smartstock.backend.repository.EmpresaRepository;
import com.smartstock.backend.repository.UsuarioRepository;
import com.smartstock.backend.security.JwtService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceTest {

    @Mock
    private EmpresaRepository empresaRepository;

    @Mock
    private UsuarioRepository usuarioRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtService jwtService;

    @InjectMocks
    private AuthService authService;

    @Test
    @DisplayName("Deve registrar nova loja e usuário ADMIN_LOJA com senha codificada e JWT")
    void deveRegistrarLojaComSucesso() {
        RegistrarLojaRequestDTO dto = new RegistrarLojaRequestDTO(
                "  Mercado Central  ", "  Mercado-Central ", "  Maria Silva ", "  MARIA@Loja.com ", "SenhaForte123"
        );

        when(empresaRepository.existsBySlug("mercado-central")).thenReturn(false);
        when(usuarioRepository.existsByEmailIgnoreCase("maria@loja.com")).thenReturn(false);
        when(passwordEncoder.encode("SenhaForte123")).thenReturn("$2a$10$hash");
        when(empresaRepository.save(any(Empresa.class))).thenAnswer(inv -> {
            Empresa e = inv.getArgument(0);
            e.setId(10L);
            return e;
        });
        when(usuarioRepository.save(any(Usuario.class))).thenAnswer(inv -> {
            Usuario u = inv.getArgument(0);
            u.setId(20L);
            return u;
        });
        when(jwtService.gerarToken(any(Usuario.class))).thenReturn("jwt-token-valido");
        when(jwtService.getExpirationSeconds()).thenReturn(3600L);

        AuthResponseDTO resposta = authService.registrarLoja(dto);

        assertEquals("jwt-token-valido", resposta.token());
        assertEquals("Bearer", resposta.tipo());
        assertEquals(3600L, resposta.expiraEmSegundos());
        assertEquals(20L, resposta.usuarioId());
        assertEquals("Maria Silva", resposta.nomeUsuario());
        assertEquals("maria@loja.com", resposta.email());
        assertEquals(PerfilUsuario.ADMIN_LOJA, resposta.perfil());
        assertEquals(10L, resposta.empresaId());
        assertEquals("Mercado Central", resposta.nomeEmpresa());
        assertEquals("mercado-central", resposta.slugEmpresa());

        ArgumentCaptor<Usuario> usuarioCaptor = ArgumentCaptor.forClass(Usuario.class);
        verify(usuarioRepository).save(usuarioCaptor.capture());
        assertEquals("$2a$10$hash", usuarioCaptor.getValue().getSenhaHash());
        assertEquals(PerfilUsuario.ADMIN_LOJA, usuarioCaptor.getValue().getPerfil());
    }

    @Test
    @DisplayName("Deve rejeitar registro quando o slug da loja já existir")
    void deveRejeitarRegistroComSlugDuplicado() {
        RegistrarLojaRequestDTO dto = new RegistrarLojaRequestDTO(
                "Loja A", "loja-a", "Admin", "admin@lojaa.com", "SenhaForte123"
        );
        when(empresaRepository.existsBySlug("loja-a")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> authService.registrarLoja(dto));

        assertTrue(ex.getMessage().contains("slug"));
        verify(empresaRepository, never()).save(any());
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    @DisplayName("Deve rejeitar registro quando o e-mail já estiver cadastrado")
    void deveRejeitarRegistroComEmailDuplicado() {
        RegistrarLojaRequestDTO dto = new RegistrarLojaRequestDTO(
                "Loja A", "loja-a", "Admin", "admin@lojaa.com", "SenhaForte123"
        );
        when(empresaRepository.existsBySlug("loja-a")).thenReturn(false);
        when(usuarioRepository.existsByEmailIgnoreCase("admin@lojaa.com")).thenReturn(true);

        IllegalArgumentException ex = assertThrows(IllegalArgumentException.class,
                () -> authService.registrarLoja(dto));

        assertTrue(ex.getMessage().contains("e-mail"));
        verify(empresaRepository, never()).save(any());
        verify(usuarioRepository, never()).save(any());
    }

    @Test
    @DisplayName("Deve autenticar usuário ativo de empresa ativa com credenciais válidas")
    void deveRealizarLoginComSucesso() {
        Empresa empresa = new Empresa();
        empresa.setId(5L);
        empresa.setNome("Loja Alpha");
        empresa.setSlug("loja-alpha");
        empresa.setAtivo(true);

        Usuario usuario = new Usuario();
        usuario.setId(9L);
        usuario.setEmpresa(empresa);
        usuario.setNome("João Caixa");
        usuario.setEmail("joao@alpha.com");
        usuario.setSenhaHash("$2a$10$hash");
        usuario.setPerfil(PerfilUsuario.OPERADOR_CAIXA);
        usuario.setAtivo(true);

        when(usuarioRepository.findByEmailIgnoreCase("joao@alpha.com")).thenReturn(Optional.of(usuario));
        when(passwordEncoder.matches("Senha123", "$2a$10$hash")).thenReturn(true);
        when(jwtService.gerarToken(usuario)).thenReturn("jwt-login");
        when(jwtService.getExpirationSeconds()).thenReturn(3600L);

        AuthResponseDTO resposta = authService.login(new LoginRequestDTO("  JOAO@alpha.com ", "Senha123"));

        assertEquals("jwt-login", resposta.token());
        assertEquals(9L, resposta.usuarioId());
        assertEquals(5L, resposta.empresaId());
        assertEquals(PerfilUsuario.OPERADOR_CAIXA, resposta.perfil());
    }

    @Test
    @DisplayName("Deve rejeitar login com senha incorreta ou usuário inativo")
    void deveRejeitarLoginInvalido() {
        Empresa empresa = new Empresa();
        empresa.setId(5L);
        empresa.setAtivo(true);

        Usuario usuario = new Usuario();
        usuario.setId(9L);
        usuario.setEmpresa(empresa);
        usuario.setEmail("joao@alpha.com");
        usuario.setSenhaHash("$2a$10$hash");
        usuario.setAtivo(true);

        when(usuarioRepository.findByEmailIgnoreCase("joao@alpha.com")).thenReturn(Optional.of(usuario));
        when(passwordEncoder.matches("errada", "$2a$10$hash")).thenReturn(false);

        SecurityException ex = assertThrows(SecurityException.class,
                () -> authService.login(new LoginRequestDTO("joao@alpha.com", "errada")));

        assertEquals("Credenciais inválidas.", ex.getMessage());
        verifyNoInteractions(jwtService);
    }
}
