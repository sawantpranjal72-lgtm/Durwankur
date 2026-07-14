package com.durwankur.trainingcenter.cms;

import java.util.Map;

public class PageContentDtos {
    public record ContentRequest(String contentKey, String contentValue, String pageSlug, String contentType) {}
    public record PageContentResponse(String contentKey, String contentValue, String pageSlug, String contentType) {}
    public record BulkContentResponse(Map<String, String> contents) {}
}
