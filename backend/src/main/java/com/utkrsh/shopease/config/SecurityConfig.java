package com.utkrsh.shopease.config;

import com.utkrsh.shopease.security.SecurityErrorHandler;
import java.util.List;
import com.utkrsh.shopease.repository.UserRepository;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Base64;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

    @Value("${FRONTEND_URL:http://localhost:5173}")
    private String frontendUrl;

    @Bean
public SecurityFilterChain securityFilterChain(
        HttpSecurity http,
        SecurityErrorHandler securityErrorHandler)
        throws Exception {

       http
    .cors(cors -> cors
        .configurationSource(corsConfigurationSource())
    )

    .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
.csrf(csrf -> csrf
    .ignoringRequestMatchers(
        "/api/users/change-password",
        "/api/users/profile",
        "/api/ai/chat",
        "/api/wishlist/**",
        "/api/users/register",
        "/api/users/forgot-password",
        "/api/users/reset-password",
        "/api/users/login",
        "/api/cart/add",
        "/api/cart/update",
        "/api/cart/remove/{productId}",
        "/api/orders/place",
        "/api/orders/{orderId}/cancel",
        "/api/categories",
        "/api/categories/{id}/image",
        "/api/products",
"/api/products/{id}",
"/api/admin/orders/{orderId}/status"
    )
)

            .authorizeHttpRequests(auth -> auth
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/users/register",
        "/api/users/forgot-password",
        "/api/users/reset-password",
                    "/api/users/login"
                ).permitAll()

              .requestMatchers(
        HttpMethod.GET,
        "/api/products",
        "/api/products/search",
        "/api/products/{id}",
        "/api/products/category/{categoryId}",
        "/api/products/page",
        "/api/products/search/page",
        "/api/products/category/{categoryId}/page"
).permitAll() 
                
                .requestMatchers("/api/users/me").authenticated()
                .requestMatchers(HttpMethod.GET, "/api/users/profile").authenticated()
                .requestMatchers(HttpMethod.PUT, "/api/users/profile").authenticated()
                .requestMatchers(HttpMethod.PUT, "/api/users/change-password").authenticated()
.requestMatchers(HttpMethod.POST, "/api/cart/add").authenticated()
.requestMatchers(HttpMethod.GET, "/api/cart").authenticated()
.requestMatchers(HttpMethod.PUT, "/api/cart/update").authenticated()
.requestMatchers(HttpMethod.DELETE,
        "/api/cart/remove/{productId}").authenticated()
        .requestMatchers(
        HttpMethod.POST,
        "/api/orders/place"
).authenticated()
.requestMatchers(
        HttpMethod.GET,
        "/api/orders/history"
).authenticated()
.requestMatchers(
        HttpMethod.GET,
        "/api/orders/{orderId}"
).authenticated()
.requestMatchers(
        HttpMethod.PUT,
        "/api/orders/{orderId}/cancel"
).authenticated()
.requestMatchers(
        HttpMethod.GET,
        "/api/categories"
).permitAll()
.requestMatchers(
        HttpMethod.POST,
        "/api/categories"
).hasRole("ADMIN")
.requestMatchers(
        HttpMethod.POST,
        "/api/products"
).hasRole("ADMIN")

.requestMatchers(
        HttpMethod.PUT,
        "/api/products/{id}"
).hasRole("ADMIN")

.requestMatchers(
        HttpMethod.DELETE,
        "/api/products/{id}"
).hasRole("ADMIN")
.requestMatchers(
        "/api/admin/orders",
        "/api/admin/orders/**"
).hasRole("ADMIN")
.requestMatchers(
        HttpMethod.GET,
        "/swagger-ui.html",
        "/swagger-ui/**",
        "/v3/api-docs",
        "/v3/api-docs/**",
        "/v3/api-docs.yaml"
).permitAll()
.requestMatchers(HttpMethod.GET, "/api/images/{id}").permitAll()
.requestMatchers(HttpMethod.PUT, "/api/categories/{id}/image").hasRole("ADMIN")
.requestMatchers(
    "/api/wishlist",
    "/api/wishlist/**"
).authenticated()
.requestMatchers(HttpMethod.POST,
        "/api/ai/chat").authenticated()
.anyRequest().denyAll()
                
)
.exceptionHandling(exception -> exception

    .authenticationEntryPoint(
        (request, response, ex) ->
            securityErrorHandler.handleUnauthorized(
                request, response)
    )

    .accessDeniedHandler(
        (request, response, ex) ->
            securityErrorHandler.handleForbidden(
                request, response)
    )
)

.oauth2ResourceServer(oauth2 -> oauth2

    .authenticationEntryPoint(
        (request, response, ex) ->
            securityErrorHandler.handleUnauthorized(
                request, response)
    )

    .accessDeniedHandler(
        (request, response, ex) ->
            securityErrorHandler.handleForbidden(
                request, response)
    )

    .jwt(jwt -> jwt
        .jwtAuthenticationConverter(
            jwtAuthenticationConverter()
        )
    )
);

return http.build();
    }
    @Bean
public JwtDecoder jwtDecoder(
        @Value("${jwt.secret}") String secret,
        UserRepository userRepository) {

    byte[] keyBytes = Base64.getDecoder().decode(secret);

    SecretKey key = new SecretKeySpec(
            keyBytes, "HmacSHA256");

    NimbusJwtDecoder decoder = NimbusJwtDecoder
            .withSecretKey(key)
            .macAlgorithm(MacAlgorithm.HS256)
            .build();

    return token -> {

        var jwt = decoder.decode(token);

        Long userId;

        try {
            userId = Long.valueOf(jwt.getSubject());
        } catch (NumberFormatException ex) {
            throw new BadJwtException("Invalid token");
        }

        var user = userRepository.findById(userId)
                .orElseThrow(() ->
                        new BadJwtException("Invalid token"));

        Object version = jwt.getClaims().get("tokenVersion");
        Object role = jwt.getClaims().get("role");

        if (!Long.toString(user.getTokenVersion()).equals(version)
                || !user.getRole().name().equals(role)) {

            throw new BadJwtException(
                    "Session expired. Please sign in again.");
        }

        return jwt;
    };
}

@Bean
public JwtAuthenticationConverter jwtAuthenticationConverter() {

    JwtGrantedAuthoritiesConverter authoritiesConverter =
            new JwtGrantedAuthoritiesConverter();

    authoritiesConverter.setAuthoritiesClaimName("role");
    authoritiesConverter.setAuthorityPrefix("ROLE_");

    JwtAuthenticationConverter converter =
            new JwtAuthenticationConverter();

    converter.setJwtGrantedAuthoritiesConverter(
            authoritiesConverter);

    return converter;
}
@Bean
public CorsConfigurationSource corsConfigurationSource() {

    CorsConfiguration configuration =
            new CorsConfiguration();

    configuration.setAllowedOrigins(List.of(
            frontendUrl
    ));

    configuration.setAllowedMethods(List.of(
            "GET",
            "POST",
            "PUT",
            "DELETE",
            "PATCH",
            "OPTIONS"
    ));

    configuration.setAllowedHeaders(List.of(
            "Authorization",
            "Content-Type",
            "Accept"
    ));

    configuration.setAllowCredentials(false);

    configuration.setMaxAge(3600L);

    UrlBasedCorsConfigurationSource source =
            new UrlBasedCorsConfigurationSource();

    source.registerCorsConfiguration(
            "/api/**", configuration);

    return source;
}

}
