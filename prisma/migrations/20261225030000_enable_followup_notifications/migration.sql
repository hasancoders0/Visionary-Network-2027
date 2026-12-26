-- Enable future scheduled reminders. Past reminders remain visible as overdue.
UPDATE "FollowUp" SET "deliveryEligible" = true
WHERE "status" = 'SCHEDULED' AND "dueAt" >= CURRENT_TIMESTAMP AND "deliveryRef" IS NULL;
