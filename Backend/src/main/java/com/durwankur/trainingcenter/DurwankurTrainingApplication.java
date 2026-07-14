package com.durwankur.trainingcenter;

import com.durwankur.trainingcenter.config.AppProperties;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.cache.annotation.EnableCaching;
import org.springframework.scheduling.annotation.EnableScheduling;

@EnableCaching
@EnableScheduling
@SpringBootApplication
@EnableConfigurationProperties(AppProperties.class)
public class DurwankurTrainingApplication {
    public static void main(String[] args) {
        SpringApplication.run(DurwankurTrainingApplication.class, args);
    }
}
