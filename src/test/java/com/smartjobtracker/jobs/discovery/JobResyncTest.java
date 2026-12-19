package com.smartjobtracker.jobs.discovery;

import com.smartjobtracker.jobs.provider.JobProvider;
import com.smartjobtracker.model.JobPosting;
import com.smartjobtracker.repository.JobPostingRepository;
import com.smartjobtracker.repository.JobProviderSyncRepository;
import com.smartjobtracker.repository.JobSkillRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.PlatformTransactionManager;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;

/** Re-syncing against a real schema: one posting that is already stored must not cost the whole batch. */
@DataJpaTest
@ActiveProfiles("test")
class JobResyncTest {
    @Autowired private JobPostingRepository postings;
    @Autowired private JobSkillRepository skills;
    @Autowired private JobProviderSyncRepository syncs;
    @Autowired private PlatformTransactionManager transactions;

    private final List<JobProvider.ProviderJob> found = new ArrayList<>();

    private JobSyncService.SyncResult sync(JobProvider.ProviderJob... jobs) {
        found.clear(); found.addAll(Arrays.asList(jobs));
        JobProvider source = new JobProvider() {
            public String id() { return "jobspy"; }
            public boolean isEnabled() { return true; }
            public Set<Capability> capabilities() { return Set.of(); }
            public ProviderJob fetchJobDetails(String externalId) { return null; }
            public JobBatch search(JobQuery query, String cursor) { return new JobBatch(List.copyOf(found), null); }
        };
        JobSyncService service = new JobSyncService(List.of(source), new JobNormalizer(), new JobDeduplicator(), postings, syncs, skills,
                new JobSkillExtractor(), new SyncProgressStore(), mock(SalaryEstimator.class), new ScriptFilter(List.of("ARABIC")),
                transactions, 0, 1, 10_000L);
        try { return service.sync(new JobProvider.JobQuery("java", List.of(), List.of("India"))); }
        finally { service.shutdown(); }
    }

    private static JobProvider.ProviderJob job(String id, String location) {
        return new JobProvider.ProviderJob(id, "Acme", "Java Developer", location, null, null, "https://example.test/" + id,
                null, "Required skills: Java, Docker and Kubernetes.", null, null, null, null, "{}", null);
    }

    @Test
    void aPostingSeenAgainKeepsItsSkillsAndTheRestOfTheBatch() {
        assertEquals(Map.of(), sync(job("1", "Pune")).providerErrors());
        JobPosting first = postings.findByProviderAndExternalId("jobspy", "1").orElseThrow();
        int skillCount = skills.findByJobPostingIdOrderByName(first.getId()).size();
        assertTrue(skillCount > 0);

        JobSyncService.SyncResult again = sync(job("1", "Pune"), job("2", "Delhi"));
        assertEquals(Map.of(), again.providerErrors());
        assertEquals(2, again.saved());
        assertEquals(skillCount, skills.findByJobPostingIdOrderByName(first.getId()).size());
    }

    @Test
    void aPostingThatBecomesADuplicateOfAnotherDoesNotFailTheBatch() {
        sync(job("1", "Pune"), job("2", "Delhi"));
        JobSyncService.SyncResult moved = sync(job("2", "Pune"), job("3", "Chennai"));
        postings.flush();
        assertEquals(Map.of(), moved.providerErrors());
        assertEquals(3, postings.count());
    }
}
