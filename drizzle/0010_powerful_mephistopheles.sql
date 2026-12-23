CREATE TABLE "MeetingProtocol" (
	"meetingId" text PRIMARY KEY NOT NULL,
	"participants" text DEFAULT '[]' NOT NULL,
	"markdown" text NOT NULL,
	"createdAt" timestamp (3) DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "CodeChangeRequest" ADD COLUMN "kind" text DEFAULT 'implement' NOT NULL;--> statement-breakpoint
ALTER TABLE "CodeChangeRequest" ADD COLUMN "specRequestId" text;--> statement-breakpoint
ALTER TABLE "Meeting" ADD COLUMN "ownerId" text;--> statement-breakpoint
ALTER TABLE "MeetingProtocol" ADD CONSTRAINT "MeetingProtocol_meetingId_Meeting_id_fk" FOREIGN KEY ("meetingId") REFERENCES "public"."Meeting"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "Meeting" ADD CONSTRAINT "Meeting_ownerId_user_id_fk" FOREIGN KEY ("ownerId") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;