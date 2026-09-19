import { z } from 'zod';
import { METER_AGGREGATION_TYPES, METER_OPERATORS } from './api/types';

const conditionSchema = z
  .object({
    key: z.string().trim().min(1).max(120),
    operator: z.enum(METER_OPERATORS),
    value: z.union([z.string().max(1000), z.number().finite(), z.boolean()]),
    value_type: z.enum(['string', 'number', 'boolean'])
  })
  .superRefine((condition, context) => {
    const validType =
      (condition.value_type === 'string' && typeof condition.value === 'string') ||
      (condition.value_type === 'number' && typeof condition.value === 'number') ||
      (condition.value_type === 'boolean' && typeof condition.value === 'boolean');
    if (!validType) {
      context.addIssue({
        code: 'custom',
        path: ['value'],
        message: 'Value does not match its type'
      });
    }
  });

const groupSchema = z.object({
  conjunction: z.enum(['and', 'or']),
  clauses: z.array(conditionSchema).max(100)
});

export const meterSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    description: z.string().max(2000),
    eventName: z.string().trim().min(1).max(120),
    aggregationType: z.enum(METER_AGGREGATION_TYPES),
    aggregationKey: z.string().trim().max(120),
    measurementUnit: z.string().trim().min(1).max(64),
    filterEnabled: z.boolean(),
    filterConjunction: z.enum(['and', 'or']),
    groups: z.array(groupSchema).max(50)
  })
  .superRefine((value, context) => {
    if (value.aggregationType !== 'count' && !value.aggregationKey) {
      context.addIssue({
        code: 'custom',
        path: ['aggregationKey'],
        message: 'Aggregation property is required'
      });
    }
    if (value.filterEnabled) {
      if (value.groups.length === 0) {
        context.addIssue({ code: 'custom', path: ['groups'], message: 'Add at least one group' });
      }
      if (value.groups.some((group) => group.clauses.length === 0)) {
        context.addIssue({
          code: 'custom',
          path: ['groups'],
          message: 'Each group needs at least one condition'
        });
      }
    }
  });

export type MeterFormValues = z.infer<typeof meterSchema>;
