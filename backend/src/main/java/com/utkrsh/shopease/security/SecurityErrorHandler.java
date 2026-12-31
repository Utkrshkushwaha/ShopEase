package com.utkrsh.shopease.security;

import com.utkrsh.shopease.dto.response.ErrorResponse;
import java.io.IOException;
import java.time.LocalDateTime;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import tools.jackson.databind.json.JsonMapper;

@Component
public class SecurityErrorHandler {

    private final JsonMapper jsonMapper;

    public SecurityErrorHandler(JsonMapper jsonMapper) {
        this.jsonMapper = jsonMapper;
    }

    public void handleUnauthorized(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException {

        response.setHeader("WWW-Authenticate", "Bearer");

        writeError(
                request,
                response,
                HttpStatus.UNAUTHORIZED,
                "Authentication required or invalid token");
    }

    public void handleForbidden(
            HttpServletRequest request,
            HttpServletResponse response)
            throws IOException {

        writeError(
                request,
                response,
                HttpStatus.FORBIDDEN,
                "You do not have permission to access this resource");
    }

    private void writeError(
            HttpServletRequest request,
            HttpServletResponse response,
            HttpStatus status,
            String message) throws IOException {

        ErrorResponse error = new ErrorResponse(
                LocalDateTime.now(),
                status.value(),
                status.getReasonPhrase(),
                message,
                request.getRequestURI()
        );

        response.setStatus(status.value());
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");

        jsonMapper.writeValue(
                response.getOutputStream(), error);
    }
}
