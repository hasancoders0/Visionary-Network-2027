import { z } from "zod";

export const inquiryStatuses = ["New", "Reviewing", "Reviewed", "Contacted", "Qualified", "Closed"] as const;
export const inquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your name.").max(120, "Your name must be 120 characters or fewer."),
  email: z.string().trim().email("Please enter a valid email address.").max(254, "Your email address is too long.").transform((v) => v.toLowerCase()),
  company: z.string().trim().max(200).default(""),
  kind: z.enum(["service", "product", "other"]),
  itemName: z.string().trim().min(2).max(200),
  slug: z.string().trim().max(200).default(""),
  packageKey: z.enum(["basic", "standard", "premium"]).optional(),
  timeline: z.enum(["", "Soon", "Within 1–2 months", "In 3+ months", "Flexible"]).default(""),
  budget: z.string().trim().max(120).default(""),
  brief: z.string().trim().min(10, "Please describe your goal in at least 10 characters.").max(5000, "Please keep your description under 5,000 characters."),
  contactMethod: z.enum(["email", "whatsapp"]),
  whatsappNumber: z.string().trim().max(32).default(""),
  consent: z.literal(true),
}).superRefine((data, ctx) => {
  if (data.contactMethod === "whatsapp" && !/^\+[1-9]\d{7,14}$/.test(data.whatsappNumber.replace(/[\s()-]/g, ""))) {
    ctx.addIssue({ code: "custom", path: ["whatsappNumber"], message: "Enter a valid WhatsApp number with country code." });
  }
});
