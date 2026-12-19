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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

@Service
public class AuthService {

    private final EmpresaRepository empresaRepository;
    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            EmpresaRepository empresaRepository,
            UsuarioRepository usuarioRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService) {
        this.empresaRepository = empresaRepository;
        this.usuarioRepository = usuarioRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponseDTO registrarLoja(RegistrarLojaRequestDTO dto) {
        String slugNormalizado = dto.slug().trim().toLowerCase(Locale.ROOT);
        String emailNormalizado = dto.email().trim().toLowerCase(Locale.ROOT);

        if (empresaRepository.existsBySlug(slugNormalizado)) {
            throw new IllegalArgumentException("Já existe uma loja cadastrada com este identificador (slug).");
        }
        if (usuarioRepository.existsByEmailIgnoreCase(emailNormalizado)) {
            throw new IllegalArgumentException("Já existe um usuário cadastrado com este e-mail.");
        }

        Empresa empresa = new Empresa();
        empresa.setNome(dto.nomeEmpresa().trim());
        empresa.setSlug(slugNormalizado);
        empresa.setAtivo(true);
        Empresa empresaSalva = empresaRepository.save(empresa);

        Usuario admin = new Usuario();
        admin.setEmpresa(empresaSalva);
        admin.setNome(dto.nomeUsuario().trim());
        admin.setEmail(emailNormalizado);
        admin.setSenhaHash(passwordEncoder.encode(dto.senha()));
        admin.setPerfil(PerfilUsuario.ADMIN_LOJA);
        admin.setAtivo(true);
        Usuario adminSalvo = usuarioRepository.save(admin);

        String token = jwtService.gerarToken(adminSalvo);
        return AuthResponseDTO.from(token, jwtService.getExpirationSeconds(), adminSalvo);
    }

    @Transactional(readOnly = true)
    public AuthResponseDTO login(LoginRequestDTO dto) {
        String emailNormalizado = dto.email().trim().toLowerCase(Locale.ROOT);
        Usuario usuario = usuarioRepository.findByEmailIgnoreCase(emailNormalizado)
                .filter(u -> Boolean.TRUE.equals(u.getAtivo()))
                .filter(u -> Boolean.TRUE.equals(u.getEmpresa().getAtivo()))
                .filter(u -> passwordEncoder.matches(dto.senha(), u.getSenhaHash()))
                .orElseThrow(() -> new SecurityException("Credenciais inválidas."));

        String token = jwtService.gerarToken(usuario);
        return AuthResponseDTO.from(token, jwtService.getExpirationSeconds(), usuario);
    }
}
