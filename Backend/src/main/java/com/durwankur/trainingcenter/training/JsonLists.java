package com.durwankur.trainingcenter.training;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.SneakyThrows;

import java.util.List;

public final class JsonLists {
    private static final ObjectMapper MAPPER = new ObjectMapper().findAndRegisterModules();
    private static final TypeReference<List<String>> STRING_LIST = new TypeReference<>() {};
    private static final TypeReference<List<TrainingDtos.CourseModule>> MODULE_LIST = new TypeReference<>() {};

    private JsonLists() {}

    @SneakyThrows
    public static String stringify(Object value) {
        return MAPPER.writeValueAsString(value == null ? List.of() : value);
    }

    @SneakyThrows
    static List<String> outcomes(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        return MAPPER.readValue(json, STRING_LIST);
    }

    @SneakyThrows
    static List<TrainingDtos.CourseModule> modules(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        return MAPPER.readValue(json, MODULE_LIST);
    }
}
