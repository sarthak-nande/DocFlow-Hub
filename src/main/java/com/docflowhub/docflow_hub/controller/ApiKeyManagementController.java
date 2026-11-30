package com.docflowhub.docflow_hub.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.docflowhub.docflow_hub.entity.ApiKey;
import com.docflowhub.docflow_hub.entity.Users;
import com.docflowhub.docflow_hub.repository.ApiKeyRepository;
import com.docflowhub.docflow_hub.repository.UserRepository;
import com.docflowhub.docflow_hub.utils.ApiKeyUtil;

@RestController
@RequestMapping("/api/keys")
public class ApiKeyManagementController {

    private final ApiKeyRepository apiKeyRepository;
    private final UserRepository userRepository;

    public ApiKeyManagementController(ApiKeyRepository apiKeyRepository, UserRepository userRepository) {
        this.apiKeyRepository = apiKeyRepository;
        this.userRepository = userRepository;
    }

    @PostMapping("/generate")
    public ResponseEntity<?> generateKey(@RequestParam String name, Authentication authentication) {
        Users admin = userRepository.findByEmail(authentication.getName())
                .orElseThrow(() -> new RuntimeException("User not found"));

        if (!"ROLE_ADMIN".equalsIgnoreCase(admin.getRole()) && !"ADMIN".equalsIgnoreCase(admin.getRole())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Only admins can generate API keys");
        }

        String rawKey = ApiKeyUtil.generateRawKey();

        ApiKey apiKey = new ApiKey();
        apiKey.setOrganizationId(admin.getOrganizationId());
        apiKey.setName(name);
        apiKey.setKeyPrefix(rawKey.substring(0, 14) + "...");
        apiKey.setKeyHash(ApiKeyUtil.hashKey(rawKey));
        apiKey.setCreatedBy(admin.getEmail());
        apiKey.setActive(true);
        apiKeyRepository.save(apiKey);

        // Return rawKey ONLY ONCE
        return ResponseEntity.ok(Map.of(
            "message", "Save this API key now. You will not be able to see it again.",
            "apiKey", rawKey,
            "keyPrefix", apiKey.getKeyPrefix()
        ));
    }

    @GetMapping
    public ResponseEntity<?> listKeys(Authentication authentication) {
        Users admin = userRepository.findByEmail(authentication.getName()).orElseThrow();
        return ResponseEntity.ok(apiKeyRepository.findByOrganizationId(admin.getOrganizationId()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> revokeKey(@PathVariable String id, Authentication authentication) {
        Users admin = userRepository.findByEmail(authentication.getName()).orElseThrow();
        ApiKey key = apiKeyRepository.findById(id).orElseThrow();

        if (!key.getOrganizationId().equals(admin.getOrganizationId())) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Unauthorized");
        }

        key.setActive(false);
        apiKeyRepository.save(key);
        return ResponseEntity.ok("API key revoked");
    }
}