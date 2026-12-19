package com.smartstock.backend.security;

import com.smartstock.backend.model.enums.PerfilUsuario;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Component;

@Component
public class TenantContext {

    public Long getEmpresaId() {
        Object claim = getJwt().getClaim("empresaId");
        if (claim instanceof Number numero) {
            return numero.longValue();
        }
        throw new IllegalStateException("Token JWT sem claim empresaId válida.");
    }

    public Long getUsuarioId() {
        try {
            return Long.parseLong(getJwt().getSubject());
        } catch (NumberFormatException e) {
            throw new IllegalStateException("Token JWT sem subject (usuarioId) válido.", e);
        }
    }

    public PerfilUsuario getPerfil() {
        String perfil = getJwt().getClaimAsString("perfil");
        if (perfil == null || perfil.isBlank()) {
            throw new IllegalStateException("Token JWT sem claim de perfil.");
        }
        return PerfilUsuario.valueOf(perfil);
    }

    private Jwt getJwt() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication instanceof JwtAuthenticationToken jwtAuth) {
            return jwtAuth.getToken();
        }
        throw new IllegalStateException("Contexto de segurança sem token JWT autenticado.");
    }
}
