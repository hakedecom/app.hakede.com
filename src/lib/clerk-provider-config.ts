import type { enUS } from '@clerk/localizations';
import type { Messages } from '@/i18n';

export function getClerkLocalization(
  clerkLocalization: typeof enUS,
  messages: Messages
): typeof enUS {
  return {
    ...clerkLocalization,
    socialButtonsBlockButton: messages.clerk.continueWithProvider,
    dividerText: messages.clerk.divider,
    formFieldLabel__emailAddress: messages.clerk.emailLabel,
    formFieldLabel__emailAddress_username: messages.clerk.emailOrUsernameLabel,
    formFieldInputPlaceholder__emailAddress: 'email@example.com',
    formFieldInputPlaceholder__emailAddress_username: messages.clerk.emailOrUsernamePlaceholder,
    formButtonPrimary: messages.common.continue,
    lastAuthenticationStrategy: messages.clerk.lastUsed,
    signIn: {
      ...clerkLocalization.signIn,
      start: {
        ...clerkLocalization.signIn?.start,
        title: messages.auth.signInTitle,
        titleCombined: messages.auth.signInTitle,
        subtitle: messages.clerk.signInSubtitle,
        subtitleCombined: messages.clerk.signInSubtitle,
        actionText: messages.auth.noAccount,
        actionLink: messages.common.signUp
      },
      password: {
        ...clerkLocalization.signIn?.password,
        title: messages.clerk.passwordTitle,
        subtitle: messages.clerk.passwordSubtitle
      }
    },
    signUp: {
      ...clerkLocalization.signUp,
      start: {
        ...clerkLocalization.signUp?.start,
        title: messages.auth.signUpTitle,
        titleCombined: messages.auth.signUpTitle,
        subtitle: messages.clerk.accountCreationSubtitle,
        subtitleCombined: messages.clerk.accountCreationSubtitle,
        actionText: messages.auth.hasAccount,
        actionLink: messages.common.signIn
      },
      continue: {
        ...clerkLocalization.signUp?.continue,
        title: messages.clerk.missingFieldsTitle,
        subtitle: messages.clerk.missingFieldsSubtitle,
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
          developmentMode: messages.clerk.developmentMode
        }
      }
    }
  };
}
