package com.durwankur.trainingcenter.visitor;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class VisitorService {

    private final VisitorRepository repo;

    public Map<String, Object> summary(int days) {
        Instant since = Instant.now().minus(days, ChronoUnit.DAYS);
        Instant today = Instant.now().minus(1, ChronoUnit.DAYS);

        long total      = repo.countByCreatedAtAfter(since);
        long todayCount = repo.countByCreatedAtAfter(today);
        long unique     = repo.countUniqueSessions(since);

        List<Map<String,Object>> topPages   = toMap2(repo.topPages(since, PageRequest.of(0,10)), "page","visits");
        List<Map<String,Object>> byDevice   = toMap2(repo.byDevice(since),  "device","count");
        List<Map<String,Object>> byBrowser  = toMap2(repo.byBrowser(since), "browser","count");
        List<Map<String,Object>> byOs       = toMap2(repo.byOs(since),      "os","count");
        List<Map<String,Object>> byCountry  = toMap2(repo.byCountry(since, PageRequest.of(0,10)), "country","count");
        List<Map<String,Object>> daily      = toMap2(repo.dailyCounts(since), "date","count");

        Map<String,Object> result = new LinkedHashMap<>();
        result.put("totalVisits",    total);
        result.put("todayVisits",    todayCount);
        result.put("uniqueSessions", unique);
        result.put("topPages",   topPages);
        result.put("byDevice",   byDevice);
        result.put("byBrowser",  byBrowser);
        result.put("byOs",       byOs);
        result.put("byCountry",  byCountry);
        result.put("daily",      daily);
        return result;
    }

    private List<Map<String,Object>> toMap2(List<Object[]> rows, String k1, String k2) {
        return rows.stream().map(r -> {
            Map<String,Object> m = new LinkedHashMap<>();
            m.put(k1, r[0] != null ? r[0].toString() : "Unknown");
            m.put(k2, r[1]);
            return m;
        }).collect(Collectors.toList());
    }
}
