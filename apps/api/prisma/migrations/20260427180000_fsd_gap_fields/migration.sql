-- FSD gap plan: profile opportunity email opt-in, event post-report, mentorship progress log

ALTER TABLE "profiles" ADD COLUMN "opportunityAlertsEmail" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "events" ADD COLUMN "postEventSummary" TEXT,
ADD COLUMN "postEventPhotoUrls" TEXT[] DEFAULT ARRAY[]::TEXT[];

CREATE TABLE "mentorship_progress_entries" (
    "id" UUID NOT NULL,
    "requestId" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "body" VARCHAR(2000) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "mentorship_progress_entries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "mentorship_progress_entries_requestId_idx" ON "mentorship_progress_entries"("requestId");

ALTER TABLE "mentorship_progress_entries" ADD CONSTRAINT "mentorship_progress_entries_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "mentorship_requests"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "mentorship_progress_entries" ADD CONSTRAINT "mentorship_progress_entries_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
