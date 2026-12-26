package com.utkrsh.shopease;

import jakarta.servlet.DispatcherType;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import java.util.Base64;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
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
    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http)
            throws Exception {

        http
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.STATELESS)
            )
.csrf(csrf -> csrf
    .ignoringRequestMatchers(
        "/api/users/register",
        "/api/users/login",
        "/api/cart/add",
        "/api/cart/update",
        "/api/cart/remove/{productId}",
        "/api/orders/place",
        "/api/orders/{orderId}/cancel",
        "/api/categories"
    )
)

            .authorizeHttpRequests(auth -> auth
                .dispatcherTypeMatchers(DispatcherType.ERROR).permitAll()

                .requestMatchers(
                    HttpMethod.POST,
                    "/api/users/register",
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
.anyRequest().denyAll()
                
)
.oauth2ResourceServer(oauth2 -> oauth2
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
        @Value("${jwt.secret}") String secret) {

    byte[] keyBytes = Base64.getDecoder().decode(secret);

    SecretKey key = new SecretKeySpec(
            keyBytes, "HmacSHA256");

    return NimbusJwtDecoder
            .withSecretKey(key)
            .macAlgorithm(MacAlgorithm.HS256)
            .build();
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

}
