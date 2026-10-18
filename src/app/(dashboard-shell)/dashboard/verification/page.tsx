import { auth } from '@clerk/nextjs/server';
import PageContainer from '@/components/layout/page-container';
import { AccountVerificationFlow } from '@/features/overview/components/account-verification-flow';
import { type VerificationCaseStatus } from '@/features/verification/case-status';
import type { ProductInformationDraft } from '@/features/verification/product-information/schema';
import type { BankVerificationDraft } from '@/features/verification/bank/schema';
import { getServerI18n } from '@/i18n/server';
import { internalApiRequest } from '@/lib/internal-api';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();
  return { title: 'Hakede', description: t('pages.verification.description') };
}

export default async function VerificationPage() {
  const authObject = await auth();
  const { t } = await getServerI18n();
  if (!authObject.userId || !authObject.orgId) return null;

  const response = await internalApiRequest('/verification/details');
  if (!response.ok) return null;
  const details = (await response.json()) as VerificationDetails;
  const cases = details.verificationCases ?? [];
  const caseStatus = (type: string): VerificationCaseStatus | null => {
    const status = cases.find((item) => item.type === type)?.status;
    return status && verificationStatuses.has(status) ? status : null;
  };

  const product = details.productInformation;
  const productOptions = product?.options ?? [];
  const selected = (group: string) =>
    productOptions.filter((option) => option.group === group).map((option) => option.code);
  const displayUrl = (url: string) => url.replace(/^https:\/\//, '');
  const initialProductInformationDraft: ProductInformationDraft | null = product
    ? ({
        websiteUrls: product.websiteUrls
          .filter((item) => item.type === 'website')
          .map((item) => displayUrl(item.url)),
        socialUrls: product.websiteUrls
          .filter((item) => item.type === 'social_profile')
          .map((item) => displayUrl(item.url)),
        productDescription: product.productDescription ?? '',
        productCategory: product.productCategory ?? '',
        fulfilmentMethods: selected('fulfilment') as ProductInformationDraft['fulfilmentMethods'],
        fulfilmentDetails: product.fulfilmentDetails ?? '',
        deliveryModel: product.deliveryModel ?? '',
        riskFlags: selected('risk_flag') as ProductInformationDraft['riskFlags'],
        integrationMethods: selected(
          'integration'
        ) as ProductInformationDraft['integrationMethods'],
        acquisitionChannels: selected(
          'acquisition'
        ) as ProductInformationDraft['acquisitionChannels'],
        acquisitionDetails: product.acquisitionDetails ?? '',
        productStage: product.productStage ?? '',
        currentPaymentProvider: product.currentPaymentProvider ?? ''
      } as ProductInformationDraft)
    : null;

  return (
    <PageContainer
      pageTitle={t('pages.verification.title')}
      pageDescription={t('pages.verification.description')}
    >
      <AccountVerificationFlow
        initialBusinessType={
          details.business?.businessType === 'individual' ||
          details.business?.businessType === 'registered-business'
            ? details.business.businessType
            : null
        }
        initialProductInformationDraft={
          initialProductInformationDraft as ProductInformationDraft | null
        }
        initialProductInformationDraftSavedAt={product?.updatedAt ?? null}
        initialProductInformationPolicyAccepted={Boolean(product?.policyAccepted)}
        initialBankVerificationDraft={details.bankVerification}
        initialBusinessVerification={details.businessVerification}
        initialReviewNotes={details.reviewNotes}
        initialVerificationStatuses={{
          productInformation: caseStatus('product_information'),
          identityVerification: caseStatus('identity'),
          businessVerification: caseStatus('business'),
          bankVerification: caseStatus('bank')
        }}
      />
    </PageContainer>
  );
}

const verificationStatuses = new Set<VerificationCaseStatus>([
  'draft',
  'pending',
  'changes_requested',
  'approved',
  'rejected',
  'withdrawn',
  'superseded',
  'disabled'
]);

type VerificationDetails = {
  business: { businessType: string } | null;
  verificationCases: Array<{ type: string; status: VerificationCaseStatus }>;
  productInformation: {
    websiteUrls: Array<{ type: string; url: string }>;
    options: Array<{ group: string; code: string }>;
    productDescription: string | null;
    productCategory: ProductInformationDraft['productCategory'] | null;
    fulfilmentDetails: string | null;
    deliveryModel: string | null;
    productStage: string | null;
    currentPaymentProvider: string | null;
    acquisitionDetails: string | null;
    updatedAt: string | null;
    policyAccepted: boolean;
  } | null;
  bankVerification: BankVerificationDraft | null;
  businessVerification: {
    registeredName: string;
    registrationNumber: string;
    taxCountryCode: string;
    taxRegistrationNumber: string;
    directors: Array<{
      name: string;
      identityNumber: string;
      role: 'director' | 'ubo' | 'director_and_ubo';
    }>;
  } | null;
  reviewNotes: {
    productInformation: string | null;
    identityVerification: string | null;
    businessVerification: string | null;
    bankVerification: string | null;
  };
};
