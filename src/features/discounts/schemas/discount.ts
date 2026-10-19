import { z } from 'zod';

export const discountSchema = z.object({
  name: z.string().trim().min(1, 'Discount name is required'),
  code: z.string().trim().min(1, 'Discount code is required').max(80),
  type: z.enum(['percentage', 'flat']),
  amount: z.number().positive('Enter a value greater than zero'),
  currency: z.string().length(3),
  productIds: z.array(z.string()),
  customerIds: z.array(z.string()),
  currencyOptions: z.array(
    z.object({
      currency: z.string().length(3),
      amount: z.number().nonnegative(),
      isDefault: z.boolean()
    })
  ),
  startsAt: z.string().optional(),
  endsAt: z.string().optional(),
  subscriptionCycles: z.number().int().positive().optional(),
  usageLimit: z.number().int().positive().optional(),
  perCustomerUsageLimit: z.number().int().positive().optional(),
  minimumOrderValue: z.number().nonnegative().optional(),
  customerEligibility: z.enum(['any', 'first_time', 'existing', 'specific']),
  preserveOnPlanChange: z.boolean(),
  metadata: z.array(z.object({ key: z.string(), value: z.string() }))
});

export type DiscountFormValues = z.infer<typeof discountSchema>;
