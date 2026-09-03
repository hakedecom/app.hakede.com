import { OnboardingGateContent } from '@/features/auth/components/onboarding-gate';

export default function SignUpChooseOrganizationPage() {
  if (process.env.NODE_ENV === 'development') {
    console.info('[AuthDebug] choose-organization task rendered');
  }
  return (
    <div className='bg-background min-h-screen'>
      <OnboardingGateContent completionRedirectUrl='/dashboard/verification' />
    </div>
  );
}
