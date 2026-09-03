import type { enUS } from '@clerk/localizations';
import type { Messages } from '@/i18n';
import type { Locale } from '@/i18n/config';

export function getClerkLocalization(
  clerkLocalization: typeof enUS,
  locale: Locale,
  messages: Messages
): typeof enUS {
  const continueWithProvider =
    locale === 'tr' ? '{{provider|titleize}} ile devam et' : 'Continue with {{provider|titleize}}';

  const accountCreationSubtitle =
    locale === 'tr' ? 'Devam etmek için hesabınızı oluşturun.' : 'Create your account to continue.';

  const signInSubtitle = locale === 'tr' ? 'Devam etmek için giriş yapın.' : 'Sign in to continue.';

  return {
    ...clerkLocalization,
    socialButtonsBlockButton: continueWithProvider,
    dividerText: locale === 'tr' ? 'veya' : 'or',
    formFieldLabel__emailAddress: locale === 'tr' ? 'E-posta adresi' : 'Email address',
    formFieldLabel__emailAddress_username:
      locale === 'tr' ? 'E-posta adresi veya kullanıcı adı' : 'Email address or username',
    formFieldInputPlaceholder__emailAddress: 'email@example.com',
    formFieldInputPlaceholder__emailAddress_username:
      locale === 'tr' ? 'email veya kullanıcı adı' : 'email or username',
    formButtonPrimary: messages.common.continue,
    lastAuthenticationStrategy: locale === 'tr' ? 'Son kullanılan' : 'Last used',
    signIn: {
      ...clerkLocalization.signIn,
      start: {
        ...clerkLocalization.signIn?.start,
        title: messages.auth.signInTitle,
        titleCombined: messages.auth.signInTitle,
        subtitle: signInSubtitle,
        subtitleCombined: signInSubtitle,
        actionText: messages.auth.noAccount,
        actionLink: messages.common.signUp
      },
      password: {
        ...clerkLocalization.signIn?.password,
        title: locale === 'tr' ? 'Şifrenizi girin' : 'Enter your password',
        subtitle:
          locale === 'tr'
            ? 'Hesabınızla ilişkili şifreyi girin.'
            : 'Enter the password associated with your account.'
      }
    },
    signUp: {
      ...clerkLocalization.signUp,
      start: {
        ...clerkLocalization.signUp?.start,
        title: messages.auth.signUpTitle,
        titleCombined: messages.auth.signUpTitle,
        subtitle: accountCreationSubtitle,
        subtitleCombined: accountCreationSubtitle,
        actionText: messages.auth.hasAccount,
        actionLink: messages.common.signIn
      },
      continue: {
        ...clerkLocalization.signUp?.continue,
        title: locale === 'tr' ? 'Eksik alanları tamamlayın' : 'Fill in missing fields',
        subtitle:
          locale === 'tr'
            ? 'Devam etmek için kalan bilgileri tamamlayın.'
            : 'Please fill in the remaining details to continue.',
        actionText: messages.auth.hasAccount,
        actionLink: messages.common.signIn
      }
    },
    billing: {
      ...clerkLocalization.billing,
      paymentMethod: {
        ...clerkLocalization.billing?.paymentMethod,
        dev: {
          ...clerkLocalization.billing?.paymentMethod?.dev,
          developmentMode: locale === 'tr' ? 'Geliştirme modu' : 'Development mode'
        }
      }
    }
  };
}
