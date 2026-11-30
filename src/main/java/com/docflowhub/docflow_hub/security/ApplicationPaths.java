package com.docflowhub.docflow_hub.security;

import java.util.List;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class ApplicationPaths {
	
	@Bean(name="publicPath")
	public List<String> publicPath() {
		return List.of("/api/v*/auth/login","/api/v*/auth/sign-up","/api/v*/csrf-token/public","/api/v*/mail/test","/api/v*/user/activate/account","/api/v*/user/create/password");
	}
	
	@Bean(name="privatePath")
	public List<String> privatePath() {
		return List.of("/api/v*/documents/status","/api/v*/admin/register-user", "/api/v*/user/userDetails", "/api/v*/user/organization","/api/keys","/api/v1/external/documents");
	}

}
