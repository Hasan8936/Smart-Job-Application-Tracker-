package com.smartjobtracker.repository;

import com.smartjobtracker.model.JobSkill;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface JobSkillRepository extends JpaRepository<JobSkill, Long> {
    List<JobSkill> findByJobPostingIdOrderByName(Long jobPostingId);
    List<JobSkill> findByJobPostingIdIn(java.util.Collection<Long> jobPostingIds);
    /**
     * Runs immediately. A derived delete waits for the flush, after the new skills are inserted, so re-saving a known
     * posting broke the unique (posting, skill) key and lost the whole batch.
     */
    @Modifying
    @Query("delete from JobSkill s where s.jobPostingId = :jobPostingId")
    void deleteByJobPostingId(@Param("jobPostingId") Long jobPostingId);
}