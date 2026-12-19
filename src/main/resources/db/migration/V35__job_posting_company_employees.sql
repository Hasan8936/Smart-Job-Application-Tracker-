-- Upper end of the company head count stated by the job board (Indeed's "51 to 200" is stored as 200); null when the
-- board doesn't state it. Used to rank small companies higher and to label them. Additive; existing rows stay null.
ALTER TABLE job_postings ADD COLUMN IF NOT EXISTS company_employees INTEGER;
