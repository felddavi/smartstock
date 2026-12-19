package com.smartstock.backend.dto;

import com.smartstock.backend.model.Usuario;
import com.smartstock.backend.model.enums.PerfilUsuario;

public record AuthResponseDTO(
        String token,
        String tipo,
        long expiraEmSegundos,
        Long usuarioId,
        String nomeUsuario,
        String email,
        PerfilUsuario perfil,
        Long empresaId,
        String nomeEmpresa,
        String slugEmpresa) {
    public static AuthResponseDTO from(String token, long expiraEmSegundos, Usuario usuario) {
        return new AuthResponseDTO(
                token,
                "Bearer",
                expiraEmSegundos,
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getPerfil(),
                usuario.getEmpresa().getId(),
                usuario.getEmpresa().getNome(),
                usuario.getEmpresa().getSlug());
    }
}
