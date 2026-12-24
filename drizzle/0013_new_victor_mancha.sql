CREATE TABLE "ProjectInvite" (
	"projectId" text NOT NULL,
	"email" text NOT NULL,
	"role" text NOT NULL,
	"createdAt" timestamp (3) DEFAULT now() NOT NULL,
	CONSTRAINT "ProjectInvite_projectId_email_pk" PRIMARY KEY("projectId","email")
);
--> statement-breakpoint
CREATE TABLE "ProjectMember" (
	"projectId" text NOT NULL,
	"userId" text NOT NULL,
	"role" text NOT NULL,
	"createdAt" timestamp (3) DEFAULT now() NOT NULL,
	CONSTRAINT "ProjectMember_projectId_userId_pk" PRIMARY KEY("projectId","userId")
);
--> statement-breakpoint
CREATE TABLE "Project" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"githubRepoUrl" text,
	"githubInstallationId" text,
	"createdAt" timestamp (3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "Meeting" ADD COLUMN "projectId" text;--> statement-breakpoint
ALTER TABLE "ProjectInvite" ADD CONSTRAINT "ProjectInvite_projectId_Project_id_fk" FOREIGN KEY ("projectId") REFERENCES "public"."Project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ProjectMember" ADD CONSTRAINT "ProjectMember_projectId_Project_id_fk" FOREIGN KEY ("projectId") REFERENCES "public"."Project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ProjectMember" ADD CONSTRAINT "ProjectMember_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ProjectMember_userId_idx" ON "ProjectMember" USING btree ("userId");--> statement-breakpoint
ALTER TABLE "Meeting" ADD CONSTRAINT "Meeting_projectId_Project_id_fk" FOREIGN KEY ("projectId") REFERENCES "public"."Project"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "Meeting_projectId_idx" ON "Meeting" USING btree ("projectId");--> statement-breakpoint
-- Existing meetings: per owner, one project for each repository and one named
-- "Earlier meetings" for those without. GitHub connections are not carried over,
-- because nobody checked whose they were; each project connects once.
CREATE TEMPORARY TABLE "_meeting_project" ON COMMIT DROP AS
SELECT m."id" AS "meetingId", m."ownerId", r."repo", m."createdAt",
	'p' || md5(m."ownerId" || ':' || lower(coalesce(r."repo", ''))) AS "projectId"
FROM "Meeting" m
CROSS JOIN LATERAL (
	SELECT nullif(regexp_replace(regexp_replace(trim(m."githubRepoUrl"), '^(https?://)?(www\.)?github\.com/', '', 'i'), '(\.git)?/*$', ''), '') AS "repo"
) r
WHERE m."ownerId" IS NOT NULL;--> statement-breakpoint
INSERT INTO "Project" ("id", "name", "githubRepoUrl", "createdAt")
SELECT "projectId", coalesce(regexp_replace(min("repo"), '^.*/', ''), 'Earlier meetings'), min("repo"), min("createdAt")
FROM "_meeting_project" GROUP BY "projectId";--> statement-breakpoint
INSERT INTO "ProjectMember" ("projectId", "userId", "role")
SELECT DISTINCT "projectId", "ownerId", 'owner' FROM "_meeting_project";--> statement-breakpoint
UPDATE "Meeting" m SET "projectId" = p."projectId" FROM "_meeting_project" p WHERE p."meetingId" = m."id";
