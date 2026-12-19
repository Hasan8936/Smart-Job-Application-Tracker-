package com.smartjobtracker.model;

import jakarta.persistence.*;
import java.time.OffsetDateTime;

@Entity
@Table(name = "job_postings", uniqueConstraints = @UniqueConstraint(columnNames = {"provider", "external_id"}))
public class JobPosting {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private String provider;
    @Column(name = "external_id", nullable = false) private String externalId;
    @Column(name = "dedupe_hash", nullable = false) private String dedupeHash;
    @Column(nullable = false) private String company;
    private String title; private String location;
    @Column(name = "employment_type") private String employmentType;
    @Column(name = "work_mode") private String workMode;
    @Column(name = "apply_url", nullable = false, length = 2000) private String applyUrl;
    @Column(name = "posted_at") private OffsetDateTime postedAt;
    @Column(columnDefinition = "text") private String description;
    @Column(name = "logo_url", length = 2000) private String logoUrl;
    @Column(name = "salary_min") private Integer salaryMin; @Column(name = "salary_max") private Integer salaryMax;
    @Column(name = "salary_currency") private String salaryCurrency;
    @Column(name = "salary_estimated") private Boolean salaryEstimated = false;
    /** YEAR, MONTH, WEEK, DAY or HOUR; null when unknown. */
    @Column(name = "salary_period", length = 10) private String salaryPeriod;
    /** PROVIDER (job source API), DESCRIPTION (stated in the posting text) or ESTIMATE (from similar postings). */
    @Column(name = "salary_source", length = 20) private String salarySource;
    /** For ESTIMATE: how many reported salaries the estimate is based on. */
    @Column(name = "salary_sample_size") private Integer salarySampleSize;
    /** Written in a blocked script (see ScriptFilter); hidden from job lists but kept for saved/applied references. */
    @Column(name = "script_blocked", nullable = false) private boolean scriptBlocked = false;
    public boolean isScriptBlocked() { return scriptBlocked; }
    /** ISO country from the location (CountryDetector); null when unknown. */
    @Column(name = "country_code", length = 2) private String countryCode;
    /** Upper end of the head count the job board states for the company; null when not stated (never guessed). */
    @Column(name = "company_employees") private Integer companyEmployees;
    public Integer getCompanyEmployees() { return companyEmployees; }
    public void setCompanyEmployees(Integer v) { companyEmployees = v; }
    public String getCountryCode() { return countryCode; }
    public void setCountryCode(String v) { countryCode = v; }
    public void setScriptBlocked(boolean v) { scriptBlocked = v; }
    public String getSalaryPeriod() { return salaryPeriod; }
    public void setSalaryPeriod(String v) { salaryPeriod = v; }
    public String getSalarySource() { return salarySource; }
    public void setSalarySource(String v) { salarySource = v; }
    public Integer getSalarySampleSize() { return salarySampleSize; }
    public void setSalarySampleSize(Integer v) { salarySampleSize = v; }
    @Column(name = "raw_json", columnDefinition = "text") private String rawJson;
    @Column(name = "created_at", nullable = false) private OffsetDateTime createdAt = OffsetDateTime.now();
    @Column(name = "updated_at", nullable = false) private OffsetDateTime updatedAt = OffsetDateTime.now();
    public Long getId(){return id;} public void setId(Long v){id=v;} public String getProvider(){return provider;} public void setProvider(String v){provider=v;}
    public String getExternalId(){return externalId;} public void setExternalId(String v){externalId=v;} public String getDedupeHash(){return dedupeHash;} public void setDedupeHash(String v){dedupeHash=v;}
    public String getCompany(){return company;} public void setCompany(String v){company=v;} public String getTitle(){return title;} public void setTitle(String v){title=v;} public String getLocation(){return location;} public void setLocation(String v){location=v;}
    public String getEmploymentType(){return employmentType;} public void setEmploymentType(String v){employmentType=v;} public String getWorkMode(){return workMode;} public void setWorkMode(String v){workMode=v;} public String getApplyUrl(){return applyUrl;} public void setApplyUrl(String v){applyUrl=v;}
    public OffsetDateTime getPostedAt(){return postedAt;} public void setPostedAt(OffsetDateTime v){postedAt=v;} public String getDescription(){return description;} public void setDescription(String v){description=v;} public String getLogoUrl(){return logoUrl;} public void setLogoUrl(String v){logoUrl=v;}
    public Integer getSalaryMin(){return salaryMin;} public void setSalaryMin(Integer v){salaryMin=v;} public Integer getSalaryMax(){return salaryMax;} public void setSalaryMax(Integer v){salaryMax=v;} public String getSalaryCurrency(){return salaryCurrency;} public void setSalaryCurrency(String v){salaryCurrency=v;} public Boolean getSalaryEstimated(){return salaryEstimated;} public void setSalaryEstimated(Boolean v){salaryEstimated=v;} public String getRawJson(){return rawJson;} public void setRawJson(String v){rawJson=v;}
    public OffsetDateTime getCreatedAt(){return createdAt;} public void setCreatedAt(OffsetDateTime v){createdAt=v;} public OffsetDateTime getUpdatedAt(){return updatedAt;} public void setUpdatedAt(OffsetDateTime v){updatedAt=v;}
}