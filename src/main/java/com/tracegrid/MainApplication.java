package com.tracegrid;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Main entry point for the Smart Lost and Found Matching System.
 * Bootstraps Spring MVC controllers, Spring Data JPA repositories,
 * Spring Security configuration, and MySQL database persistence.
 */
@SpringBootApplication
public class MainApplication {

    public static void main(String[] args) {
        SpringApplication.run(MainApplication.class, args);
    }
}
