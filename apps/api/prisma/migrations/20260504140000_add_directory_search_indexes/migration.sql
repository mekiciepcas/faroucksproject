-- Speed up directory ILIKE searches and OpportunityApplication admin queries.
-- pg_trgm is already enabled by the datasource extensions, but ensure it exists
-- for environments restored from a logical dump.
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Trigram GIN indexes for case-insensitive substring matches used by
-- DirectoryService.search (firstName, lastName + profile fields).
CREATE INDEX IF NOT EXISTS users_first_name_trgm
  ON "users" USING GIN ("firstName" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS users_last_name_trgm
  ON "users" USING GIN ("lastName" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS profiles_title_trgm
  ON "profiles" USING GIN ("title" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS profiles_employer_trgm
  ON "profiles" USING GIN ("employer" gin_trgm_ops);

CREATE INDEX IF NOT EXISTS profiles_field_of_study_trgm
  ON "profiles" USING GIN ("fieldOfStudy" gin_trgm_ops);

-- Admin paging on opportunity applications (already covered by
-- @@index([opportunityId, status]) in the schema, but add a separate
-- ordering index to keep newest-first paging cheap).
CREATE INDEX IF NOT EXISTS opportunity_applications_opportunity_created_at
  ON "opportunity_applications" ("opportunityId", "createdAt" DESC);

-- Fast lookup for a user's own applications page.
CREATE INDEX IF NOT EXISTS opportunity_applications_user_status
  ON "opportunity_applications" ("userId", "status");
