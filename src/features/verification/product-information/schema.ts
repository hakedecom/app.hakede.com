import { z } from 'zod';
import {
  acquisitionValues,
  deliveryModelValues,
  fulfilmentValues,
  integrationValues,
  productCategoryValues,
  productStageValues,
  riskFlagValues
} from './constants';

const optionalText = (max: number) => z.string().trim().max(max).default('');
const optionalChoice = <T extends readonly [string, ...string[]]>(values: T) =>
  z.union([z.enum(values), z.literal('')]).default('');

function isHttpsUrl(value: string) {
  if (!value) return true;

  try {
    const url = new URL(value.includes('://') ? value : `https://${value}`);
    return url.protocol === 'https:' && Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

const urlList = z.array(optionalText(2048).refine(isHttpsUrl, 'Invalid URL')).max(10).default([]);

export const productInformationDraftSchema = z.object({
  websiteUrls: urlList,
  socialUrls: urlList,
  productDescription: optionalText(5000),
  productCategory: optionalChoice(productCategoryValues),
  fulfilmentMethods: z.array(z.enum(fulfilmentValues)).max(fulfilmentValues.length).default([]),
  fulfilmentDetails: optionalText(2000),
  deliveryModel: optionalChoice(deliveryModelValues),
  riskFlags: z.array(z.enum(riskFlagValues)).max(riskFlagValues.length).default([]),
  integrationMethods: z.array(z.enum(integrationValues)).max(integrationValues.length).default([]),
  acquisitionChannels: z.array(z.enum(acquisitionValues)).max(acquisitionValues.length).default([]),
  acquisitionDetails: optionalText(1000),
  productStage: optionalChoice(productStageValues),
  currentPaymentProvider: optionalText(255)
});

export type ProductInformationDraft = z.infer<typeof productInformationDraftSchema>;

export const productInformationSubmissionSchema = productInformationDraftSchema
  .extend({
    policyAccepted: z.literal(true)
  })
  .superRefine((data, context) => {
    const requireField = (condition: boolean, path: (string | number)[]) => {
      if (!condition) {
        context.addIssue({ code: 'custom', message: 'Required', path });
      }
    };

    requireField(
      data.websiteUrls.some((url) => url.trim()),
      ['websiteUrls']
    );
    requireField(Boolean(data.productDescription), ['productDescription']);
    requireField(Boolean(data.productCategory), ['productCategory']);
    requireField(data.fulfilmentMethods.length > 0, ['fulfilmentMethods']);
    requireField(Boolean(data.fulfilmentDetails), ['fulfilmentDetails']);
    requireField(Boolean(data.deliveryModel), ['deliveryModel']);
    requireField(data.riskFlags.length > 0, ['riskFlags']);
    requireField(data.integrationMethods.length > 0, ['integrationMethods']);
    requireField(data.acquisitionChannels.length > 0, ['acquisitionChannels']);
    requireField(!data.acquisitionChannels.includes('other') || Boolean(data.acquisitionDetails), [
      'acquisitionDetails'
    ]);
    requireField(
      data.socialUrls.some((url) => url.trim()),
      ['socialUrls']
    );
    requireField(Boolean(data.productStage), ['productStage']);
    requireField(Boolean(data.currentPaymentProvider), ['currentPaymentProvider']);

    if (data.riskFlags.includes('none') && data.riskFlags.length > 1) {
      context.addIssue({ code: 'custom', message: 'Invalid risk flags', path: ['riskFlags'] });
    }
  });
