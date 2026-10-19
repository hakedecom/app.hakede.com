import { mutationOptions } from '@tanstack/react-query';
import { getQueryClient } from '@/lib/query-client';
import { createDiscount, updateDiscount } from './service';
import { discountKeys } from './queries';
import type { DiscountMutationPayload } from './types';

export const createDiscountMutation = mutationOptions({
  mutationFn: (data: DiscountMutationPayload) => createDiscount(data),
  onSuccess: () => getQueryClient().invalidateQueries({ queryKey: discountKeys.all })
});

export const updateDiscountMutation = mutationOptions({
  mutationFn: ({ id, values }: { id: string; values: DiscountMutationPayload }) =>
    updateDiscount(id, values),
  onSuccess: () => getQueryClient().invalidateQueries({ queryKey: discountKeys.all })
});
