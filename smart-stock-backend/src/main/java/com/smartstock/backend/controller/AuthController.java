package com.smartstock.backend.controller;

import com.smartstock.backend.dto.AuthResponseDTO;
import com.smartstock.backend.dto.LoginRequestDTO;
import com.smartstock.backend.dto.RegistrarLojaRequestDTO;
import com.smartstock.backend.service.AuthService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@CrossOrigin(origins = "*")

public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/registrar-loja")
    public ResponseEntity<?> registrarLoja(@Valid @RequestBody RegistrarLojaRequestDTO dto) {
        try {
            AuthResponseDTO resposta = authService.registrarLoja(dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(resposta);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@Valid @RequestBody LoginRequestDTO dto) {
        try {
            return ResponseEntity.ok(authService.login(dto));
        } catch (SecurityException e) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(e.getMessage());
        }
    }
}
