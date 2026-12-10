import { z } from "zod";

export const INQUIRY_STATUSES = ["new", "contacted", "in_progress", "converted", "rejected"] as const;

export const inquirySchema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100),
  email: z.string().trim().max(200).pipe(z.email("Please enter a valid email")),
  phone: z
    .string()
    .trim()
    .max(25)
    .refine((v) => v === "" || /^[+\d][\d\s()-]{6,24}$/.test(v), "Please enter a valid phone number"),
  website: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === "" || /^(https?:\/\/)?[\w-]+(\.[\w-]+)+(\/.*)?$/i.test(v), "Please enter a valid website"),
  service: z.string().trim().max(100),
  message: z.string().trim().min(10, "Please tell us a little more (10+ characters)").max(5000),
  sourcePage: z.string().max(300).optional(),
});

export type InquiryInput = z.infer<typeof inquirySchema>;
