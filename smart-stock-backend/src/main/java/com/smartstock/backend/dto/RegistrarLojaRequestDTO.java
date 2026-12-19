package com.smartstock.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegistrarLojaRequestDTO(
        @NotBlank(message = "O nome da empresa é obrigatório") @Size(max = 120, message = "O nome da empresa deve ter no máximo 120 caracteres") String nomeEmpresa,

        @NotBlank(message = "O identificador (slug) da loja é obrigatório") @Size(max = 80, message = "O slug deve ter no máximo 80 caracteres") @Pattern(regexp = "^[a-z0-9]+(?:-[a-z0-9]+)*$", message = "O slug deve conter apenas letras minúsculas, números e hífens") String slug,

        @NotBlank(message = "O nome do administrador é obrigatório") @Size(max = 120, message = "O nome deve ter no máximo 120 caracteres") String nomeUsuario,

        @NotBlank(message = "O e-mail é obrigatório") @Email(message = "Informe um e-mail válido") @Size(max = 160, message = "O e-mail deve ter no máximo 160 caracteres") String email,

        @NotBlank(message = "A senha é obrigatória") @Size(min = 8, max = 72, message = "A senha deve ter entre 8 e 72 caracteres") String senha) {
}
