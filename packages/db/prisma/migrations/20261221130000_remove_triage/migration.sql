-- The batch triage tool, its verdicts and the counter it relied on are gone. How often a member's suggestions were
-- approved or rejected is counted from the suggestions themselves.
DROP TABLE "TriageResult";
DROP TYPE "TriageRecommendation";
ALTER TABLE "User" DROP COLUMN "trustScore";
