package com.smartstock.backend.security;

import com.smartstock.backend.model.Empresa;
import com.smartstock.backend.model.Usuario;
import com.smartstock.backend.model.enums.PerfilUsuario;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;

import static org.junit.jupiter.api.Assertions.*;

class JwtServiceTest {

    private static final String CHAVE_TESTE = "smartstock-chave-exclusiva-de-testes-jwt-com-mais-de-32-bytes";

    @Test
    @DisplayName("Deve gerar JWT HS256 válido com claims de usuário, empresa e perfil")
    void deveGerarTokenValidoComClaimsEsperadas() {
        SecurityConfig securityConfig = new SecurityConfig();
        JwtEncoder encoder = securityConfig.jwtEncoder(CHAVE_TESTE);
        JwtDecoder decoder = securityConfig.jwtDecoder(CHAVE_TESTE);
        JwtService jwtService = new JwtService(encoder, 3600L);

        Empresa empresa = new Empresa();
        empresa.setId(42L);
        empresa.setNome("Loja Teste");
        empresa.setSlug("loja-teste");

        Usuario usuario = new Usuario();
        usuario.setId(7L);
        usuario.setEmpresa(empresa);
        usuario.setNome("Ana Admin");
        usuario.setEmail("ana@loja.com");
        usuario.setPerfil(PerfilUsuario.ADMIN_LOJA);

        String token = jwtService.gerarToken(usuario);
        Jwt decoded = decoder.decode(token);

        assertNotNull(token);
        assertEquals(3600L, jwtService.getExpirationSeconds());
        assertEquals("smartstock-backend", decoded.getClaimAsString("iss"));
        assertEquals("7", decoded.getSubject());
        assertEquals(42L, ((Number) decoded.getClaim("empresaId")).longValue());
        assertEquals("ADMIN_LOJA", decoded.getClaimAsString("perfil"));
        assertEquals("ana@loja.com", decoded.getClaimAsString("email"));
        assertNotNull(decoded.getIssuedAt());
        assertNotNull(decoded.getExpiresAt());
        assertTrue(decoded.getExpiresAt().isAfter(decoded.getIssuedAt()));
    }
}
