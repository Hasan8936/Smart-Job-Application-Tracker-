package com.smartjobtracker.jobs.provider;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.smartjobtracker.config.JobProviderConfig;
import com.smartjobtracker.jobs.discovery.JobNormalizer;
import com.smartjobtracker.jobs.provider.JobProvider.JobPostingCandidate;
import com.smartjobtracker.jobs.provider.JobProvider.JobQuery;
import com.smartjobtracker.jobs.provider.JobProvider.ProviderJob;
import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class JobSpyProviderTest {
    @Test
    void readsTheLargestHeadCountInASizeLabel() {
        assertEquals(200, JobSpyProvider.employees("51 to 200"));
        assertEquals(5000, JobSpyProvider.employees("1,001 to 5,000"));
        assertEquals(10000, JobSpyProvider.employees("10,000+"));
        assertNull(JobSpyProvider.employees(""));
        assertNull(JobSpyProvider.employees(null));
        assertNull(JobSpyProvider.employees("Decline to state"));
    }

    @Test
    void keepsJobsWhoseEmployerIsHiddenWithoutMergingThem() {
        JobProviderConfig config = new JobProviderConfig();
        config.getJobspy().setEnabled(true); config.getJobspy().setServiceUrl("http://jobspy.test");
        config.setMinIntervalMs(0);
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        server.expect(requestTo("http://jobspy.test/search")).andRespond(withSuccess("""
                {"jobs":[
                 {"externalId":"in-1","title":"Full Stack Developer","company":"","location":"KL, IN","applyUrl":"https://in.indeed.com/1","companySize":"11 to 50"},
                 {"externalId":"in-2","title":"Full Stack Developer","company":"","location":"KL, IN","applyUrl":"https://in.indeed.com/2"},
                 {"externalId":"in-3","title":"","company":"Acme","applyUrl":"https://in.indeed.com/3"}]}""", MediaType.APPLICATION_JSON));

        List<ProviderJob> jobs = new JobSpyProvider(config, builder, new ObjectMapper())
                .search(new JobQuery(null, List.of("developer"), List.of("India")), null).jobs();

        assertEquals(List.of("in-1", "in-2"), jobs.stream().map(ProviderJob::externalId).toList(), "a job without a title is still dropped");
        assertEquals(JobSpyProvider.COMPANY_NOT_DISCLOSED, jobs.get(0).company());
        assertEquals(50, jobs.get(0).companyEmployees());
        JobNormalizer normalizer = new JobNormalizer();
        assertNotEquals(normalizer.normalize(JobPostingCandidate.from(jobs.get(0), "jobspy")).getDedupeHash(),
                normalizer.normalize(JobPostingCandidate.from(jobs.get(1), "jobspy")).getDedupeHash());
    }
}
