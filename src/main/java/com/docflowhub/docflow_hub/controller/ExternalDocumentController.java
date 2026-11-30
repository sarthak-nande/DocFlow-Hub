package com.docflowhub.docflow_hub.controller;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.docflowhub.docflow_hub.entity.Documents;
import com.docflowhub.docflow_hub.repository.DocumentRepository;

@RestController
@RequestMapping("/api/v1/external/documents")
public class ExternalDocumentController {

    private final DocumentRepository documentRepository;

    public ExternalDocumentController(DocumentRepository documentRepository) {
        this.documentRepository = documentRepository;
    }

    @GetMapping
    public ResponseEntity<?> getOrganizationDocuments(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Authentication authentication) {

        Object principal = authentication.getPrincipal();
        if (!(principal instanceof String organizationId)) {
            return ResponseEntity.status(401).body("API key authentication required");
        }

        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));

        // Returns only documents belonging to this API key's organization
        Page<Documents> docs = documentRepository
                .findByCompanyIdAndDocumentNameContainingIgnoreCase(organizationId, "", pageable);

        return ResponseEntity.ok(docs);
    }
}