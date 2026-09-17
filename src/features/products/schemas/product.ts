import { z } from 'zod';

export const productSchema = z
  .object({
    name: z.string().trim().min(1, 'Product name is required').max(255),
    brandId: z.string().optional(),
    taxCategory: z
      .union([z.literal(''), z.enum(['digital_products', 'saas', 'e_book', 'edtech'])])
      .refine((value): boolean => value !== '', 'Tax category is required'),
    description: z.string().max(5000),
    pricingType: z.enum(['one_time', 'recurring', 'usage']),
    priceAmount: z.number().min(0, 'Price must be a positive number.').optional(),
    currency: z.string().length(3),
    discountPercent: z
      .number()
      .min(0, 'Discount must be a positive number.')
      .max(100, 'Discount must be 100 or less')
      .optional(),
    taxInclusive: z.boolean(),
    localizedPricing: z.boolean(),
    purchasingPowerParity: z.boolean(),
    cardOptional: z.boolean(),
    payWhatYouWant: z.boolean(),
    suggestedAmount: z.number().min(0),
    repeatCount: z.number().int().min(0),
    repeatInterval: z.enum(['day', 'week', 'month', 'year']),
    trialPeriodDays: z.number().int().min(0),
    trialAmount: z.number().min(0).optional(),
    subscriptionPeriodCount: z.number().int().min(0),
    subscriptionPeriodInterval: z.enum(['Day', 'Week', 'Month', 'Year']),
    associatedAddonIds: z.array(z.string())
  })
  .superRefine((values, context) => {
    if (values.pricingType === 'recurring' && values.repeatCount < 1) {
      context.addIssue({
        code: 'custom',
        path: ['repeatCount'],
        message: 'Repeat count is required for recurring products'
      });
    }

    if (values.pricingType === 'recurring' && values.subscriptionPeriodCount < 1) {
      context.addIssue({
        code: 'custom',
        path: ['subscriptionPeriodCount'],
        message: 'Subscription period is required for recurring products'
      });
    }

    if (!values.payWhatYouWant && values.priceAmount === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['priceAmount'],
        message: 'Price is required'
      });
    }

    if (values.payWhatYouWant && values.suggestedAmount <= (values.priceAmount ?? 0)) {
      context.addIssue({
        code: 'custom',
        path: ['suggestedAmount'],
        message: 'Suggested price must be greater than minimum price'
      });
    }
  });

export type ProductFormValues = z.infer<typeof productSchema>;
