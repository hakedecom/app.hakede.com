import { auth } from '@clerk/nextjs/server';
import { eq } from 'drizzle-orm';
import PageContainer from '@/components/layout/page-container';
import { AccountVerificationFlow } from '@/features/overview/components/account-verification-flow';
import { type VerificationCaseStatus } from '@/features/verification/case-status';
import type { ProductInformationDraft } from '@/features/verification/product-information/schema';
import type { BankVerificationDraft } from '@/features/verification/bank/schema';
import { getServerI18n } from '@/i18n/server';
import { db } from '@/lib/db';
import { decryptBankAccountIdentifier } from '@/lib/verification/identity';
import {
  businesses,
  productInformationOptions,
  productInformationSubmissions,
  productInformationUrls,
  identityVerificationSubmissions,
  businessVerificationSubmissions,
  businessVerificationDirectors,
  bankVerificationSubmissions,
  verificationCases
} from '@/lib/db/schema';
import type { Metadata } from 'next';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getServerI18n();

  return {
    title: 'Hakede',
    description: t('pages.verification.description')
  };
}

export default async function VerificationPage() {
  const authObject = await auth();
  const { t } = await getServerI18n();

  if (!authObject.userId || !authObject.orgId) {
    return null;
  }

  const businessRecord = await db.query.businesses.findFirst({
    where: eq(businesses.clerkId, authObject.orgId)
  });

  if (!businessRecord) {
    return null;
  }

  const verificationCaseRecords = await db.query.verificationCases.findMany({
    where: eq(verificationCases.businessId, businessRecord.id)
  });
  const activeVerificationCaseRecords = verificationCaseRecords.filter(
    (verificationCase) => verificationCase.status !== 'disabled'
  );
  const productInformationCase = activeVerificationCaseRecords.find(
    (verificationCase) => verificationCase.type === 'product_information'
  );
  const bankVerificationCase = activeVerificationCaseRecords.find(
    (verificationCase) => verificationCase.type === 'bank'
  );

  const initialVerificationStatuses = {
    productInformation: getVerificationStatus(verificationCaseRecords, 'product_information'),
    identityVerification: getVerificationStatus(verificationCaseRecords, 'identity'),
    businessVerification: getVerificationStatus(verificationCaseRecords, 'business'),
    bankVerification: getVerificationStatus(verificationCaseRecords, 'bank')
  };

  let initialProductInformationDraft: ProductInformationDraft | null = null;
  let initialProductInformationDraftSavedAt: string | null = null;
  let initialProductInformationPolicyAccepted = false;
  let initialBankVerificationDraft: BankVerificationDraft | null = null;

  if (productInformationCase?.currentSubmissionId) {
    const [submission, urls, options] = await Promise.all([
      db.query.productInformationSubmissions.findFirst({
        where: eq(productInformationSubmissions.id, productInformationCase.currentSubmissionId)
      }),
      db.query.productInformationUrls.findMany({
        where: eq(productInformationUrls.submissionId, productInformationCase.currentSubmissionId)
      }),
      db.query.productInformationOptions.findMany({
        where: eq(
          productInformationOptions.submissionId,
          productInformationCase.currentSubmissionId
        )
      })
    ]);

    if (submission) {
      const selected = (group: 'fulfilment' | 'risk_flag' | 'integration' | 'acquisition') =>
        options.filter((option) => option.group === group).map((option) => option.code);
      const displayUrl = (url: string) => url.replace(/^https:\/\//, '');

      initialProductInformationDraft = {
        websiteUrls: urls.filter((url) => url.type === 'website').map((url) => displayUrl(url.url)),
        socialUrls: urls
          .filter((url) => url.type === 'social_profile')
          .map((url) => displayUrl(url.url)),
        productDescription: submission.productDescription ?? '',
        productCategory: submission.productCategory ?? '',
        fulfilmentMethods: selected('fulfilment') as ProductInformationDraft['fulfilmentMethods'],
        fulfilmentDetails: submission.fulfilmentDetails ?? '',
        deliveryModel: submission.deliveryModel ?? '',
        riskFlags: selected('risk_flag') as ProductInformationDraft['riskFlags'],
        integrationMethods: selected(
          'integration'
        ) as ProductInformationDraft['integrationMethods'],
        acquisitionChannels: selected(
          'acquisition'
        ) as ProductInformationDraft['acquisitionChannels'],
        acquisitionDetails: submission.acquisitionDetails ?? '',
        productStage: submission.productStage ?? '',
        currentPaymentProvider: submission.currentPaymentProvider ?? ''
      } as ProductInformationDraft;
      initialProductInformationDraftSavedAt = submission.updatedAt.toISOString();
      initialProductInformationPolicyAccepted = Boolean(submission.acceptanceConfirmedAt);
    }
  }

  if (bankVerificationCase?.currentSubmissionId) {
    const submission = await db.query.bankVerificationSubmissions.findFirst({
      where: eq(bankVerificationSubmissions.id, bankVerificationCase.currentSubmissionId)
    });

    if (submission) {
      initialBankVerificationDraft = {
        phoneCountryCode: submission.phoneCountryCode,
        phoneE164: submission.phoneE164,
        registeredAddressCountry: 'TR',
        registeredAddressLine1: submission.registeredAddressLine1,
        registeredAddressCity: submission.registeredAddressCity,
        registeredAddressState:
          submission.registeredAddressState as BankVerificationDraft['registeredAddressState'],
        registeredAddressPostalCode: submission.registeredAddressPostalCode,
        bankAccountCountry: 'TR',
        payoutCurrency: submission.payoutCurrency,
        transferMethod: 'local',
        accountHolderName: submission.accountHolderName,
        iban: decryptBankAccountIdentifier(submission.ibanCiphertext),
        swiftBic: submission.swiftBicCiphertext
          ? decryptBankAccountIdentifier(submission.swiftBicCiphertext)
          : '',
        bankAddressCountry: 'TR',
        bankAddressLine1: submission.bankAddressLine1,
        bankCity: submission.bankCity,
        bankState: submission.bankState as BankVerificationDraft['bankState'],
        bankPostalCode: submission.bankPostalCode
      };
    }
  }

  const caseFor = (type: 'product_information' | 'identity' | 'business' | 'bank') =>
    activeVerificationCaseRecords.find((verificationCase) => verificationCase.type === type);
  const [productSubmission, identitySubmission, businessSubmission, bankSubmission] =
    await Promise.all([
      productInformationCase?.currentSubmissionId
        ? db.query.productInformationSubmissions.findFirst({
            where: eq(productInformationSubmissions.id, productInformationCase.currentSubmissionId)
          })
        : null,
      caseFor('identity')?.currentSubmissionId
        ? db.query.identityVerificationSubmissions.findFirst({
            where: eq(identityVerificationSubmissions.id, caseFor('identity')!.currentSubmissionId!)
          })
        : null,
      caseFor('business')?.currentSubmissionId
        ? db.query.businessVerificationSubmissions.findFirst({
            where: eq(businessVerificationSubmissions.id, caseFor('business')!.currentSubmissionId!)
          })
        : null,
      bankVerificationCase?.currentSubmissionId
        ? db.query.bankVerificationSubmissions.findFirst({
            where: eq(bankVerificationSubmissions.id, bankVerificationCase.currentSubmissionId)
          })
        : null
    ]);
  const initialReviewNotes = {
    productInformation: productSubmission?.reviewNote ?? null,
    identityVerification: identitySubmission?.reviewNote ?? null,
    businessVerification: businessSubmission?.reviewNote ?? null,
    bankVerification: bankSubmission?.reviewNote ?? null
  };
  const businessDirectors = businessSubmission
    ? await db.query.businessVerificationDirectors.findMany({
        where: eq(businessVerificationDirectors.submissionId, businessSubmission.id)
      })
    : [];
  const initialBusinessVerification = businessSubmission
    ? {
        registeredName: businessSubmission.registeredName,
        registrationNumber: decryptBankAccountIdentifier(
          businessSubmission.registrationNumberCiphertext
        ),
        taxRegistrationNumber: decryptBankAccountIdentifier(
          businessSubmission.taxRegistrationNumberCiphertext
        ),
        directors: businessDirectors.map((director) => ({
          name: director.fullName,
          identityNumber: decryptBankAccountIdentifier(director.identityNumberCiphertext),
          role: director.role
        }))
      }
    : null;

  return (
    <PageContainer
      pageTitle={t('pages.verification.title')}
      pageDescription={t('pages.verification.description')}
    >
      <AccountVerificationFlow
        initialBusinessType={
          businessRecord.businessType === 'individual' ||
          businessRecord.businessType === 'registered-business'
            ? businessRecord.businessType
            : null
        }
        initialProductInformationDraft={initialProductInformationDraft}
        initialProductInformationDraftSavedAt={initialProductInformationDraftSavedAt}
        initialProductInformationPolicyAccepted={initialProductInformationPolicyAccepted}
        initialBankVerificationDraft={initialBankVerificationDraft}
        initialBusinessVerification={initialBusinessVerification}
        initialReviewNotes={initialReviewNotes}
        initialVerificationStatuses={initialVerificationStatuses}
      />
    </PageContainer>
  );
}

function getVerificationStatus(
  verificationCaseRecords: Array<{ type: string; status: string }>,
  type: string
): VerificationCaseStatus | null {
  const status = verificationCaseRecords.find(
    (verificationCase) => verificationCase.type === type
  )?.status;

  return status === 'draft' ||
    status === 'pending' ||
    status === 'changes_requested' ||
    status === 'approved' ||
    status === 'rejected' ||
    status === 'withdrawn' ||
    status === 'superseded' ||
    status === 'disabled'
    ? status
    : null;
}
