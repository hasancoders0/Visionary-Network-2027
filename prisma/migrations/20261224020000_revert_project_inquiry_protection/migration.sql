-- Preserve any submissions if this rollback is run after the feature received data.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "ProjectInquiry") OR EXISTS (SELECT 1 FROM "InquiryRateLimit") THEN
    RAISE EXCEPTION 'Inquiry protection tables contain data; archive it before reverting.';
  END IF;
END $$;
DROP TABLE "InquiryRateLimit";
DROP TABLE "ProjectInquiry";
