import { z } from 'zod';

const priceSchema = z
  .object({
    type: z.enum(['one_time', 'recurring', 'usage']),
    currency: z.string().regex(/^[A-Z]{3}$/, 'Currency must be a 3-letter ISO code'),
    amount: z.number().int().min(1).max(100_000_000),
    discount_percent: z.number().min(0).max(100).optional(),
    tax_inclusive: z.boolean().optional(),
    purchasing_power_parity: z.boolean().optional(),
    card_optional: z.boolean().optional(),
    payment_frequency_count: z.number().int().positive().max(120).optional(),
    payment_frequency_interval: z.enum(['Day', 'Week', 'Month', 'Year']).optional(),
    subscription_period_count: z.number().int().positive().max(120).optional(),
    subscription_period_interval: z.enum(['Day', 'Week', 'Month', 'Year']).optional(),
    trial_period_days: z.number().int().min(0).max(3650).optional(),
    trial_amount: z.number().int().min(0).max(100_000_000).optional(),
    suggested_amount: z.number().int().min(0).max(100_000_000).optional(),
    pay_what_you_want: z.boolean().optional(),
    pricing_mode: z.enum(['by_country', 'by_currency']).optional()
  })
  .strict();

const localizedPriceSchema = z.object({
  currency: z.string().regex(/^[A-Z]{3}$/),
  amount: z.number().int().min(0).max(100_000_000)
});

const countryPriceSchema = localizedPriceSchema.extend({
  country: z.string().regex(/^[A-Z]{2}$/)
});

const meterConfigSchema = z
  .object({
    meter_id: z.string().trim().min(1).max(255),
    free_threshold: z.number().finite().min(0),
    bill_in_credits: z.boolean(),
    credit_id: z.string().trim().min(1).max(255).optional(),
    price_per_unit: z.number().finite().min(0),
    units_per_credit: z.number().finite().positive()
  })
  .strict();

const productCreditEntitlementSchema = z
  .object({
    credit_entitlement_id: z.string().trim().min(1).max(255),
    credit_name: z.string().max(255).optional(),
    unit_name: z.string().max(255).optional(),
    type: z.enum(['custom', 'fiat']).optional(),
    credits_amount: z.number().finite().positive().max(1_000_000_000),
    currency: z
      .string()
      .regex(/^[A-Z]{3}$/)
      .nullable()
      .optional(),
    expires_after_days: z.number().int().min(0).max(36500).nullable().optional(),
    rollover_enabled: z.boolean().optional(),
    max_rollover_count: z.number().int().min(0).nullable().optional(),
    overage_enabled: z.boolean().optional(),
    overage_behavior: z.string().max(64).nullable().optional(),
    proration_behavior: z.string().max(64).nullable().optional(),
    low_balance_threshold_percent: z.number().int().min(0).max(100).nullable().optional(),
    trial_credits_expire_after_trial: z.boolean().optional(),
    metadata: z.record(z.string().max(100), z.string().max(1000)).optional(),
    overage_limit: z.number().finite().min(0).nullable().optional(),
    price_per_unit: z.number().finite().min(0).nullable().optional(),
    rollover_percentage: z.number().int().min(0).max(100).nullable().optional(),
    rollover_timeframe_count: z.number().int().min(0).nullable().optional(),
    rollover_timeframe_interval: z.string().max(32).nullable().optional(),
    trial_credits: z.number().finite().min(0).nullable().optional()
  })
  .strict();

export const productMutationApiSchema = z
  .object({
    name: z.string().trim().min(1).max(100),
    brand_id: z.string().trim().min(1).max(255).optional(),
    tax_category: z.enum(['digital_products', 'saas', 'e_book', 'edtech']),
    description: z.string().max(1000).optional(),
    price: priceSchema,
    metadata: z.record(z.string().max(100), z.string().max(1000)).optional(),
    addon_ids: z.array(z.string().trim().min(1).max(255)).max(100).optional(),
    meter_ids: z.array(z.string().trim().min(1).max(255)).max(50).optional(),
    meter_configs: z.array(meterConfigSchema).max(50).optional(),
    credit_entitlements: z.array(productCreditEntitlementSchema).max(5).optional(),
    country_prices: z.array(countryPriceSchema).max(250).optional(),
    currency_prices: z.array(localizedPriceSchema).max(250).optional(),
    image_data: z.string().max(5_000_000).optional(),
    image_content_type: z.enum(['image/jpeg', 'image/png', 'image/webp']).optional(),
    remove_image: z.boolean().optional()
  })
  .strict()
  .superRefine((payload, context) => {
    if (payload.metadata && Object.keys(payload.metadata).length > 50) {
      context.addIssue({ code: 'custom', path: ['metadata'], message: 'Too many metadata fields' });
    }

    if (payload.price.type === 'recurring') {
      if (!payload.price.payment_frequency_count || !payload.price.payment_frequency_interval) {
        context.addIssue({
          code: 'custom',
          path: ['price'],
          message: 'Recurring billing details are required'
        });
      }
    }

    if (payload.price.type === 'usage' && (!payload.meter_ids || payload.meter_ids.length === 0)) {
      context.addIssue({
        code: 'custom',
        path: ['meter_ids'],
        message: 'At least one meter is required for usage-based products'
      });
    }

    if (payload.price.type === 'usage') {
      payload.meter_configs?.forEach((config, index) => {
        if (!config.bill_in_credits && config.price_per_unit <= 0) {
          context.addIssue({
            code: 'custom',
            path: ['meter_configs', index, 'price_per_unit'],
            message: 'Price per unit must be greater than zero'
          });
        }
        if (config.bill_in_credits && !config.credit_id) {
          context.addIssue({
            code: 'custom',
            path: ['meter_configs', index, 'credit_id'],
            message: 'Credit is required when billing usage in credits'
          });
        }
      });
    }

    if (
      payload.price.pay_what_you_want &&
      payload.price.suggested_amount !== undefined &&
      payload.price.suggested_amount > 0 &&
      payload.price.suggested_amount <= payload.price.amount
    ) {
      context.addIssue({
        code: 'custom',
        path: ['price', 'suggested_amount'],
        message: 'Suggested amount must exceed the minimum amount'
      });
    }

    if (payload.price.pricing_mode === 'by_country' && payload.currency_prices?.length) {
      context.addIssue({
        code: 'custom',
        path: ['currency_prices'],
        message: 'Currency prices require currency pricing mode'
      });
    }

    if (payload.price.pricing_mode === 'by_currency' && payload.country_prices?.length) {
      context.addIssue({
        code: 'custom',
        path: ['country_prices'],
        message: 'Country prices require country pricing mode'
      });
    }
  });
