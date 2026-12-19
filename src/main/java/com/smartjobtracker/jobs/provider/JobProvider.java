package com.smartjobtracker.jobs.provider;

import java.util.List;
import java.util.Set;

public interface JobProvider {
    String id();
    boolean isEnabled();
    Set<Capability> capabilities();
    /** Lower runs first. A sync stores each source as soon as it finishes, so the fast, most relevant ones go first. */
    default int priority() { return 50; }
    JobBatch search(JobQuery query, String cursor);
    ProviderJob fetchJobDetails(String externalId);
    default JobPostingCandidate normalize(ProviderJob job) {
        return JobPostingCandidate.from(job, id());
    }

    enum Capability { SALARY, LOGO, POSTED_DATE, OFFICIAL_APPLY_URL }

    /** {@code postedWithinHours}: only postings newer than this (null = the provider's default window). */
    record JobQuery(String keywords, List<String> roles, List<String> locations, Integer postedWithinHours) {
        public JobQuery {
            roles = roles == null ? List.of() : List.copyOf(roles);
            locations = locations == null ? List.of() : List.copyOf(locations);
        }
        public JobQuery(String keywords, List<String> roles, List<String> locations) {
            this(keywords, roles, locations, null);
        }
    }

    record JobBatch(List<ProviderJob> jobs, String nextCursor) {
        public JobBatch { jobs = jobs == null ? List.of() : List.copyOf(jobs); }
    }

    record ProviderJob(String externalId, String company, String title, String location,
                       String employmentType, String workMode, String applyUrl,
                       String postedAt, String description, String logoUrl,
                       Integer salaryMin, Integer salaryMax, String salaryCurrency,
                       String rawJson, String salaryPeriod, Integer companyEmployees) {
        /** For sources that don't report the company size. */
        public ProviderJob(String externalId, String company, String title, String location,
                           String employmentType, String workMode, String applyUrl,
                           String postedAt, String description, String logoUrl,
                           Integer salaryMin, Integer salaryMax, String salaryCurrency,
                           String rawJson, String salaryPeriod) {
            this(externalId, company, title, location, employmentType, workMode, applyUrl, postedAt, description,
                    logoUrl, salaryMin, salaryMax, salaryCurrency, rawJson, salaryPeriod, null);
        }
        /** For sources that report no salary period; {@code salaryPeriod} is YEAR/MONTH/WEEK/DAY/HOUR otherwise. */
        public ProviderJob(String externalId, String company, String title, String location,
                           String employmentType, String workMode, String applyUrl,
                           String postedAt, String description, String logoUrl,
                           Integer salaryMin, Integer salaryMax, String salaryCurrency, String rawJson) {
            this(externalId, company, title, location, employmentType, workMode, applyUrl, postedAt, description,
                    logoUrl, salaryMin, salaryMax, salaryCurrency, rawJson, null);
        }
    }

    record JobPostingCandidate(String provider, String externalId, String company, String title,
                               String location, String employmentType, String workMode,
                               String applyUrl, String postedAt, String description, String logoUrl,
                               Integer salaryMin, Integer salaryMax, String salaryCurrency,
                               String rawJson, String salaryPeriod, Integer companyEmployees) {
        public static JobPostingCandidate from(ProviderJob job, String provider) {
            return new JobPostingCandidate(provider, job.externalId(), job.company(), job.title(),
                    job.location(), job.employmentType(), job.workMode(), job.applyUrl(), job.postedAt(),
                    job.description(), job.logoUrl(), job.salaryMin(), job.salaryMax(),
                    job.salaryCurrency(), job.rawJson(), job.salaryPeriod(), job.companyEmployees());
        }
    }
}