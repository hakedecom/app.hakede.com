export const en = {
  fileUploader: {
    loadFailed: 'Could not load files.',
    entitlementCreateFailed: 'Could not create the entitlement.',
    singleLimit: 'You can upload only one file at a time.',
    limit: 'You can upload up to {{count}} files.',
    rejected: 'The file {{name}} was rejected.',
    uploading: 'Uploading {{count}} file(s)...',
    uploaded: '{{count}} file(s) uploaded.',
    uploadFailed: 'Could not upload {{count}} file(s).',
    uploadLabel: 'Upload files',
    dropHere: 'Drop the files here',
    selectFiles: 'Drag and drop files here, or click to select files',
    singleSize: 'You can upload one file up to {{size}}.',
    multipleSize: 'You can upload up to {{count}} files, {{size}} each.',
    unlimitedSize: 'You can upload multiple files, up to {{size}} each.',
    remove: 'Remove file'
  },
  clerk: {
    continueWithProvider: 'Continue with {{provider|titleize}}',
    accountCreationSubtitle: 'Create your account to continue.',
    signInSubtitle: 'Sign in to continue.',
    divider: 'or',
    emailLabel: 'Email address',
    emailOrUsernameLabel: 'Email address or username',
    emailOrUsernamePlaceholder: 'email or username',
    lastUsed: 'Last used',
    passwordTitle: 'Enter your password',
    passwordSubtitle: 'Enter the password associated with your account.',
    missingFieldsTitle: 'Fill in missing fields',
    missingFieldsSubtitle: 'Please fill in the remaining details to continue.',
    developmentMode: 'Development mode'
  },
  localizedMisc: {
    notFoundTitle: 'Something is missing',
    notFoundDescription: 'The page you are looking for does not exist or has been moved.',
    backToHome: 'Back to home',
    noSearchResults: 'No results found.',
    webhooksDescription: 'Manage webhook endpoints and delivery events.',
    webhooksComingSoon: 'Webhooks coming soon.',
    statisticsError: 'Statistics could not be loaded. Please try again.',
    retrying: 'Retrying...',
    optional: 'optional',
    tagPlaceholder: 'Type and press Enter...',
    addTag: 'Add {{label}}',
    removeTag: 'Remove {{tag}}',
    confirmTitle: 'Are you sure?',
    confirmDescription: 'This action cannot be undone.',
    untitledGroup: 'Untitled group',
    payInUsd: 'Pay in USD',
    subtotal: 'Subtotal',
    tax: 'Tax',
    total: 'Total',
    timezoneSearch: 'Search timezone...',
    timezoneEmpty: 'No timezone found.',
    downloadExample: 'e.g. Download the zip file and run the installer.',
    licenseExample: 'e.g. Pro License Key',
    accessExample: 'e.g. API access',
    accessKeyExample: 'e.g. api_access',
    accessDescriptionExample: 'e.g. Grants REST API access with configurable rate limits',
    limitExample: 'e.g. rate_limit',
    units: 'units'
  },
  apiPermissions: {
    createTitle: 'Create API Key',
    editTitle: 'Edit Key Permissions',
    previewTitle: 'Key Permissions',
    createDescription: 'Give the key a name, then grant access per resource. Write includes Read.',
    keyName: 'Key Name',
    keyPlaceholder: 'Eg. Refunds Bot',
    selectAll: 'Select all',
    setAll: 'Set all',
    accessGiven: '{{count}}/{{total}} access given',
    createKey: 'Create Key',
    savePermissions: 'Save permissions',
    permissionsUpdated: 'API key permissions updated.',
    permissionsUpdateError: 'Could not update API key permissions.',
    fullAccess: 'Full access',
    restrictedAccess: 'Access to {{count}} of {{total}} resources',
    noAccess: 'No resources have access.',
    resourceOne: '{{count}} resource',
    resourceCount: '{{count}} resources',
    levels: {
      none: 'None',
      read: 'Read',
      write: 'Write'
    },
    groups: {
      '0': 'Transactions & Payouts',
      '1': 'Catalog & Billing',
      '2': 'Customers & Checkout',
      '3': 'Developer',
      '4': 'Brands'
    },
    resources: {
      payments: {
        name: 'Payments',
        description: 'Create, list, get payments'
      },
      refunds: {
        name: 'Refunds',
        description: 'Create refunds, list, get'
      },
      disputes: {
        name: 'Disputes',
        description: 'List, get, accept, challenge disputes'
      },
      payouts: {
        name: 'Payouts',
        description: 'Read-only ledger access'
      },
      balances: {
        name: 'Balances',
        description: 'Read-only ledger access'
      },
      subscriptions: {
        name: 'Subscriptions',
        description: 'Create, update, list subscriptions'
      },
      products: {
        name: 'Products',
        description: 'Create, update, list products & collections'
      },
      discounts: {
        name: 'Discounts',
        description: 'Create, update, list discounts'
      },
      license_keys: {
        name: 'License Keys',
        description: 'Create, update, list license keys'
      },
      customers: {
        name: 'Customers',
        description: 'Create, update, list customers'
      },
      checkout_sessions: {
        name: 'Checkout Sessions',
        description: 'Create, list, get checkout sessions'
      },
      webhooks: {
        name: 'Webhooks',
        description: 'Create, update, list webhooks'
      },
      events: {
        name: 'Events',
        description: 'List, get, ingest events'
      },
      meters: {
        name: 'Meters',
        description: 'Create, list, delete meters'
      },
      entitlements: {
        name: 'Entitlements',
        description: 'Create, list, manage entitlements'
      },
      credits: {
        name: 'Credits',
        description: 'Create, list, manage credit entitlements'
      },
      moderation: {
        name: 'Moderation',
        description: 'Screen text and images for policy violations'
      },
      brands: {
        name: 'Brands',
        description: 'Create, update, list brands'
      }
    }
  },
  meta: {
    appName: 'Hakede',
    appDescription:
      'Hakede admin panel. Built with Next.js 16, shadcn/ui, Tailwind CSS, and TypeScript.',
    overviewImageAlt: 'Hakede overview page',
    authSignInTitle: 'Authentication | Sign In',
    authSignInDescription: 'Sign in page for authentication.',
    authSignUpTitle: 'Authentication | Sign Up',
    authSignUpDescription: 'Sign up page for authentication.',
    authForgotPasswordTitle: 'Authentication | Reset Password',
    authForgotPasswordDescription: 'Password reset page for authentication.',
    dashboardTitle: 'Hakede',
    dashboardDescription: 'Hakede dashboard',
    profileTitle: 'Dashboard: Profile',
    skipToContent: 'Skip to content'
  },
  common: {
    search: 'Search...',
    browse: 'Browse',
    save: 'Save',
    cancel: 'Cancel',
    close: 'Close',
    back: 'Back',
    create: 'Create',
    update: 'Update',
    delete: 'Delete',
    actions: 'Actions',
    profile: 'Profile',
    billing: 'Billing',
    notifications: 'Notifications',
    settings: 'Settings',
    signOut: 'Sign out',
    signIn: 'Sign in',
    signUp: 'Sign up',
    all: 'All',
    unread: 'Unread',
    read: 'Read',
    noContent: 'No content available',
    learnMore: 'Learn more',
    loadMore: 'Load more',
    language: 'Language',
    contactSupport: 'Contact support',
    needHelp: 'Need help?',
    openMenu: 'Open menu',
    markAsRead: 'Mark as read',
    continue: 'Continue',
    loading: 'Loading...',
    done: 'Done',
    copied: 'Copied to clipboard.',
    copyFailed: 'Unable to copy this value.',
    copyValue: 'Copy {{label}}',
    sortAscending: 'Ascending',
    sortDescending: 'Descending',
    resetSort: 'Reset',
    hide: 'Hide'
  },
  errors: {
    offline: {
      title: 'We are temporarily offline',
      description: 'We will be back shortly. Please try again in a moment.',
      retry: 'Try again'
    },
    dashboard: {
      title: 'We could not load this page',
      description: 'Your data is safe. Please try again in a moment.',
      reference: 'Support reference',
      retry: 'Try again'
    }
  },
  auth: {
    signInTitle: 'Sign in to Hakede',
    signInDescription: 'Sign in to Hakede.',
    customSignIn: {
      signUp: 'Sign up',
      google: 'Continue with Google',
      or: 'or',
      emailLabel: 'Enter your email',
      emailPlaceholder: 'name@email.com',
      continueWithPassword: 'Continue with password',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter your password',
      forgotPassword: 'Forgot password?',
      continue: 'Continue',
      signInWithOtp: 'Sign in with OTP',
      codeTitle: 'Enter your verification code',
      codeDescription: 'Enter the 6-digit code sent to {{email}}.',
      codeLabel: 'Email verification code',
      clientTrustTitle: 'Verify this device',
      clientTrustDescription: 'Enter the 6-digit code sent to {{email}} to trust this device.',
      clientTrustCodeLabel: 'Device trust verification code',
      verifyAndSignIn: 'Verify and sign in',
      tryAnotherMethod: 'Try another method',
      errors: {
        invalidEmail: 'Enter a valid email address.',
        invalidCredentials: 'Your email or password is incorrect.',
        invalidCode: 'The verification code is invalid or has expired.',
        additionalVerification:
          'Additional verification is required to finish signing in (Clerk: {{status}}).',
        noClientTrustMethod: 'No supported device verification method was found',
        googleAccountNotFound: 'We could not continue your sign-in. Please try again.',
        generic: 'We could not continue your sign-in. Please try again.'
      }
    },
    customSignUp: {
      google: 'Continue with Google',
      or: 'or',
      emailLabel: 'Enter your email',
      emailPlaceholder: 'name@email.com',
      signUp: 'Sign up',
      codeTitle: 'Enter your verification code',
      codeDescription: 'Enter the 6-digit code sent to {{email}}.',
      codeLabel: 'Email verification code',
      verifyAndSignUp: 'Verify and sign up',
      tryAnotherMethod: 'Try another method',
      errors: {
        invalidEmail: 'Enter a valid email address.',
        accountExists: 'We could not continue your registration. Please try again.',
        invalidCode: 'The verification code is invalid or has expired.',
        googleAccountExists: 'We could not continue your registration. Please try again.',
        additionalRequirements: 'We need additional information to finish your registration.',
        generic: 'We could not continue your registration. Please try again.'
      }
    },
    totp: {
      title: 'Verify your sign-in',
      description: 'Enter a code from your authenticator app or use one of your recovery codes.',
      tabs: {
        authenticator: 'Authenticator code',
        recovery: 'Recovery code'
      },
      authenticatorTitle: 'Use your authenticator app',
      authenticatorDescription: 'Enter the 6-digit code generated for your Hakede account.',
      codeLabel: 'Authenticator code',
      verify: 'Verify code',
      useRecovery: 'Use a backup code instead',
      useAuthenticator: 'Use an authenticator code instead',
      recoveryTitle: 'Use a recovery code',
      recoveryDescription: 'Recovery codes are single-use. Enter one exactly as saved.',
      recoveryPlaceholder: 'example-word-word-word-word-word',
      verifyRecovery: 'Use recovery code',
      success: {
        verified: 'Code verified. Redirecting...'
      },
      errors: {
        rateLimited: 'Too many attempts. Please wait and try again.',
        generic: 'We could not verify your code. Try again.'
      }
    },
    sessionRevoked: {
      title: 'Your session has ended',
      description: 'We could not verify this session. You are being signed out securely.',
      redirecting: 'Redirecting you to sign in...',
      signIn: 'Go to sign in'
    },
    deviceCheck: {
      failedTitle: 'Device verification could not finish',
      failedDescription: 'Please try again to continue to your dashboard.',
      retry: 'Try again'
    },
    noAccount: "Don't have an account?",
    signUpTitle: 'Create your Hakede account',
    signUpDescription: 'Create your Hakede account.',
    hasAccount: 'Already have an account?',
    forgotPassword: {
      title: 'Reset your password',
      description: 'Enter the email address associated with your account.',
      emailLabel: 'Email address',
      emailPlaceholder: 'you@example.com',
      continue: 'Continue',
      codeTitle: 'Check your email',
      codeDescription: 'If an account exists for {{email}}, a verification code has been sent.',
      codeLabel: 'Verification code',
      codePlaceholder: 'Enter code',
      verify: 'Verify code',
      resend: 'Resend code',
      resendIn: 'Resend code in {{seconds}}s',
      passwordTitle: 'Choose a new password',
      passwordDescription: 'Use a strong, unique password that you do not use elsewhere.',
      completeTitle: 'Password updated',
      completeDescription:
        'For your security, all active sessions have been signed out. Sign in with your new password.',
      newPasswordLabel: 'New password',
      confirmPasswordLabel: 'Confirm new password',
      setPassword: 'Set new password',
      passwordMismatch: 'The passwords do not match.',
      invalidEmail: 'Enter a valid email address.',
      genericError: 'We could not continue the password reset. Try again later.',
      rateLimited: 'Too many requests. Please wait before requesting another code.',
      signIn: 'Return to sign in',
      securityNote:
        'For your security, this signs you out of your other sessions after the password is changed.',
      additionalVerification: 'Additional verification is required. Sign in to continue.'
    },
    termsPrefix: 'By signing in, you agree to our',
    termsPrefixContinue: 'By continuing, you agree to our',
    terms: 'Terms & Conditions',
    and: 'and',
    privacy: 'Privacy Policy'
  },
  locales: {
    en: 'English',
    tr: 'Turkish'
  },
  help: {
    payouts: {
      balance: {
        title: 'Payout Balance',
        description:
          'The amount that will be sent in your next scheduled payout, covering your current payout cycle.'
      },
      available: {
        title: 'Available',
        description: 'Cleared funds eligible for your next payout.'
      },
      incoming: {
        title: 'Incoming',
        description: 'Funds that are expected but have not settled yet.'
      },
      banks: {
        title: 'Linked Bank Accounts',
        description: 'Bank accounts connected as destinations for your payouts.'
      }
    }
  },
  nav: {
    groups: {
      overview: 'Overview',
      elements: 'Elements',
      pro: 'Pro',
      account: 'Account'
    },
    items: {
      sales: 'Sales',
      transactions: 'Transactions',
      payments: 'Payments',
      subscriptions: 'Subscriptions',
      licenseKeys: 'License Keys',
      discounts: 'Discounts',
      salesCustomers: 'Customers',
      milestones: 'Milestones',
      dashboard: 'Dashboard',
      payouts: 'Payouts',
      balances: 'Balances',
      workspaces: 'Workspaces',
      verification: 'Verification',
      teams: 'Teams',
      product: 'Product',
      products: 'Products',
      addOns: 'Add-ons',
      collections: 'Collections',
      meters: 'Meters',
      credits: 'Credits',
      entitlements: 'Entitlements',
      users: 'Users',
      customers: 'Customers',
      developer: 'Developer',
      apiKeys: 'API Keys',
      webhooks: 'Webhooks',
      forms: 'Forms',
      basicForm: 'Basic Form',
      multiStepForm: 'Multi-Step Form',
      sheetDialog: 'Sheet & Dialog',
      advancedPatterns: 'Advanced Patterns',
      icons: 'Icons',
      exclusive: 'Exclusive',
      profile: 'Profile',
      notifications: 'Notifications',
      billing: 'Billing',
      login: 'Login'
    }
  },
  breadcrumbs: {
    dashboard: 'Dashboard',
    sales: 'Sales',
    transactions: 'Transactions',
    payments: 'Payments',
    subscriptions: 'Subscriptions',
    licenseKeys: 'License Keys',
    discounts: 'Discounts',
    milestones: 'Milestones',
    employee: 'Employee',
    product: 'Products',
    addOns: 'Add-ons',
    collections: 'Collections',
    meters: 'Meters',
    credits: 'Credits',
    entitlements: 'Entitlements',
    developer: 'Developer',
    apiKeys: 'API Keys',
    webhooks: 'Webhooks',
    overview: 'Overview',
    verification: 'Verification',
    workspaces: 'Workspaces',
    team: 'Team',
    users: 'Users',
    customers: 'Customers',
    profile: 'Profile',
    notifications: 'Notifications',
    billing: 'Billing',
    forms: 'Forms',
    basic: 'Basic Form',
    multiStep: 'Multi-Step Form',
    advanced: 'Advanced Form Patterns',
    sheetForm: 'Sheet & Dialog',
    icons: 'Icons',
    exclusive: 'Exclusive',
    elements: 'Elements'
  },
  userMenu: {
    profile: 'Profile',
    billing: 'Billing',
    notifications: 'Notifications',
    signOut: 'Sign out'
  },
  verificationBanner: {
    title: 'Action needed:',
    description: 'You must complete the business verification steps.',
    action: 'Complete verification'
  },
  settings: {
    title: 'Settings',
    description: 'Manage your account, security, and workspace preferences.',
    tabs: {
      business: 'Business',
      account: 'Account',
      subscriptions: 'Subscriptions',
      paymentMethods: 'Payment Methods',
      team: 'Team',
      communication: 'Communication',
      recovery: 'Recovery',
      design: 'Design',
      promotions: 'Promotions',
      byop: 'BYOP'
    },
    directory: {
      groups: {
        profile: 'Your Profile',
        business: 'Business Settings',
        payments: 'Payments & Commerce'
      },
      items: {
        account: {
          title: 'Account',
          description: 'Personal details, password, 2FA authentication and email'
        },
        'admin-menu': {
          title: 'Admin',
          description: 'Manage internal navigation settings'
        },
        business: {
          title: 'Business',
          description: 'Business info, brands, timezone and account archival'
        },
        verification: {
          title: 'Verification',
          description: 'Identity, bank details and verification status'
        },
        storefront: {
          title: 'Storefront',
          description: 'Storefront preferences and configuration'
        },
        'team-access': {
          title: 'Team & Access',
          description: 'Manage team members, their roles and invites'
        },
        communication: {
          title: 'Communication',
          description: 'Customer emails, internal emails and notifications'
        },
        'tracking-integrations': {
          title: 'Tracking Integrations',
          description: 'Google Analytics, Tag Manager and Meta Pixel'
        },
        reports: {
          title: 'Reports',
          description: 'Payout summaries, fees and transaction reports'
        },
        'payment-methods': {
          title: 'Payment Methods',
          description: 'Enable and manage accepted payment methods'
        },
        pricing: {
          title: 'Pricing',
          description: 'Adaptive currency, fees, Charm Pricing and 3D Secure'
        },
        promotions: {
          title: 'Promotions',
          description: 'Discount codes, fee waivers and custom pricing'
        },
        byop: {
          title: 'BYOP',
          description: 'Merchant of record vs. bring your own processor'
        },
        subscriptions: {
          title: 'Subscriptions',
          description: 'Subscription rules, trials and cancellations'
        },
        'revenue-recovery': {
          title: 'Revenue Recovery',
          description: 'Cart recovery, dunning and payment retries'
        },
        payouts: {
          title: 'Payouts',
          description: 'Payout amount, frequency and settlement currency'
        },
        blocklist: {
          title: 'Blocklist',
          description: 'Blocked customers and payment methods'
        },
        'dispute-resolution': {
          title: 'Dispute Resolution',
          description: 'Visa RDR and chargebacks'
        },
        'branding-appearance': {
          title: 'Branding & Appearance',
          description: 'Checkout, storefront and customer portal themes'
        }
      }
    },
    subscriptions: {
      title: 'Subscription settings',
      description:
        'Control subscription behavior, including customer plan changes and cancellations.',
      items: {
        allowMultipleSubscriptions: {
          title: 'Allow multiple subscriptions',
          description: 'Let a customer hold more than one active subscription at a time.'
        },
        preventTrialMisuse: {
          title: 'Prevent trial misuse',
          description: 'Block customers from claiming a free trial more than once.'
        },
        allowSubscriptionUpdates: {
          title: 'Allow subscription updates',
          description:
            'Let customers upgrade or downgrade their subscription from the customer portal.'
        },
        collectPlanChangeByPaymentLink: {
          title: 'Collect plan change payments by payment link',
          description:
            'Send customers to checkout for an upgrade instead of charging their saved payment method.'
        },
        allowImmediateCancellation: {
          title: 'Allow immediate cancellation',
          description: 'Let customers end their subscription and lose access straight away.'
        },
        allowCancellationAtNextBillingDate: {
          title: 'Allow cancellation at next billing date',
          description: 'Let customers cancel at the end of the period they have already paid for.'
        },
        allowSubscriptionPause: {
          title: 'Allow subscription pause',
          description: 'Let customers pause and resume their subscription from the customer portal.'
        },
        billUsageAtPause: {
          title: 'Bill usage at pause',
          description: 'Bill a usage-based subscription for its owed usage when it is paused.'
        },
        subscriptionGracePeriod: {
          title: 'Subscription grace period',
          description:
            'Keep subscription benefits active for a short time after a payment is missed.'
        }
      }
    },
    communication: {
      title: 'Communication settings',
      description: 'Manage customer emails and recipient notification preferences.',
      saved: 'Notification preferences saved.',
      saveFailed: 'Notification preferences could not be saved.',
      invalidEmail: 'Enter a valid email address.',
      duplicateEmail: 'This email address has already been added.',
      emailPlaceholder: 'name@example.com',
      addEmail: 'Add email',
      removeEmail: 'Remove email',
      enableAll: 'Enable all',
      disableAll: 'Disable all',
      customerEmails: {
        title: 'Customer emails',
        description: 'Configure which emails are sent to your customers.'
      },
      yourEmails: {
        title: 'Your emails',
        description: 'Configure notifications separately for each recipient email.'
      },
      customerEvents: {
        paymentSucceeded: {
          title: 'Payment Succeeded',
          description: 'Send email to customers when their payment succeeds.'
        },
        subscriptionPlanChanged: {
          title: 'Subscription Plan Changed',
          description: 'Send email to customers when their subscription plan changes.'
        },
        licenseKeyCreated: {
          title: 'License Key Created',
          description: 'Send email to customers when a license key is created for them.'
        },
        refundSuccessful: {
          title: 'Refund Successful',
          description: 'Send email to customers when their refund is successfully processed.'
        },
        subscriptionTrialEnding: {
          title: 'Subscription Trial Ending',
          description: 'Send email to customers when their subscription trial is about to end.'
        },
        subscriptionCancelled: {
          title: 'Subscription Cancelled',
          description: 'Send email to customers when their subscription is cancelled immediately.'
        },
        subscriptionSetToCancel: {
          title: 'Subscription Set to Cancel',
          description:
            'Send email to customers when their subscription is scheduled to cancel at the next billing date.'
        },
        upcomingRenewalReminder: {
          title: 'Upcoming Renewal Reminder',
          description: 'Send a reminder email to customers before their subscription renews.'
        },
        paymentFailed: {
          title: 'Payment Failed',
          description: 'Send email to customers when their payment fails.'
        },
        subscriptionRenewalFailed: {
          title: 'Subscription Renewal Failed',
          description: 'Send email to customers when their subscription renewal payment fails.'
        }
      },
      recipientGroups: {
        payments: { title: 'Payments' },
        payouts: { title: 'Payouts' },
        refunds: { title: 'Refunds' },
        subscriptions: { title: 'Subscriptions' },
        disputes: { title: 'Disputes' }
      },
      recipientEvents: {
        paymentFailed: {
          title: 'Payment Failed',
          description: 'Notifies when a payment attempt fails.'
        },
        paymentReceived: {
          title: 'Payment Received',
          description: 'Notifies when a payment is successfully processed.'
        },
        payoutFailed: {
          title: 'Payout Failed',
          description: 'Notifies when a payout attempt fails.'
        },
        payoutInProgress: {
          title: 'Payout In Progress',
          description: 'Notifies when a payout is being processed.'
        },
        payoutInitiated: {
          title: 'Payout Initiated',
          description: 'Notifies when a payout is initiated to your bank account.'
        },
        payoutOnHold: {
          title: 'Payout On Hold',
          description: 'Notifies if a payout is paused or under review.'
        },
        payoutProcessed: {
          title: 'Payout Processed',
          description: 'Notifies when a payout completes successfully.'
        },
        refundCompleted: {
          title: 'Refund Completed',
          description: 'Notifies when a refund is completed.'
        },
        refundFailed: {
          title: 'Refund Failed',
          description: 'Notifies when a refund fails.'
        },
        subscriptionStarted: {
          title: 'Subscription Started',
          description: 'Notifies when a subscription is started.'
        },
        disputeCreated: {
          title: 'Dispute Created',
          description: 'Notifies when a dispute is opened.'
        },
        disputeChallenged: {
          title: 'Dispute Challenged',
          description: 'Notifies when a dispute is challenged.'
        },
        disputeWon: {
          title: 'Dispute Won',
          description: 'Notifies when a dispute is won.'
        },
        disputeLost: {
          title: 'Dispute Lost',
          description: 'Notifies when a dispute is lost.'
        }
      }
    },
    recovery: {
      title: 'Recovery settings',
      description: 'Recover revenue with abandoned purchase and failed payment flows.',
      draft: 'Draft',
      savedState: 'Saved per business',
      saved: 'Recovery settings saved.',
      saveFailed: 'Recovery settings could not be saved.',
      abandonedCart: {
        title: 'Enable abandoned cart recovery',
        description:
          'Send reminder emails to customers who leave checkout before completing a purchase.'
      },
      dunning: {
        title: 'Enable dunning',
        description: 'Send email sequences to recover subscriptions after a failed renewal payment.'
      },
      paymentRetries: {
        title: 'Enable payment retries',
        description: 'Automatically retry failed subscription renewal payments.',
        windowDays: 'Recovery window (days)'
      },
      discount: {
        title: 'Give customers a discount code',
        description: 'Draft configuration for when coupon generation is connected.',
        percentage: 'Discount percentage (%)',
        validDays: 'Valid for (days)'
      },
      save: 'Save',
      groups: {
        paymentFailed: 'Emails sent when payment fails',
        checkoutIncomplete: 'Emails sent when checkout is incomplete',
        subscriptionOnHold: 'Emails sent when subscription is on hold',
        subscriptionCancelled: 'Emails sent when subscription is cancelled'
      },
      sentAfterHours: 'Sent after {{count}} hour(s)',
      sentAfterDays: 'Sent after {{count}} day(s)',
      editEmail: 'Edit email',
      editEmailDescription: 'Configure when this recovery email is sent and edit its content.',
      enableEmail: 'Enable this email',
      sendAfterDays: 'Send after (days)',
      sendAfterHours: 'Send after (hours)',
      replyTo: 'Reply-to email',
      replyToPlaceholder: 'support@example.com',
      subject: 'Subject line',
      body: 'Email body text',
      saveEmail: 'Save email'
    },
    paymentMethods: {
      title: 'Payment methods settings',
      description:
        'Enable or disable payment methods and filter the options supported at checkout.',
      search: 'Search payment methods...',
      filters: 'Filters',
      method: 'Payment method',
      status: 'Status',
      type: 'Type',
      popularIn: 'Popular in',
      enabled: 'Enabled',
      disabled: 'Disabled',
      unavailable: 'Unavailable',
      enabledOnly: 'Enabled only',
      empty: 'No payment methods match these filters.',
      toggle: 'Toggle {method}',
      types: {
        card: 'Card',
        wallet: 'Wallet',
        bankTransfer: 'Bank transfer',
        bankDebit: 'Bank debit',
        bnpl: 'Buy now, pay later',
        crypto: 'Crypto'
      },
      regions: {
        global: 'Global',
        us: 'US',
        uk: 'UK',
        eu: 'EU',
        au: 'Australia',
        nz: 'New Zealand',
        ca: 'Canada',
        jp: 'Japan',
        belgium: 'Belgium',
        germany: 'Germany',
        austria: 'Austria',
        sweden: 'Sweden',
        poland: 'Poland',
        netherlands: 'Netherlands',
        southKorea: 'South Korea',
        portugal: 'Portugal',
        brazil: 'Brazil',
        italy: 'Italy',
        india: 'India',
        china: 'China'
      }
    },
    account: {
      title: 'Account settings',
      description: 'Update your profile details and strengthen account security.'
    },
    business: {
      title: 'Business settings',
      description:
        'Manage checkout behavior, pricing, tracking IDs, and customer portal preferences.',
      payment: 'Checkout and pricing',
      tracking: 'Analytics and tracking',
      localization: 'Time localization',
      adaptiveCurrency: 'Adaptive Currency',
      adaptiveCurrencyDescription: "Show local checkout prices based on each customer's region.",
      adaptiveCurrencyFeesInclusive: 'Adaptive Currency Fees Inclusive',
      adaptiveCurrencyFeesInclusiveDescription:
        'Absorb FX conversion fees instead of adding them to the customer total.',
      pppCountries: 'Countries: {{count}}',
      pppEdit: 'Edit',
      pppDescription:
        'These percentages apply across the business. They are used for every product with Purchasing Power Parity enabled.',
      purchasingPowerParity: 'Purchasing Power Parity',
      purchasingPowerParityDescription: 'Adjust prices by country based on local affordability.',
      charmPricing: 'Charm Pricing',
      charmPricingDescription: 'Round prices to cleaner, more appealing numbers.',
      threeDSecure: '3D Secure',
      threeDSecureDescription: 'Require issuer verification for every card transaction.',
      visaRapidDispute: 'Visa Rapid Dispute Resolution',
      visaRapidDisputeDescription:
        'Automatically refund qualifying Visa disputes before they become chargebacks.',
      visaThreshold: 'Dispute threshold (USD)',
      googleAnalytics: 'Google Analytics',
      googleAnalyticsDescription:
        'Track sessions, conversions, and funnel performance on checkout.',
      googleTagManager: 'Google Tag Manager',
      googleTagManagerDescription: 'Manage analytics and marketing tags without redeploying.',
      metaPixel: 'Meta Pixel',
      metaPixelDescription: 'Send checkout events to Meta for attribution and audiences.',
      customerPortalReturnUrl: 'Customer Portal Return URL',
      customerPortalReturnUrlDescription:
        'Where customers go after leaving the hosted customer portal.',
      timezone: 'Timezone',
      timezoneDescription: 'Used for dates and times throughout your business dashboard.',
      save: 'Save',
      edit: 'Edit',
      saved: 'Business setting saved.',
      saveFailed: 'This business setting could not be saved.',
      noPermission: 'Only business administrators can change these settings.',
      info: 'Business info',
      infoDescription: 'Your business identity and checkout settings are managed here.',
      businessId: 'Business ID',
      brands: 'Brands',
      brandsDescription: "Brands share this business's approved compliance and payout profile.",
      primaryBrand: 'Primary brand',
      secondaryBrands: 'Secondary brands',
      noSecondaryBrands: 'No secondary brands yet.',
      addBusinessOrBrand: 'Add business or brand',
      addBrand: 'Add new brand',
      addBrandDescription:
        'Create a separate customer-facing identity under this approved business.',
      addBusiness: 'Add new business',
      addBusinessDescription: 'Create an independent business with its own compliance and payouts.',
      brandDetails: 'Enter details for new brand',
      businessDetails: 'Enter details for new business',
      brandName: 'Brand name',
      businessName: 'Business name',
      supportEmail: 'Support email',
      brandDescription: 'Brand description',
      brandLogo: 'Brand logo',
      selectLogo: 'Select a logo',
      logoHint: 'PNG, JPEG, or WebP. Maximum 5 MB.',
      brandRequiresApproval: 'Brands can only be added to an approved business.',
      created: 'Created successfully.',
      updated: 'Brand updated successfully.',
      editPrimaryBrand: 'Edit primary brand',
      editBrand: 'Edit brand details',
      primaryBrandNote: 'This brand is automatically created from your business details.',
      brandId: 'Brand ID',
      archiveBrand: 'Archive brand',
      archiveBrandTitle: 'Want to archive {{name}}?',
      archiveBrandDescription:
        "Before archiving, choose where to move this brand's products, live subscriptions, and collections.",
      moveProductsTo: 'Move products to',
      selectBrand: 'Select a brand',
      moveAndArchive: 'Move & archive',
      brandArchived: 'Brand archived successfully.',
      archive: {
        title: 'Danger zone',
        description: 'Actions here are irreversible. Proceed with caution.',
        archiveBusiness: 'Archive business',
        archiveDescription:
          'Hide this business from your dashboard and stop it from processing payments. You will no longer be able to access its data.',
        conditionsNote:
          'All conditions are met. Live database checks will be connected before production.',
        conditionsMet: 'All conditions met',
        conditionsNotMet: 'Some conditions are not met',
        seeDetails: 'See details',
        hideDetails: 'Hide details',
        confirmTitle: 'Want to archive {{name}}?',
        confirmDescription:
          'Archiving stops this business from accepting new payments, removes it from your active dashboard, and cuts off access to its transaction history and records.',
        irreversible: 'The business cannot be restored once archived.',
        continue: 'Continue',
        otpTitle: 'Confirm by email',
        otpDescription:
          'Enter the six-digit code sent to {{email}}. The code expires in 10 minutes.',
        otpInputLabel: 'Business archive verification code',
        otpSent: 'Verification code sent.',
        confirmArchive: 'Archive business',
        otpInvalid: 'The verification code is invalid.',
        otpExpired: 'The verification code has expired. Request a new one.',
        otpTooManyAttempts: 'Too many invalid attempts. Request a new code.',
        otpRateLimited: 'Please wait one minute before requesting another code.',
        otpMailNotConfigured: 'Email delivery is not configured yet.',
        otpMailFailed: 'The verification email could not be sent. Try again.',
        otpEmailUnavailable: 'Your account does not have a primary email address.',
        archived: 'Business archived successfully.',
        lastBusiness: 'Your last remaining business cannot be archived.',
        activeBrands: 'Archive or move all secondary brands before archiving this business.',
        conditions: {
          noRecentPayments: 'No payments in the last 180 days',
          zeroWalletBalances: 'All wallet balances are zero',
          noPayoutsInProgress: 'No payouts in progress',
          noOpenDisputes: 'No open disputes',
          noPendingRefunds: 'No pending refunds',
          noLiveSubscriptions: 'No live subscriptions',
          zeroCustomerBalances: 'All customer balances are zero',
          noSecondaryBrands: 'No active secondary brands'
        }
      },
      ppp: {
        title: 'Country prices',
        description:
          'Set the percentage charged in each country. These prices apply to products with Purchasing Power Parity enabled.',
        search: 'Search countries or codes',
        country: 'Country',
        percentage: 'Your %',
        price: 'Your price',
        examplePrice: 'Example product price',
        save: 'Save changes',
        reset: 'Reset all',
        empty: 'No countries found.',
        configured: '{{count}} country overrides'
      },
      charm: {
        title: 'Set up Charm Pricing',
        description: 'Choose how each price range rounds at checkout.',
        roundingType: 'Rounding type',
        nearest: 'Nearest',
        floor: 'Floor',
        ceiling: 'Ceiling',
        whole: 'Whole',
        range: 'Range',
        roundingStep: 'Rounding step',
        roundingStepLimit: 'Use a rounding step of {{max}} or less for this range.',
        roundingStepMinimum: 'Use a rounding step of at least 1.',
        preview: 'Try it',
        previewAmount: 'Example amount',
        save: 'Save changes'
      }
    },
    personal: {
      title: 'Personal details',
      description: 'Manage your profile information and contact details.',
      edit: 'Edit personal details',
      unnamed: 'Unnamed account',
      accountHolder: 'Account holder',
      email: 'Email',
      phone: 'Phone',
      firstName: 'First name',
      lastName: 'Last name',
      editTitle: 'Edit personal details',
      profileImage: 'Profile image',
      currentImage: 'Current image',
      save: 'Save changes',
      saving: 'Saving changes...',
      updated: 'Personal details updated.',
      invalidPhone: 'Enter a valid international phone number.',
      invalidImage: 'Use a JPEG, PNG, or WebP image up to 2 MB.',
      errors: {
        UNAUTHORIZED: 'Your session has expired. Sign in again.',
        INVALID_DETAILS: 'Check your first name and last name.',
        INVALID_PHONE: 'Enter a valid international phone number.',
        INVALID_IMAGE: 'Use a JPEG, PNG, or WebP image up to 2 MB.',
        UNKNOWN: 'Unable to update your personal details.'
      }
    },
    security: {
      title: 'Security',
      description: 'Manage your password and account authentication.',
      password: 'Password',
      passwordDescription: 'Keep your account secure with a strong, unique password.',
      twoFactor: 'Two-factor authentication',
      twoFactorDescription: 'Add an extra layer of protection to your account.',
      active: 'Active',
      inactive: 'Inactive',
      manage: 'Manage',
      totp: {
        enable: 'Enable',
        disable: 'Disable',
        setupTitle: 'Enable authenticator app',
        setupDescription: 'Make your account safer in 3 easy steps.',
        downloadTitle: 'Download an authenticator app',
        downloadDescription: 'Install Google Authenticator or Authy on your phone.',
        scanTitle: 'Scan the QR code or enter the key',
        scanDescription: 'Open the app and scan the QR code below, or enter the key manually.',
        qrAlt: 'Authenticator app QR code',
        qrGenerating: 'QR code is being generated...',
        secretGenerating: 'Setup key is being prepared...',
        copySecret: 'Copy setup key',
        secretCopied: 'Setup key copied.',
        manualKeyHint: 'Manual entry key. Use this only if you cannot scan the QR code.',
        verifyTitle: 'Log in with your code',
        verifyDescription: 'Enter the 6-digit verification code generated by your app.',
        verifyInputLabel: 'Authenticator verification code',
        verifyAction: 'Verify code',
        enabledToast: 'Authenticator app enabled.',
        disabledToast: 'Two-factor authentication disabled.',
        recoveryTitle: 'Authenticator app enabled',
        recoveryDescription: 'Save your recovery codes now. They will not be shown again.',
        recoveryCodesTitle: 'Recovery codes',
        recoveryCodesDescription:
          'Store these codes in a secure location. Use one if you lose access to your authenticator app.',
        downloadCodes: 'Download .txt',
        copyCodes: 'Copy',
        codesCopied: 'Recovery codes copied.',
        disabledNoticeTitle: 'Two-factor authentication disabled',
        disabledNoticeBody: 'Authenticator app protection was removed from your account settings.',
        disableConfirmTitle: 'Disable two-factor authentication?',
        disableConfirmDescription:
          'This will remove your authenticator app and all unused recovery codes.',
        savedPromptTitle: 'Have you saved your recovery codes?',
        savedPromptDescription:
          'Store these codes in a secure location. This is the only time they will be displayed.',
        savedPromptConfirm: 'Yes, I have saved them',
        goBack: 'Go back',
        errors: {
          generic: 'We could not complete this action. Try again.',
          invalidCode: 'The verification code is invalid or expired.',
          rateLimited: 'Too many attempts. Please wait and try again.',
          disableFailed: 'Unable to disable two-factor authentication.',
          copyFailed: 'Unable to copy this value.'
        }
      }
    },
    emailChange: {
      title: 'Change email',
      description:
        'Changing your login email updates account access. Verification of your current and new email is required.',
      action: 'Change email',

      newEmailLabel: 'New email address',
      verifyCurrentTitle: 'Verify your current email',
      verifyNewTitle: 'Verify your new email',
      codeDescription: 'Enter the six-digit code sent to {{email}}.',
      codeLabel: 'Email verification code',
      continue: 'Continue',
      verify: 'Verify email',
      cancel: 'Cancel',
      invalidEmail: 'Enter an email address different from your current one.',
      invalidCode: 'The verification code is invalid or has expired.',
      failed: 'We could not change your email. Please try again.',
      success: 'Your email address has been changed.'
    },
    noPhone: 'No phone number added',
    copied: 'Copied to clipboard.',
    copyFailed: 'Unable to copy this value.',
    copyValue: 'Copy {{label}}',
    comingSoon: 'This setting will be available soon.'
  },
  kbar: {
    goTo: 'Go to {{title}}',
    sectionNavigation: 'Navigation',
    navigate: 'navigate',
    open: 'open',
    close: 'close'
  },
  pages: {
    addOns: {
      title: 'Add-ons',
      description: 'Manage the additional products in your catalog.',
      editColumns: 'Edit Columns',
      toggleColumns: 'Toggle Columns',
      addAddOn: 'Add Add-on',
      name: 'Name',
      id: 'Add-on ID',
      createdOn: 'Created On',
      price: 'Price',
      taxCategory: 'Tax Category',
      actions: 'Actions',
      empty: 'Add an add-on to your catalog',
      loadError: 'Add-ons could not be loaded.',
      rows: '{{count}} add-ons',
      rowsPerPage: 'Rows per page',
      page: 'Page',
      selected: '{{count}} selected',
      allAddOns: 'All Add-Ons',
      activeAddOns: 'Active Add-Ons',
      linkedToProducts: 'Linked to Products',
      viewing: 'Viewing ({{from}} - {{to}})',
      previousPage: 'Previous page',
      nextPage: 'Next page',
      edit: 'Edit',
      duplicate: 'Duplicate',
      copyAddonId: 'Copy Add-on ID',
      copyToLive: 'Copy to Live Mode',
      duplicateError: 'Add-on could not be duplicated.',
      updateSuccess: 'Add-on updated successfully.'
    },
    discounts: {
      title: 'Discounts',
      description: 'Create and manage discount codes.',
      active: 'Active Discounts',
      expired: 'Expired Discounts',
      redeemed: 'Redeemed Discount Codes',
      editColumns: 'Edit Columns',
      discountCodeId: 'Discount Code ID',
      filters: 'Filters',
      status: 'Status',
      allStatuses: 'All statuses',
      clearFilters: 'Clear filters',
      newCode: 'New Discount Code',
      name: 'Discount Name',
      code: 'Discount Code',
      value: 'Discount Value',
      uses: 'Uses',
      subscriptionCycles: 'Subscription Cycles',
      expiresAt: 'Expires At',
      actions: 'Actions',
      noResults: 'No discount codes found.',
      activeStatus: 'Active',
      expiredStatus: 'Expired',
      percentage: 'Percentage',
      flat: 'Amount',
      notAvailable: 'N/A',
      rowsPerPage: 'Rows per page',
      viewing: 'Viewing',
      of: 'of',
      editAria: 'Edit discount',
      showCodeId: 'Show Discount Code ID',
      createTitle: 'New Discount Code',
      createDescription: 'Add a discount code to your business.',
      editTitle: 'Edit Discount Code',
      editDescription: 'Update the discount code and its rules.',
      detailsTitle: 'Discount details',
      nameLabel: 'Discount name',
      namePlaceholder: 'Enter discount name',
      codeLabel: 'Discount code',
      codePlaceholder: 'Enter discount code',
      generateCode: 'Generate Random Code',
      typeLabel: 'Discount type',
      percentageDescription: 'A percentage of the total price is deducted',
      flatDescription: 'A fixed amount deducted from total price',
      percentageField: 'Discount percentage',
      amountField: 'Discount amount',
      currencyUsd: 'USD',
      eligibilityTitle: 'Eligibility & restrictions',
      eligibilityDescription: 'Which products it applies to, and who can redeem the code',
      specificProducts: 'Apply to specific product(s)',
      searchProducts: 'Search products...',
      searchCustomers: 'Search by name or email...',
      currencyOptions: 'Currency options',
      currencyOptionsDescription: 'Set the discount amount for each currency you sell in',
      defaultCurrency: 'Default',
      maxDiscountPlaceholder: '50',
      maxDiscountLabel: 'Max discount',
      removeCurrency: 'Remove currency',
      addCurrency: 'Add currency',
      scheduleTitle: 'Schedule',
      starts: 'Starts',
      expires: 'Expires',
      productsTitle: 'Products',
      selectedProducts: 'selected products',
      customersTitle: 'Customers',
      selectedCustomers: 'selected customers',
      minimumOrderSummary: 'Minimum order value',
      durationTitle: 'Duration',
      billingCycle: 'billing cycles',
      planChangesTitle: 'Plan changes',
      preservedPlanChange: 'Preserved when the customer changes plans',
      redeemWho: 'Who can redeem this code',
      anyCustomer: 'Any customer',
      firstTimeCustomers: 'First-time customers',
      existingCustomers: 'Existing customers',
      specificCustomers: 'Specific customers',
      advancedTitle: 'Advanced',
      startDate: 'Set a start date for this discount',
      expirationDate: 'Set an expiration date for this discount',
      billingCyclesLimit: 'Limit how many billing cycles the discount applies to',
      totalRedemptionsLimit: 'Limit total redemptions across all customers',
      perCustomerLimit: 'Limit redemptions per customer',
      minimumOrder: 'Require a minimum order value',
      preservePlanChange: 'Preserve discount on plan change',
      cyclesPlaceholder: 'e.g. 3',
      totalLimitPlaceholder: '100',
      perCustomerPlaceholder: '1',
      minimumOrderPlaceholder: 'Min. order value',
      metadataTitle: 'Metadata',
      metadataDescription: 'Attach key-value data to this discount.',
      metadataKeyPlaceholder: 'Key',
      metadataValuePlaceholder: 'Value',
      metadataKeyAria: 'Metadata key',
      metadataValueAria: 'Metadata value',
      removeMetadataAria: 'Remove metadata pair',
      addPair: 'Add pair',
      back: 'Back',
      update: 'Update Discount',
      create: 'Create Discount Code',
      summaryTitle: 'Summary',
      summaryDescription: 'A plain-language readout of this discount as you build it.',
      summaryTab: 'Summary',
      previewTab: 'Preview',
      previewBusiness: 'Your business',
      payIn: 'Pay in',
      previewProduct: 'Example product',
      previewDiscountCode: 'Discount code',
      previewCodePlaceholder: 'Your code',
      previewSubtotal: 'Subtotal',
      previewDiscount: 'Discount',
      previewTax: 'Tax',
      previewTaxRate: '10%',
      previewTotal: 'Total',
      summaryName: 'Discount name',
      summaryCode: 'Discount code',
      summaryValue: 'Value',
      summaryNotSet: 'Not set',
      usageLimits: 'Usage limits',
      totalRedemptions: 'total redemptions',
      perCustomer: 'per customer',
      toastUpdated: 'Discount updated',
      toastCreated: 'Discount created',
      toastSaveError: 'Could not save discount',
      codeInUse: 'This discount code is already in use'
    },
    overview: {
      welcomeBack: 'Welcome Back',
      totalRevenue: 'Total Revenue',
      newCustomers: 'New Customers',
      activeAccounts: 'Active Accounts',
      growthRate: 'Growth Rate',
      trendingUp: 'Trending up this month',
      downThisPeriod: 'Down 20% this period',
      strongUserRetention: 'Strong user retention',
      steadyPerformanceIncrease: 'Steady performance increase',
      visitorsLastSixMonths: 'Total visitors for the last 6 months',
      acquisitionNeedsAttention: 'Acquisition needs attention',
      engagementExceedsTargets: 'Engagement exceeds targets',
      meetsGrowthProjections: 'Meets growth projections',
      areaChart: 'Dotted Area Chart',
      barChart: 'Multiple Bar Chart',
      pieChart: 'Pie Chart',
      recentSales: 'Recent Sales',
      salesThisMonth: 'You made {{count}} sales this month.',
      januaryToJune2025: 'January - June 2025',
      januaryToJune2024: 'January - June 2024',
      desktop: 'Desktop',
      mobile: 'Mobile',
      visitors: 'Visitors',
      other: 'Other',
      months: {
        january: 'January',
        february: 'February',
        march: 'March',
        april: 'April',
        may: 'May',
        june: 'June',
        july: 'July',
        august: 'August',
        september: 'September',
        october: 'October',
        november: 'November',
        december: 'December'
      }
    },
    developer: {
      apiKeys: {
        title: 'API Keys',
        description: 'Create and manage API keys that authenticate requests to Hakede.',
        editColumns: 'Edit Columns',
        toggleColumns: 'Toggle Columns',
        environment: 'Environment',
        live: 'Live',
        test: 'Test',
        add: 'Create New Key',
        keysCreated: '{{count}} keys created',
        actions: 'Actions',
        rowsPerPage: 'Rows per page',
        viewing: 'Viewing {{start}} - {{end}} of {{total}}',
        previousPage: 'Previous page',
        nextPage: 'Next page',
        name: 'Name',
        created: 'Created',
        expires: 'Expires At',
        access: 'Access',
        readWrite: 'Read/Write',
        readOnly: 'Read only',
        empty: 'No API keys found.',
        createTitle: 'Create New API',
        keyName: 'API Key Name',
        placeholder: 'Eg: My API',
        writeAccess: 'Enable write access',
        create: 'Create',
        createdTitle: 'API Name: {{name}}',
        once: 'This key is shown only once. Copy it and keep it safe.',
        close: 'Close',
        copy: 'Copy API key',
        copyButton: 'Copy API Key',
        deleteTitle: 'Are you sure you want to delete?',
        deleteDescription: 'You will have to create a new API key for this use case.',
        delete: 'Delete',
        createError: 'Failed to create API key.',
        createSuccess: 'API key created successfully.',
        deleteSuccess: 'API key deleted successfully.',
        deleteError: 'Failed to delete API key.'
      }
    },
    entitlements: {
      loadError: 'Could not load entitlements.',
      metadataTitle: 'Dashboard: Entitlements',
      title: 'Entitlements',
      description: 'Deliver access, files, and licenses to customers after purchase.',
      add: 'Add entitlement',
      emptyTitle: 'No entitlements yet',
      emptyDescription: 'Click + to create your first entitlement',
      noSelection: 'No entitlement selected',
      selectDescription: 'Select an entitlement to view its details',
      digitalFiles: 'Digital Files',
      digitalFilesDescription: 'Deliver files directly to customers after purchase.',
      licenseKeys: 'License Keys',
      licenseKeysDescription: 'Generate licenses for your software or digital product.',
      featureFlags: 'Feature Flags',
      featureFlagsDescription: 'Define access to product features by entitlement.',
      github: 'GitHub Access',
      framer: 'Framer Template',
      discord: 'Discord Access',
      telegram: 'Telegram Access',
      notion: 'Notion Template',
      newDigitalFiles: 'New Digital Files',
      editDigitalFiles: 'Edit Digital Files',
      newLicenseKey: 'New License Key',
      editLicenseKey: 'Edit License Key',
      newFeatureFlag: 'New Feature Flag',
      editFeatureFlag: 'Edit Feature Flag',
      learnMore: 'Learn more',
      name: 'Name',
      namePlaceholder: 'e.g. Course Materials',
      uploadFiles: 'Upload files',
      selectFiles: 'Select files',
      uploadedFiles: 'Uploaded Files',
      removeAll: 'Remove all',
      removeFile: 'Remove file',
      downloadFile: 'Download file',
      addMore: 'Add more',
      fileTooLarge: 'Files larger than 500 MiB cannot be uploaded.',
      maxFilesReached: 'You can add up to 10 files.',
      uploadWaiting: 'Waiting',
      uploadComplete: 'Uploaded',
      uploadInProgress: 'Uploading',
      filesHint: 'Max 10 files · Up to 500 MiB per file',
      externalLink: 'External download link',
      externalLinkHint:
        'Optional. Leave blank when you upload files here. Use a full http:// or https:// URL.',
      externalLinkInvalid: 'Enter a valid http:// or https:// URL, or leave this field blank.',
      providerFileUploadForbidden: 'This file cannot be uploaded.',
      instructions: 'Instructions',
      fulfillmentMode: 'Fulfillment mode',
      automatic: 'Automatic',
      automaticDescription: 'Keys are generated and emailed to customers automatically.',
      manual: 'Manual',
      manualDescription: "You'll supply each license key yourself after purchase.",
      licenseLength: 'License length',
      duration: 'Enter duration',
      period: 'Select period',
      days: 'Days',
      weeks: 'Weeks',
      months: 'Months',
      years: 'Years',
      noExpiration: 'No expiration',
      licenseConfigurationRequired:
        'Enter a duration and select a period, or choose No expiration.',
      activationsLimit: 'Activations limit',
      activationLimitRequired: 'Enter a positive activation limit or select Unlimited.',
      unlimited: 'Unlimited',
      activationMessage: 'Activation message',
      activationMessagePlaceholder:
        'Message shown to customers when they activate their license key',
      displayName: 'Display name',
      displayNameHint: 'Shown in your dashboard and reports',
      featureId: 'Feature ID',
      featureIdRequired: 'Feature ID is required.',
      descriptionLabel: 'Description',
      descriptionRequired: 'Description is required.',
      descriptionHint: 'Briefly explain what this flag enables and when it applies',
      metadata: 'Metadata',
      metadataHint: 'Pass limits or configuration to your app alongside the flag',
      metadataKey: 'Key',
      metadataValue: 'Value',
      addEntry: 'Add entry',
      removeEntry: 'Remove entry',
      metadataRequired: 'Enter both a key and a value for every metadata entry.',
      close: 'Close',
      create: 'Create entitlement',
      confirm: 'Confirm',
      active: 'Active',
      activity: 'Activity',
      totalGranted: 'Total granted',
      customers: 'Customers',
      searchCustomer: 'Search customer',
      allStatuses: 'All statuses',
      pending: 'Pending',
      delivered: 'Delivered',
      failed: 'Failed',
      revoked: 'Revoked',
      noCustomers: 'No customers yet',
      customersLoadError: 'Could not load customers.',
      dateAccessed: 'Date accessed',
      status: 'Status',
      actions: 'Actions',
      edit: 'Edit',
      delete: 'Delete',
      deleteTitle: 'Delete this entitlement?',
      deleteDescription:
        'You are about to permanently delete this entitlement and its related files. This action cannot be undone.',
      deleteSuccess: 'Entitlement deleted.',
      deleteError: 'Could not delete entitlement.',
      deleting: 'Deleting…',
      saveChanges: 'Save Changes',
      createSuccess: 'Entitlement created successfully.',
      updateSuccess: 'Entitlement saved successfully.',
      saveError: 'Could not save entitlement.',
      nameRequired: 'Name is required.',
      fileRequired: 'Upload at least one file.',
      loadingFiles: 'Loading files'
    },
    products: {
      metadataTitle: 'Dashboard: Products',
      title: 'Products',
      description: 'Manage your product catalog, pricing options, and tax details.',
      addNew: 'Add New',
      createTitle: 'Create New Product',
      createDescription: 'Fill in the details below to add a new product.',
      editTitle: 'Edit Product',
      editDescription: 'Update the existing product details below.',
      share: {
        title: 'Payment Link',
        locale: 'en-US',
        description:
          'Make sure you enter the correct product quantity before copying the payment link.',
        quantity: 'Product quantity',
        selectCountry: 'Select country',
        searchCountry: 'Search country or code',
        countryNotFound: 'Country not found',
        redirectUrl: 'Redirect URL',
        advancedSettings: 'Advanced Settings',
        paymentLink: 'Payment link',
        qrCode: 'QR code',
        qrAlt: 'Payment link QR code',
        copy: 'Copy',
        download: 'Download',
        copyPaymentLink: 'Copy payment link',
        copied: 'Payment link copied.',
        invalidEmail: 'Enter a valid email address.',
        downloadComingSoon: 'QR code download will be available soon.',
        disableField: 'Disable field editing',
        disableEditing: 'Disable Editing',
        disableEditingDescription:
          'Lock a prefilled field so customers cannot edit it during checkout. Available when the field above has a value.',
        showDiscounts: 'Show discounts',
        fields: {
          fullName: 'Full name',
          email: 'Email',
          country: 'Country',
          state: 'State',
          city: 'City',
          postalCode: 'Postal code',
          address: 'Address line'
        }
      },
      allProducts: 'All Products',
      activeProducts: 'Active Products',
      archivedProducts: 'Archived Products',
      search: 'Search products...',
      taxCategory: 'Tax category',
      view: 'View',
      productName: 'Product Name',
      createdOn: 'Created On',
      price: 'Price',
      pricingType: 'Pricing Type',
      oneTime: 'One time',
      subscription: 'Subscription',
      usage: 'Usage',
      reset: 'Reset',
      searchColumns: 'Search columns...',
      noColumns: 'No columns found.',
      noResults: 'No products found.',
      editColumns: 'Edit Columns',
      filters: 'Filters',
      filterBy: 'Filter by :',
      type: 'Type',
      recurring: 'Recurring',
      brand: 'Brand',
      primaryBusiness: 'Primary business',
      businessPrimaryBrand: 'Business / Primary brand',
      secondaryBrand: 'Secondary brand',
      productNameLabel: 'Product Name',
      productNamePlaceholder: 'Eg: Framer Template',
      brandLabel: 'Brand',
      taxCategoryLabel: 'Tax Category',
      taxOptions: {
        digital_products: 'Digital products',
        saas: 'SaaS',
        e_book: 'E-Book',
        edtech: 'Edtech'
      },
      selectField: 'Select a {{label}}...',
      mediaDescriptionTitle: 'Media & Description',
      mediaDescriptionDescription: 'Add a customer-facing description and optional product image.',
      productDescriptionLabel: 'Product Description',
      productDescriptionPlaceholder: 'Enter a short description...',
      productImage: 'Product Image',
      productPreview: 'Product preview',
      preparingImage: 'Preparing image...',
      imageSelected: '{{name}} selected; it will be uploaded when the product is created.',
      imageRequirements: 'PNG, JPG or WEBP up to 3MB. Recommended 1:1 aspect.',
      productImageDescription:
        'This image will be used as the product image in the checkout page and invoices.',
      uploadImage: 'Click to upload or drag and drop',
      removeImage: 'Remove image',
      imageValidation: 'Only PNG, JPG and WEBP images up to 3MB are allowed',
      imageUploadError: 'Could not upload image',
      pricingTitle: 'Pricing',
      pricingDescription: 'Choose between one-time, subscription, or usage-based pricing.',
      oneTimeDescription: 'Charge a one-time fee',
      subscriptionDescription: 'Charge an ongoing fee',
      usageBasedBilling: 'Usage Based Billing',
      usageDescription: 'Charge per usage',
      priceLabel: 'Price',
      pppCountries: 'Countries',
      pppEdit: 'Edit',
      pppDescription:
        'These percentages are business-wide. Every product with Purchasing Power Parity on uses them.',
      priceDescription: 'Enter the price of the product/subscription.',
      pricePlaceholder: '10.99',
      discountLabel: 'Discount Applicable (%)',
      discountDescription: 'Enter the discount applicable to the product/subscription.',
      repeatPaymentLabel: 'Repeat payment every',
      repeatPaymentDescription: 'Customers will be charged {{amount}} every {{count}} {{interval}}',
      day: 'Days',
      week: 'Weeks',
      month: 'Months',
      year: 'Years',
      meterCharges: 'meter charges',
      associatedMeters: 'Associated Meters',
      metersValidation: 'Add at least one meter and complete its required settings.',
      invalidFields: 'Please check the following fields',
      invalidForm: 'Please check the form fields.',
      addMoreMeters: 'Add more meters',
      perUnit: 'per unit',
      selectMeter: 'Select meter',
      meterLimit: 'A subscription can have up-to 50 meters',
      createNewMeter: 'Create new meter',
      addMeters: 'Add meters',
      saveMeters: 'Save meters',
      noMetersCreated: 'No meters created yet',
      allMetersSelected: 'All meters have already been added',
      freeThreshold: 'Free Threshold',
      freeThresholdHint: 'Number of usage units included for free before billing begins',
      billUsageInCredits: 'Bill usage in credits',
      billUsageInCreditsHint: 'Attach a credit to this meter',
      selectCredit: 'Select credit',
      noCreditsFound: 'No credits found',
      creditRequired: 'Select a credit before saving.',
      pricePerUnit: 'Price per unit',
      pricePerUnitRequired: 'Price per unit must be greater than zero.',
      customerCharged: 'Customer will be charged',
      for: 'for',
      units: 'units',
      newMeter: 'New Meter',
      meters: 'Meters',
      credits: 'Credits',
      credit: 'Credit',
      creditNewTitle: 'New Credit',
      productCreditsTitle: 'Credits',
      productCreditsDescription:
        'Grant a balance of credits to customers when they purchase this product.',
      addCredits: 'Add Credits',
      createNewCredit: 'Create new credit',
      creditsIssued: 'No. of credits issued',
      importDefaultCreditSettings: 'Import Default Credit Settings',
      importDefaultCreditSettingsHint: 'You can customize credit settings by turning this off',
      updateCredit: 'Update credit',
      productCreditAmountValidation: 'Enter a valid credit amount greater than zero.',
      creditLoadFailed: 'Could not load credits.',
      creditNewDescription: 'Add a credit for your product',
      createCredit: 'Create Credit',
      creditBasicInformation: 'Basic Information',
      creditName: 'Credit Name',
      creditNameHint: 'Name used to identify credit across products, wallets & analytics',
      creditNamePlaceholder: 'Eg. AI model credits',
      creditGeneralSettings: 'General Settings',
      productCreditSubscriptionSettings: 'Subscription-Specific Settings',
      productCreditWhenOut: 'When Credits Run Out or Subscription Expires',
      customUnit: 'Custom Unit',
      customUnitHint: 'Use this for usage-based credits like tokens, hours, or API calls',
      fiatCredits: 'Fiat Credits',
      fiatCreditsHint: 'Use this for prepaid balance in real currency (USD, INR, EUR, GBP)',
      creditUnitName: 'Unit Name',
      creditUnitNameHint: 'The label customers will see for this credit (eg. AI Tokens)',
      creditUnitNamePlaceholder: 'Eg. Platform Tokens',
      creditCurrency: 'Unit Currency',
      creditActivity: 'Activity',
      creditTotalCustomers: 'Total customers',
      creditCustomerBalances: 'Customer Balances',
      creditSearchCustomer: 'Search by customer ID',
      creditCustomer: 'Customer',
      creditBalance: 'Balance',
      creditOverage: 'Overage',
      creditLastTransaction: 'Last transaction',
      creditRowsPerPage: 'Rows per page',
      creditViewing: 'Viewing (1 - 1)',
      creditEntityId: 'Credit Entitlement ID',
      creditEdit: 'Edit',
      creditEditTitle: 'Edit Credit',
      creditEditDescription: 'Update the settings for this credit.',
      saveCreditChanges: 'Save Changes',
      creditUpdated: 'Credit updated.',
      creditExpiresIn: 'Expires in',
      creditExpiryDaysSuffix: 'd',
      creditNoCustomers: 'No customers are using this credit yet.',
      creditActions: 'Credit actions',
      creditCopyId: 'Copy Credit ID',
      creditCopyToLive: 'Copy to Live Mode',
      creditArchive: 'Archive',
      creditRestore: 'Restore',
      creditIdCopied: 'Credit ID copied.',
      creditIdCopyFailed: 'Could not copy credit ID.',
      creditCreateFailed: 'Could not create credit.',
      creditArchived: 'Credit archived.',
      creditRestored: 'Credit restored.',
      creditValidationName: 'Enter a credit name.',
      creditValidationUnitName: 'Enter a unit name.',
      creditValidationExpiry: 'Enter the custom expiry period.',
      creditValidationRollover: 'Enter the rollover timeframe.',
      creditValidationPrice: 'Enter a price per unit.',
      creditSearchCurrency: 'Search currency...',
      creditNoCurrencyResults: 'No currency found.',
      creditPrecision: 'Define Precision',
      creditPrecisionHint: 'Number of decimal places allowed when credits are added or deducted',
      creditPrecisionLocked: 'Precision cannot be changed after the credit is created.',
      creditPrecisionWhole: '0 (whole numbers)',
      creditPrecisionOne: '1 (0.0)',
      creditPrecisionTwo: '2 (0.00)',
      creditPrecisionThree: '3 (0.000)',
      creditExpiry: 'Credit Expiry',
      creditExpiryHint: 'How long credits remain valid before they expire automatically',
      creditExpiryCustomPlaceholder: 'Enter number of days',
      creditExpiry7Days: '7 days',
      creditExpiry30Days: '30 days',
      creditExpiry60Days: '60 days',
      creditExpiry90Days: '90 days',
      creditExpiryCustom: 'Custom',
      creditExpiryNever: 'Never',
      creditDay: 'Day',
      creditWeek: 'Week',
      creditMonth: 'Month',
      creditYear: 'Year',
      creditRollover: 'Rollover',
      creditRolloverHint: 'Allow unused credits to carry forward to the next billing cycle',
      creditRolloverPercentage: 'Max Rollover Percentage',
      creditRolloverPercentageHint: 'Maximum portion of unused credits that can roll over',
      creditRolloverTimeframe: 'Rollover Timeframe',
      creditRolloverTimeframeHint: 'How long rolled-over credits stay valid before expiring',
      creditEnterCount: 'Enter count',
      creditRolloverCount: 'Max Rollover Count',
      creditRolloverCountHint: 'Maximum number of times a credit grant can rollover',
      creditNoLimit: 'No limit',
      creditAllowOverage: 'Allow Overage',
      creditAllowOverageHint: 'Let customers continue usage after their balance reaches zero',
      creditOverageLimit: 'Overage Limit',
      creditOverageLimitHint: 'Maximum credits customers can consume beyond their balance',
      creditOverageLimitPlaceholder: 'Eg. 100',
      creditPricePerUnit: 'Price Per Unit',
      creditPricePerUnitHint: 'Cost per additional credit when overage is enabled',
      creditOverageBehavior: 'Overage Behavior',
      creditForgiveOverage: 'Forgive overage at reset',
      creditForgiveOverageHint:
        'Any usage beyond the credit limit is only calculated but not billed',
      creditBillOverage: 'Bill overage at billing',
      creditBillOverageHint:
        'Any usage beyond the credit limit is charged on the next invoice, then the balance resets',
      creditCarryOverage: 'Carry over deficit',
      creditCarryOverageHint:
        'Any usage beyond the credit limit carries forward as a negative balance into the next cycle',
      creditAutoRepayOverage: 'Carry over deficit (auto-repay)',
      creditAutoRepayOverageHint:
        'Any usage beyond the credit limit carries forward and is automatically repaid from new credits in the next cycle',
      measurements: 'Measurements',
      filterCredits: 'Filter credits',
      addCredit: 'Add credit',
      noCreditsYet: 'No Credits yet',
      createFirstCredit: 'Click + to create your first Credit',
      noArchivedCredits: 'No archived credits',
      noCreditSelected: 'No Credit selected',
      selectCreditToViewDetails: 'Select a Credit to view its details',
      filterMeters: 'Filter meters',
      metersLoadError: 'Could not load meters',
      noMetersYet: 'No measurements yet',
      noArchivedMeters: 'No archived meters yet',
      createFirstMeter: 'Click + to create your first measurement',
      noMeterSelected: 'No measurement selected',
      selectMeterToViewUsage: 'Select a measurement to view usage-based billing',
      meterActivity: 'Activity',
      selectedRange: 'Selected range',
      meterQuantity: 'Meter quantity',
      meterUsageLoadError: 'Could not load meter usage',
      meterToday: 'Today',
      meterYesterday: 'Yesterday',
      meterLast7Days: 'Last 7 days',
      meterLast30Days: 'Last 30 days',
      meterMonthToDate: 'Month to date',
      meterLastMonth: 'Last month',
      meterYearToDate: 'Year to date',
      meterLastYear: 'Last year',
      meterCustomRange: 'Custom range',
      meterApply: 'Apply',
      meterOverviewTab: 'Overview',
      meterEventsTab: 'Events',
      meterCustomersTab: 'Customers',
      meterEventsLoadError: 'Could not load meter events',
      noMeterEvents: 'No events have been ingested for this meter yet.',
      meterCustomersLoadError: 'Could not load meter customers',
      noMeterCustomers: 'No customers have purchased a product using this meter yet.',
      eventId: 'Event ID',
      customerId: 'Customer ID',
      customerEmail: 'Customer Email',
      subscriptionId: 'Subscription ID',
      lastEvent: 'Last Event',
      totalPrice: 'Total Price',
      consumedUnits: 'Consumed Units',
      chargeableUnits: 'Chargeable Units',
      timestamp: 'Timestamp',
      thisMonth: 'This month',
      currentMonth: 'Current month',
      allTime: 'All time',
      meterAmounts: 'Measurement amounts',
      active: 'Active',
      archived: 'Archived',
      viewMeterDetails: 'View details',
      meterDetails: 'Meter Details',
      copyMeter: 'Copy',
      copyMeterId: 'Copy Measurement ID',
      copyToLiveMode: 'Copy to live mode',
      archiveMeter: 'Archive',
      restoreMeter: 'Unarchive',
      editMeter: 'Edit',
      meterId: 'Measurement ID',
      meterCopied: 'Meter copied',
      meterCopyError: 'Could not copy meter',
      meterArchived: 'Meter archived',
      meterRestored: 'Meter unarchived',
      meterStatusError: 'Could not update meter status',
      meterIdCopied: 'Measurement ID copied',
      confirmAction: 'Confirm',
      confirmCopyTitle: 'Copy meter',
      confirmCopyDescription: "Are you sure you want to copy '{{name}}'?",
      confirmArchiveTitle: 'Archive meter',
      confirmArchiveDescription: "'{{name}}' will be archived. Do you want to continue?",
      confirmRestoreTitle: 'Unarchive meter',
      confirmRestoreDescription: "'{{name}}' will be unarchived. Do you want to continue?",
      meterActions: 'Meter actions',
      newMeterDescription: 'Add a new meter to your product catalog',
      meterName: 'Meter Name',
      meterNameHint: 'Choose a clear, descriptive name for your meter',
      meterNameRequired: 'Meter Name is required',
      meterNamePlaceholder: 'Eg. API Calls',
      meterDescription: 'Description',
      meterDescriptionHint: 'Describe what this meter tracks',
      meterDescriptionPlaceholder: 'Eg. Counts each API request',
      eventName: 'Event Name',
      eventNameHint: 'The event name that triggers this meter',
      eventNameRequired: 'Event Name is required',
      eventNamePlaceholder: 'Eg. api.call, storage.usage',
      aggregationType: 'Aggregation Type',
      aggregationTypeHint: 'How to aggregate the meter values',
      aggregationKey: 'Over Property',
      aggregationKeyHint: 'Metadata property to aggregate over',
      aggregationKeyRequired: 'Aggregation property is required',
      aggregationKeyPlaceholder: 'Eg. tokens, bytes, duration_ms',
      measurementUnit: 'Measurement Unit',
      measurementUnitHint: 'Unit used to display this meter',
      measurementUnitRequired: 'Measurement Unit is required',
      measurementUnitPlaceholder: 'Eg. calls, GB, tokens',
      enableEventFiltering: 'Enable Event Filtering',
      enableEventFilteringHint: 'Filter events based on specific conditions',
      eventFiltering: 'Event Filtering',
      addGroup: 'Add group',
      addCondition: 'Add condition',
      filterPropertyRequired: 'Property key is required for each filter condition.',
      meterMaxFilterGroups: 'A meter can have up to 10 filter groups.',
      meterMaxConditionsPerGroup: 'Each filter group can have up to 10 conditions.',
      group: 'Group',
      conditionsMustMatch: 'conditions must match',
      matchGroups: 'Match',
      ofFollowingGroups: 'of the following groups:',
      propertyKey: 'Property key',
      operator: 'Operator',
      valueType: 'Value type',
      value: 'Value',
      valuePlaceholder: 'Enter value',
      removeCondition: 'Remove condition',
      removeGroup: 'Remove group',
      eventPayloadExample: 'Event Payload Example',
      count: 'Count',
      sum: 'Sum',
      max: 'Max',
      last: 'Last',
      equals: 'equals',
      notEquals: 'not equals',
      greaterThan: 'greater than',
      greaterThanOrEquals: 'greater than or equals',
      lessThan: 'less than',
      lessThanOrEquals: 'less than or equals',
      contains: 'contains',
      doesNotContain: 'does not contain',
      string: 'String',
      number: 'Number',
      boolean: 'Boolean',
      meterCreated: 'Meter created successfully',
      meterUpdated: 'Meter updated successfully',
      meterCreateError: 'Could not create meter',
      meterUpdateError: 'Could not update meter',
      trialPeriod: 'Trial Period (Days)',
      trialPeriodPlaceholder: 'Select a Trial Period Days',
      trialDuration: 'Trial duration',
      trialDurationDescription: "Days before the customer's first charge.",
      trialAmount: 'Trial amount (optional)',
      trialAmountDescription:
        'Charge customers upfront for the trial. Leave empty for a free trial.',
      days: 'Days',
      defaultDiscount: 'Default Discount (%)',
      cardOptionalAtZeroPrice: 'Card-optional at $0 Price',
      subscriptionPeriod: 'Subscription Period',
      associatedAddOns: 'Associated Add-ons',
      selectAddOns: 'Select add-ons',
      noAddOns: 'No active add-ons found.',
      addOnsLimit: 'A subscription can have up to 10 add-ons',
      addAddOns: 'Add add-ons',
      createAddOn: 'Create new add-on',
      saveAddOns: 'Save add-ons',
      addMoreAddOns: 'Add more add-ons',
      removeAddOn: 'Remove add-on',
      newAddOn: 'New Add-On',
      newAddOnDescription: 'Add an add-on to your product catalog',
      editAddOn: 'Edit Add-On',
      updateAddOnSubmit: 'Update Add-On',
      addOnName: 'Add-On Name',
      addOnNameHint: 'Choose a clear name between 1-15 characters',
      addOnNamePlaceholder: 'Eg. Premium Support Package',
      addOnNameValidation: 'Add-on name must be between 1 and 15 characters.',
      addOnDescription: 'Add-On Description',
      addOnDescriptionHint: 'Provide clear description in 1-100 characters',
      addOnDescriptionPlaceholder: 'Eg. 24/7 priority support with dedicated account manager',
      addOnDescriptionValidation: 'Add-on description must be between 1 and 100 characters.',
      addOnPrice: 'Price',
      addOnPriceHint: 'Set the price for your add-on product',
      addOnPricePlaceholder: 'Enter Price',
      addOnPriceValidation: 'Enter a valid price.',
      addOnTaxCategoryHint: 'Choose the appropriate tax category for your add-on product',
      addOnImage: 'Add-On Image',
      addOnImageHint: 'A clear, high-quality image that represents your add-on',
      addOnUpload: 'Click to upload or drag and drop',
      addOnUploadHint: 'PNG or JPG (max 3MB)',
      addOnImageValidation: 'Image must be a PNG or JPG file up to 3MB.',
      addOnCreateError: 'Could not create add-on. Please try again.',
      createAddOnSubmit: 'Create Add-On',
      taxInclusivePricing: 'Tax Inclusive Pricing',
      localizedPricing: 'Localized Pricing',
      purchasingPowerParity: 'Purchasing Power Parity',
      payWhatYouWant: 'Pay What You Want',
      byCountry: 'By Country',
      byCurrency: 'By Currency',
      minimumPrice: 'Minimum Price *',
      minimumPriceDescription: 'Enter the minimum price of the product.',
      suggestedPrice: 'Suggested Price',
      suggestedPriceDescription: 'Enter the suggested price to guide customers',
      previewSetPrice: 'Set a price',
      previewMinimum: 'minimum',
      previewEdit: 'Edit',
      previewTotalAfterTrial: 'Total (after trial)',
      previewDayFreeTrial: 'day free trial',
      previewDayPaidTrial: 'day paid trial',
      previewTrialEnds: 'trial ends',
      editCountryPriceTitle: 'Edit {{country}} Price',
      editCountryPriceDescription: 'Update the currency and amount for this country.',
      deleteCountryPriceTitle: 'Delete country price?',
      deleteCountryPriceDescription: 'This country price will be removed from this product.',
      switchPricingModeTitle: 'Switch to pricing by currency?',
      switchPricingModeDescription:
        "Your country-based pricing rules will be removed when you save. Prices will apply based on the currency the buyer pays in, not where they're located. You can still cancel before saving to keep your current setup.",
      switchPricingModeConfirm: 'Switch to price by currency',
      switchToCountryPricingTitle: 'Switch to pricing by country?',
      switchToCountryPricingDescription:
        'Your currency-based pricing rules will be removed when you save. Prices will apply based on where the buyer is located, not the currency they pay in. You can still cancel before saving to keep your current setup.',
      switchToCountryPricingConfirm: 'Switch to price by country',
      cancel: 'Cancel',
      update: 'Update',
      delete: 'Delete',
      entitlementsTitle: 'Entitlements',
      entitlementsDescription: 'Deliver access and assets to customers after purchase.',
      entitlementDiscord: 'Discord Access',
      entitlementGithub: 'Github Access',
      entitlementTelegram: 'Telegram Access',
      entitlementLicense: 'License key',
      entitlementFeatureFlag: 'Feature Flag',
      entitlementDigitalFiles: 'Digital Files',
      entitlementNotion: 'Notion Template',
      entitlementFramer: 'Framer Template',
      addProduct: 'Add product',
      updateProduct: 'Update product',
      productCreated: 'Product created',
      productUpdated: 'Product updated',
      createProductError: "Couldn't create product. Try again.",
      updateProductError: "Couldn't update product. Try again.",
      previewTitle: 'Preview',
      previewDescription:
        'See the payment page your customers land on when they click your payment link.',
      previewBrand: 'Your brand',
      previewProductName: 'Your product',
      payIn: 'Pay in',
      previewDiscount: 'Have a discount code?',
      previewDiscountAction: 'Apply discount code',
      previewDiscountAmount: 'Discount',
      previewSubtotal: 'Subtotal',
      previewTax: 'Tax',
      previewTaxIncluded: '(tax incl.)',
      previewTotal: 'Total',
      info: {
        title: 'Product Management',
        overviewTitle: 'Overview',
        overviewDescription:
          'Manage your product catalog, browse products, and use sorting, filtering, pagination, and search.',
        overviewLink: 'Product Management Guide',
        addingTitle: 'Adding Products',
        addingDescription:
          'Use Add New to open the product form and enter the name, description, price, category, and image.',
        addingLink: 'Adding Products Documentation',
        editingTitle: 'Editing Products',
        editingDescription:
          'Open a product to update its information, then submit the form to save your changes.',
        editingLink: 'Editing Products Guide',
        deletingTitle: 'Archiving Products',
        deletingDescription:
          'Archive a product from the table to remove it from the active catalog without deleting it.',
        deletingLink: 'Product Archiving Policy',
        tableTitle: 'Table Features',
        tableDescription:
          'Sort columns, filter products, move between pages, and quickly search your product catalog.',
        tableLink: 'Table Features Documentation',
        sortingLink: 'Sorting and Filtering Guide',
        fieldsTitle: 'Product Fields',
        fieldsDescription:
          'Products include a name, optional description, price, category, and image. These fields can be edited later.',
        fieldsLink: 'Product Fields Specification'
      },
      clear: 'Clear',
      applyFilters: 'Filter',
      apply: 'Filter',
      localizedPricingTitle: 'Localized pricing',
      localizedPricingDescription:
        'Customize prices per country to improve conversion in local markets.',
      addCountryOverride: 'Add country override',
      addCurrencyOverride: 'Add currency override',
      selectCountry: 'Select Country',
      selectCurrency: 'Select currency',
      countryPriceDescription: 'This price applies to all people paying in the selected country.',
      currencyPriceDescription: 'This price applies to all people paying in the selected currency.',
      countryOverrides: 'Country overrides',
      currencyOverrides: 'Currency overrides',
      country: 'Country',
      currency: 'Currency',
      localizedCurrencyMustDiffer:
        "Localized currency must differ from the product's base currency",
      amount: 'Amount',
      actions: 'Actions',
      add: 'Add',
      addMore: 'Add More',
      viewArchived: 'View archived products',
      viewActive: 'Back to active products',
      archiveCategory: 'Archived Products',
      backToProducts: 'Products',
      rowsPerPage: 'Rows per page',
      page: 'Page',
      total: '{{count}} row(s) total.',
      selected: '{{count}} row(s) selected.',
      noData: 'No data available'
    },
    users: {
      metadataTitle: 'Dashboard: Users',
      title: 'Users',
      description: 'Manage users (React Query + nuqs table pattern.)',
      addUser: 'Add User'
    },
    licenseKeysPage: {
      title: 'License Keys',
      detailsTitle: 'License Key Details',
      newKey: 'New License Key',
      createKey: 'Create License Key',
      createDescription: 'Create a license key and assign it to a customer and product.',
      key: 'License Key',
      keyRequired: 'License key is required',
      product: 'Product',
      productRequired: 'Select a product',
      customer: 'Customer',
      customerRequired: 'Select a customer',
      loadingProducts: 'Loading products...',
      loadingCustomers: 'Loading customers...',
      searchProduct: 'Search product...',
      searchCustomer: 'Search by name or email...',
      noProducts: 'No products found.',
      noCustomers: 'No customers found.',
      keyExample: 'e.g. XXXX-XXXX-XXXX-XXXX',
      limitExample: 'e.g. 5',
      addCustomer: 'Add customer',
      newCustomer: 'New Customer',
      newCustomerDescription: 'Add a customer to assign the license key.',
      name: 'Name',
      email: 'Email',
      phoneNumber: 'Phone Number',
      invalidPhone: 'Enter a valid international phone number',
      createCustomer: 'Create Customer',
      customerCreated: 'Customer created',
      keyCreated: 'License key created successfully',
      futureExpiry: 'Select a future expiry date and time',
      enterActivationLimit: 'Enter an activation limit',
      activationsLimit: 'Activations Limit',
      unlimitedActivations: 'Unlimited activations',
      expiryDate: 'Expiry Date',
      status: 'Status',
      active: 'Active',
      disabled: 'Disabled',
      deactivated: 'Deactivated',
      expired: 'Expired',
      revoked: 'Revoked',
      oneTime: 'One time',
      subscription: 'Subscription',
      usage: 'Usage based',
      productId: 'Product ID',
      productType: 'Product Type',
      licenseId: 'License ID',
      customerId: 'Customer ID',
      expiry: 'Expiry',
      neverExpires: 'Never Expires',
      editColumns: 'Edit Columns',
      filters: 'Filters',
      allStatuses: 'All statuses',
      selectDateRange: 'Select Date Range',
      createdDate: 'Created Date',
      createdFrom: 'Created from',
      createdTo: 'Created to',
      reset: 'Reset',
      noKeys: 'No License Keys Available',
      noKeysDescription: 'Start generating license keys to activate your products.',
      noKeysFound: 'No license keys found.',
      searchColumns: 'Search columns...',
      noColumns: 'No columns found.',
      instanceCount: 'Instance Count',
      activationLimit: 'Activation Limit',
      unlimited: 'Unlimited',
      paymentId: 'Payment ID',
      instanceName: 'Instance Name',
      instanceId: 'Instance ID',
      activatedTime: 'Activated Time',
      actions: 'Actions',
      rename: 'Rename',
      deactivate: 'Deactivate',
      disableKey: 'Disable Key',
      enable: 'Enable',
      disable: 'Disable',
      noData: 'No data available',
      disableConfirm: 'Are you sure you want to disable this license key?',
      disableDescription:
        "This license key will be disabled immediately and the customer won't be able to use it anymore.",
      enableConfirm: 'Enable this license key?',
      enableDescription: 'The customer will be able to use this key again until it expires.',
      close: 'Close',
      renameInstance: 'Rename Instance',
      renameDescription: 'Change the name shown for this activation.',
      save: 'Save',
      deactivateConfirm: 'Deactivate this instance?',
      deactivateDescription: 'This activation will stop working immediately.',
      keyDisabled: 'License key disabled',
      keyEnabled: 'License key enabled',
      instanceRenamed: 'Instance renamed',
      instanceDeactivated: 'Instance deactivated',
      requestFailed: 'The operation could not be completed. Please try again.',
      keyExists: 'This license key already exists.',
      productNotActive: 'Select an active product to create a license key.',
      customerOrProductMissing: 'The selected customer or product could not be found.',
      invalidKeyInput: 'Check the license key details and try again.',
      invalidCustomerEmail: 'Enter a valid email address.',
      invalidCustomerPhone: 'Enter a valid international phone number.',
      invalidRequestBody: 'The customer details were not accepted. Refresh the page and try again.',
      originRejected: 'The request origin was rejected. Refresh the page and try again.',
      crossSiteRejected: 'Cross-site requests are not allowed.',
      customerCreateFailed: 'The customer could not be created. Please try again.',
      invalidInstanceName: 'Enter a valid instance name.',
      rowsPerPage: 'Rows per page',
      page: 'Page',
      totalRows: '{{count}} row(s) total.',
      selectedRows: '{{count}} row(s) selected.'
    },
    customers: {
      metadataTitle: 'Dashboard: Customers',
      title: 'Customers',
      description: 'View your existing customers.',
      buildReport: 'Build Report',
      editColumns: 'Edit Columns',
      filters: 'Filters',
      selectDateRange: 'Select Date Range',
      filterBy: 'Filter by:',
      name: 'Name',
      emailAddress: 'Email Address',
      searchByName: 'Search by name...',
      searchByEmail: 'Search by email...',
      clear: 'Clear',
      createdAt: 'Created At',
      customerName: 'Customer Name',
      customerId: 'Customer ID',
      email: 'Email',
      phoneNumber: 'Phone Number',
      invite: 'Invite',
      shareInvite: 'Share Invite',
      noResults: 'No customers found.',
      reset: 'Reset',
      rowsPerPage: 'Rows per page',
      page: 'Page',
      total: '{{count}} row(s) total.',
      selected: '{{count}} row(s) selected.',
      backToCustomers: 'Customers',
      detailTitle: 'Customer Information',
      edit: 'Edit',
      moreActions: 'More actions',
      created: 'Created',
      transactions: 'Transactions History',
      wallets: 'Wallets',
      credits: 'Credits',
      entitlements: 'Entitlements',
      sentEmails: 'Sent Emails',
      noData: 'No data available',
      paymentsHistory: 'Payments History',
      noPayments: 'No payments found for this customer and active brand.',
      paymentsLoadError: 'Customer payments could not be loaded. Please try again.',
      viewingPayments: 'Viewing ({{from}} - {{to}})',
      totalBalance: 'Total Balance',
      currencies: 'Currencies',
      allCurrencies: 'All currencies',
      applyCreditDebit: 'Apply Credit/Debit',
      date: 'Date',
      entryId: 'Entry ID',
      referenceId: 'Reference ID',
      eventType: 'Event Type',
      amount: 'Amount',
      beforeBalance: 'Before Balance',
      afterBalance: 'After Balance',
      reason: 'Reason',
      noWalletEntries: 'No data available',
      walletsLoadError: 'Wallet activity could not be loaded.',
      walletAdjustmentDescription: 'Add funds to or deduct funds from this customer wallet.',
      adjustmentType: 'Adjustment type',
      creditWallet: 'Credit',
      debitWallet: 'Debit',
      applyAdjustment: 'Apply adjustment',
      applyingAdjustment: 'Applying...',
      walletInvalidAdjustment: 'Enter a valid amount and three-letter currency.',
      walletAdjustmentApplied: 'Wallet adjustment applied.',
      walletAdjustmentFailed: 'Wallet adjustment could not be applied.',
      cancel: 'Cancel',
      block: 'Block this customer',
      unnamed: 'Unnamed customer',
      tabs: 'Customer sections',
      close: 'Close',
      editTitle: 'Edit customer',
      editDescription: 'Update the details we hold for this customer.',
      inviteTitle: 'Invite customer',
      inviteDescription: 'Share portal access with your customer.',
      save: 'Save changes',
      copy: 'Copy link',
      timezone: 'Europe/Istanbul',
      utc: 'UTC',
      relative: 'Relative',
      timestamp: 'Timestamp',
      aboutHourAgo: 'about 1 hour ago'
    },
    payments: {
      title: 'Payments',
      description: 'Payments processed for the active brand.',
      buildReport: 'Build Report',
      editColumns: 'Edit Columns',
      toggleColumns: 'Toggle Columns',
      successful: 'Successful payments',
      paymentVolume: 'Payment volume',
      failed: 'Failed payments',
      currentPage: 'Current page',
      status: 'Status',
      statuses: {
        succeeded: 'Succeeded',
        failed: 'Failed',
        cancelled: 'Cancelled',
        processing: 'Processing',
        requiresCustomerAction: 'Requires customer action',
        requiresMerchantAction: 'Requires merchant action',
        requiresPaymentMethod: 'Requires payment method',
        requiresConfirmation: 'Requires confirmation',
        requiresCapture: 'Requires capture',
        partiallyCaptured: 'Partially captured',
        partiallyCapturedAndCapturable: 'Partially captured, remaining amount can be captured'
      },
      statusDescriptions: {
        succeeded: 'The payment was completed successfully.',
        failed: 'The payment attempt was declined and the customer was not charged.',
        cancelled: 'The payment was cancelled before it completed.',
        processing: 'The payment was sent to the payment processor and is awaiting confirmation.',
        requiresCustomerAction: 'The customer needs to complete an additional verification step.',
        requiresMerchantAction: 'The merchant needs to take action before the payment can proceed.',
        requiresPaymentMethod:
          'The payment was created but not charged. The customer may not have added a payment method or completed checkout.',
        requiresConfirmation: 'The payment is awaiting confirmation before it can proceed.',
        requiresCapture: 'The payment was authorized and is awaiting capture before completion.',
        partiallyCaptured: 'Only part of the payment amount was captured.',
        partiallyCapturedAndCapturable:
          'Part of the payment amount was captured. The remaining amount can still be captured.'
      },
      statusDescriptionFallback: 'No detailed explanation is available for this payment status.',
      paymentStatusDescription: '{{status}} status explanation',
      openPaymentStatusDetails: 'Open details for the payment with status {{status}}',
      viewTransactionDetails: 'Click to view transaction details',
      allStatuses: 'All statuses',
      amount: 'Amount',
      paymentId: 'Payment ID',
      method: 'Payment method',
      pricingType: 'Pricing Type',
      customerEmail: 'Customer email',
      date: 'Date',
      currency: 'Currency',
      invoiceId: 'Invoice ID',
      digitalProductsDelivered: 'Digital Products Delivered',
      hasLicenseKey: 'Has License Key',
      paymentProvider: 'Payment Provider',
      refundStatus: 'Refund Status',
      disputeStatus: 'Dispute Status',
      invoiceUrl: 'Invoice URL',
      yes: 'Yes',
      no: 'No',
      openInvoice: 'Open invoice',
      reportEmpty: 'The report currently contains no data.',
      noColumnsVisible: 'Select at least one column to view payments.',
      refund: 'Refund',
      actions: 'Actions',
      initiateRefund: 'Initiate refund',
      refundConfirmTitle: 'Create full refund?',
      refundConfirmDescription:
        'This will create a full refund for {{amount}}. This action cannot be undone.',
      cancel: 'Cancel',
      confirmRefund: 'Create refund',
      initiatingRefund: 'Creating refund...',
      refundInitiated: 'Refund has been initiated.',
      refundFailed: 'Refund could not be initiated. Please try again.',
      refundUnavailable: 'Refund is unavailable for this payment.',
      filters: 'Filters',
      filterBy: 'Filter by:',
      searchCurrency: 'Search currency',
      selectDateRange: 'Select date range',
      today: 'Today',
      yesterday: 'Yesterday',
      last7Days: 'Last 7 days',
      last30Days: 'Last 30 days',
      monthToDate: 'Month to date',
      lastMonth: 'Last month',
      yearToDate: 'Year to date',
      lastYear: 'Last year',
      clear: 'Clear',
      clearAll: 'Clear all',
      apply: 'Apply',
      reset: 'Reset',
      sharePayment: 'Share payment',
      shareOnSocial: 'Share on social media',
      shareDescription: 'Create a payment announcement to download or share.',
      shareThemes: 'Announcement themes',
      shareThemeOcean: 'Ocean',
      shareThemeCitrus: 'Citrus',
      paymentReceived: 'Payment received',
      verified: 'Verified',
      includeBusiness: 'Include business and logo',
      download: 'Download',
      share: 'Share',
      shareMessage: 'A payment of {{amount}} was received.',
      shareDownloaded: 'Payment card downloaded.',
      shareCopied: 'Payment message copied.',
      shareFailed: 'Payment card could not be shared.',
      type: 'Type',
      oneTime: 'One time',
      subscription: 'Subscription',
      openPayment: 'Open payment {{id}}',
      page: 'Page {{page}}',
      firstPage: 'Go to first page',
      previousPage: 'Go to previous page',
      nextPage: 'Go to next page',
      previous: 'Previous',
      next: 'Next',
      rowsPerPage: 'Rows per page',
      noPayments: 'No payments found for this brand.',
      brandNotConnected: 'Connect a payment brand to view payments.',
      loadError: 'Payments could not be loaded. Please try again.',
      retry: 'Try again',
      backToPayments: 'Payments',
      transactionDetails: 'Transaction details',
      chargedTo: 'Charged to',
      invoice: 'Invoice',
      paymentDetails: 'Payment details',
      paymentDate: 'Payment date',
      paymentMethod: 'Payment Method',
      paymentType: 'Payment type',
      settlementAmount: 'Settlement amount',
      settlementTax: 'Settlement tax',
      paymentMethodType: 'Payment Method Type',
      cardInformation: 'Card information',
      cardNetwork: 'Card Network',
      cardLastFour: 'Card Last Four',
      cardType: 'Card type',
      cardIssuingCountry: 'Card issuing country',
      customerDetails: 'Customer details',
      customerId: 'Customer ID',
      customerName: 'Customer Name',
      productCart: 'Items',
      quantity: 'Quantity',
      tax: 'Tax',
      refundable: 'Refundable',
      transactionReferences: 'Transaction references',
      businessId: 'Business ID',
      brandId: 'Brand ID',
      subscriptionId: 'Subscription ID',
      paymentBreakdown: 'Payment breakdown',
      paymentBreakdownDescription:
        'Charged, tax, and settlement figures from the payment processor.',
      notAvailable: 'Not available',
      errorCode: 'Error code',
      errorMessage: 'Error message',
      activityLog: 'Activity log',
      activityLogDescription: 'A history of recorded events for this transaction.',
      waitingForAuthentication: 'Waiting for the customer to authenticate',
      waitingForAuthenticationDescription:
        'The customer needs to complete an additional verification step.',
      paymentSucceeded: 'Payment succeeded',
      paymentSucceededDescription: 'Confirmed by the payment processor.',
      paymentFailed: 'Payment failed',
      paymentFailedDescription: 'The payment could not be completed.',
      failureReasons: {
        AUTHENTICATION_FAILURE: {
          description: 'The customer could not complete 3DS authentication with their bank.',
          recommendedAction:
            'Ask the customer to retry and complete 3DS authentication, or use another card.'
        },
        AUTHENTICATION_REQUIRED: {
          description: 'The bank requires an additional 3DS authentication step.',
          recommendedAction:
            'Ask the customer to complete 3DS authentication. For a renewal, have them return and authenticate.'
        },
        AUTHENTICATION_TIMEOUT: {
          description: 'Authentication expired before the customer completed it.',
          recommendedAction: 'Ask the customer to retry and complete verification promptly.'
        },
        CARD_DECLINED: {
          description: 'The issuing bank declined the card without providing a specific reason.',
          recommendedAction: 'Ask the customer to retry, contact their bank, or use another card.'
        },
        CARD_NOT_ACTIVATED: {
          description: 'The card has not been activated by its holder.',
          recommendedAction: 'Ask the customer to activate the card with their bank, then retry.'
        },
        CARD_VELOCITY_EXCEEDED: {
          description: 'Too many transactions were attempted in a short period.',
          recommendedAction:
            'Ask the customer to wait before retrying or contact their bank about limits.'
        },
        CUSTOMER_CANCELLED: {
          description: 'The customer cancelled the transaction.',
          recommendedAction: 'Let the customer restart checkout when they are ready.'
        },
        DO_NOT_HONOR: {
          description: 'The issuing bank refused the transaction without giving a reason.',
          recommendedAction:
            'Retry after a delay. If it still fails, ask the customer to contact their bank or use another payment method.'
        },
        EXPIRED_CARD: {
          description: 'The card has expired.',
          recommendedAction: 'Ask the customer to use a card with a valid expiry date.'
        },
        FRAUDULENT: {
          description: 'The transaction was flagged as potentially fraudulent and declined.',
          recommendedAction:
            'Do not retry this card. Use a generic decline message and ask the customer to use another payment method.'
        },
        GENERIC_DECLINE: {
          description: 'The transaction was declined for an unspecified reason.',
          recommendedAction: 'Ask the customer to contact their bank or try another card.'
        },
        INCORRECT_CVC: {
          description: 'The entered CVC is incorrect.',
          recommendedAction: 'Ask the customer to enter the correct CVC.'
        },
        INCORRECT_NUMBER: {
          description: 'The card number was entered incorrectly.',
          recommendedAction: 'Ask the customer to enter the card number again.'
        },
        INSUFFICIENT_FUNDS: {
          description: 'The account does not have enough funds for this transaction.',
          recommendedAction:
            'Ask the customer to use another payment method or retry when funds are available.'
        },
        INVALID_ACCOUNT: {
          description: 'The supplied account details are invalid.',
          recommendedAction: 'Ask the customer to contact their bank or use another card.'
        },
        INVALID_AMOUNT: {
          description: 'The bank rejected the transaction amount.',
          recommendedAction: 'Confirm the amount and any purchase limits with the customer.'
        },
        INVALID_CARD_NUMBER: {
          description: 'The card number format is invalid.',
          recommendedAction: 'Ask the customer to enter a valid card number.'
        },
        INVALID_CARD_OWNER: {
          description: 'The cardholder name is invalid.',
          recommendedAction: 'Ask the customer to correct the cardholder name.'
        },
        INVALID_CVC: {
          description: 'The CVC format is invalid.',
          recommendedAction: 'Ask the customer to enter a valid CVC.'
        },
        INVALID_EXPIRY_YEAR: {
          description: 'The card expiry year is invalid.',
          recommendedAction: 'Ask the customer to enter a valid expiry date.'
        },
        INVALID_PIN: {
          description: 'The entered PIN is incorrect.',
          recommendedAction: 'Ask the customer to enter the correct PIN.'
        },
        INVALID_REQUEST: {
          description: 'The transaction request contains invalid data.',
          recommendedAction: 'Check the payment request fields and submit valid data.'
        },
        INVALID_UPI_ID: {
          description: 'The supplied UPI ID is invalid.',
          recommendedAction: 'Ask the customer to enter a valid UPI ID.'
        },
        LIMIT_EXCEEDED: {
          description: 'The transaction exceeds the card or account limit.',
          recommendedAction:
            'Ask the customer to contact their bank about limits or use another method.'
        },
        LIVE_MODE_TEST_CARD: {
          description: 'A test card was used in live mode.',
          recommendedAction: 'Use a real card. Test cards always fail in live mode.'
        },
        LOST_CARD: {
          description: 'The card has been reported as lost.',
          recommendedAction:
            'Do not retry. Use a generic decline message and ask the customer to use another card.'
        },
        MANDATE_INVALID: {
          description: 'The payment mandate is invalid.',
          recommendedAction: 'Ask the customer to set up the payment mandate again.'
        },
        MANDATE_REQUIRED: {
          description: 'This transaction requires a payment mandate.',
          recommendedAction:
            'Set up a mandate and ask the customer to authorize it before charging.'
        },
        MANDATE_REQUIRED_SYSTEM: {
          description: 'This transaction type requires a mandate that has not been set up.',
          recommendedAction: 'Complete the mandate setup flow before charging.'
        },
        NETWORK_ERROR: {
          description: 'A network error occurred during the transaction.',
          recommendedAction: 'Retry the payment after a short delay.'
        },
        NETWORK_TIMEOUT: {
          description: 'The network request timed out.',
          recommendedAction: 'Retry the payment after a short delay.'
        },
        ORDER_ALREADY_EXISTS: {
          description: 'An order already exists for this transaction.',
          recommendedAction:
            'Check the existing order before retrying. Contact support if it continues.'
        },
        ORDER_CREATION_FAILED: {
          description: 'The order for this transaction could not be created.',
          recommendedAction: 'Retry the payment. Contact support if the problem continues.'
        },
        PAYMENT_METHOD_PROVIDER_DECLINED: {
          description: 'The payment method provider declined the transaction.',
          recommendedAction:
            'Ask the customer to contact their provider or use another payment method.'
        },
        PAYMENT_METHOD_UNSUPPORTED: {
          description: 'This transaction does not support the selected payment method.',
          recommendedAction: 'Ask the customer to use a supported payment method.'
        },
        PICKUP_CARD: {
          description: 'The card was flagged for pickup after being reported lost or stolen.',
          recommendedAction:
            'Do not retry. Use a generic decline message and ask the customer to use another card.'
        },
        PROCESSING_ERROR: {
          description: 'An error occurred while processing the transaction.',
          recommendedAction:
            'Retry the payment. If it continues to fail, ask the customer to contact their bank.'
        },
        PROVIDER_UNSUPPORTED: {
          description: 'The payment provider does not support this transaction type.',
          recommendedAction: 'Ask the customer to use another payment method.'
        },
        REENTER_TRANSACTION: {
          description: 'The transaction must be entered again.',
          recommendedAction: 'Ask the customer to retry the payment.'
        },
        REVOCATION_OF_AUTHORIZATION: {
          description: 'The cardholder revoked authorization for this payment.',
          recommendedAction: 'Ask the customer to use another payment method.'
        },
        STOLEN_CARD: {
          description: 'The card was reported stolen or restricted as possibly lost or stolen.',
          recommendedAction:
            'Do not retry. Use a generic decline message and ask the customer to use another card.'
        },
        SUBSCRIPTION_NOT_ACTIVE: {
          description: 'The recurring charge failed because the subscription is not active.',
          recommendedAction:
            'Reactivate the subscription, such as by updating its payment method, before charging again.'
        },
        TRANSACTION_NOT_ALLOWED: {
          description: 'The bank does not permit this transaction type on the card.',
          recommendedAction:
            'Retry after a delay. If it still fails, ask the customer to contact their bank or use another card.'
        },
        TRANSACTION_NOT_APPROVED: {
          description:
            'The cardholder did not approve a recurring payment covered by Indian mandate rules.',
          recommendedAction:
            'Do not retry. Ask the customer to approve it with their bank or use another card.'
        },
        TRY_AGAIN_LATER: {
          description: 'The bank requested that the transaction be retried later.',
          recommendedAction: 'Retry the payment later.'
        },
        UNKNOWN_ERROR: {
          description: 'An unknown error occurred.',
          recommendedAction: 'Retry the payment. Contact support if the problem continues.'
        }
      },
      lifecycle: 'Payment lifecycle',
      lifecycleDescription: 'Events derived from the payment record.',
      initiated: 'Payment initiated',
      initiatedDescription: 'The payment was created and has not been charged yet.',
      statusUpdated: 'Status updated',
      paymentError: 'Payment error',
      copied: 'Copied to clipboard',
      copyFailed: 'Could not copy ID'
    },
    workspaces: {
      title: 'Workspaces',
      description: 'Manage your workspaces and switch between them'
    },
    verification: {
      metadataTitle: 'Dashboard: Verification',
      title: 'Verification',
      description: 'Complete your account verification steps and manage your verification type.'
    },
    team: {
      title: 'Team Management',
      description: 'Manage your workspace team, members, roles, security and more.'
    },
    collections: {
      toggleColumns: 'Toggle Columns',
      title: 'Collections',
      create: 'Create Collection',
      editColumns: 'Edit Columns',
      all: 'All Collections',
      active: 'Active Collections',
      archived: 'Archived Collections',
      name: 'Name',
      id: 'Collection ID',
      products: 'Products',
      productCount: 'No of products in collection',
      createdAt: 'Created At',
      paymentLink: 'Payment Link',
      share: 'Share',
      edit: 'Edit',
      copy: 'Copy Collection',
      archiveAction: 'Archive',
      archiveSuccess: 'Collection archived.',
      archiveError: 'Could not archive collection.',
      archiveConfirmTitle: 'Are you sure you want to archive {{name}}?',
      archiveConfirmDescription:
        'Archiving this collection will make it inaccessible to your customers. It will not affect existing purchases.',
      restoreAction: 'Unarchive',
      restoreSuccess: 'Collection unarchived.',
      restoreError: 'Could not unarchive collection.',
      rowsPerPage: 'Rows per page',
      viewing: 'Viewing ({{from}} - {{to}})',
      viewArchived: 'View archived collections',
      backToCollections: 'Back to collections',
      description: 'Description',
      brand: 'Brand',
      selectBrand: 'Select brand',
      productsDescription: 'Add the products customers can buy from this collection.',
      addProducts: 'Add Products',
      createCheckoutGroup: 'Create checkout group',
      deleteGroup: 'Delete group',
      editProduct: 'Edit',
      duplicateProduct: 'Duplicate',
      removeProduct: 'Remove',
      emptyGroup: 'Add products to this group.',
      emptyGroupError:
        'Add at least one product to every checkout group before creating the collection.',
      productAlreadyInCollection:
        "Product '{{productId}}' is already in active collection '{{collectionId}}'.",
      productAlreadyInCollectionGeneric:
        'One or more selected products are already in an active collection.',
      restoreProductConflict:
        "Product '{{productId}}' from collection '{{archivedCollectionId}}' is already in active collection '{{activeCollectionId}}'.",
      atLeastOneEnabledProduct: 'At least one product must remain enabled.',
      atLeastOneProduct: 'Add at least one product before creating the collection.',
      atLeastOneEnabledGroup: 'At least one checkout group must remain enabled.',
      selectProducts: 'Select products',
      selectProductsDescription: 'Add products you want to include in this collection.',
      selectProduct: 'Select product',
      addSelectedProducts: 'Add products',
      noProducts: 'No products available.',
      empty: 'Create a collection to organize your products.',
      newTitle: 'New Collection',
      newDescription: 'Add a new collection to your catalogue.',
      details: 'Collection Details',
      detailsDescription: 'Name your collection and choose the brand it belongs to.',
      namePlaceholder: 'Enter the name of the collection',
      descriptionPlaceholder: 'Enter a short description of the collection',
      mediaDescription: 'Media & Description',
      mediaDescriptionHint:
        'Add visuals and a customer-facing description to showcase your collection.',
      productDescription: 'Product Description',
      productImage: 'Product Image',
      productImageHint:
        'This image will be used as the collection image in the checkout page and invoices.',
      uploadImage: 'Click to upload or drag and drop',
      imageRequirements: 'PNG or JPG (max 5MB), Recommended aspect ratio 1:1',
      upgradeDowngrade: 'Upgrade & Downgrade Behavior',
      upgradeDowngradeHint: 'Override your business defaults for this collection.',
      inheritImmediatelyDescription: 'The customer moves to the new plan right away.',
      immediatelyDescription: 'The customer moves to the new plan right away.',
      nextBillingDateDescription:
        'The customer stays on their current plan until the next billing date, then switches to the new one.',
      inheritNextBillingDateDescription:
        'The customer stays on their current plan until the next billing date, then switches to the new one.',
      inheritDifferenceDescription:
        'Charge only the price difference between the new plan and the current one.',
      proratedImmediatelyDescription:
        'Charge a prorated amount now, based on the time left in the current billing cycle.',
      fullImmediatelyDescription: 'Charge the full price of the new plan right now.',
      differenceImmediatelyDescription:
        'Charge only the price difference between the new plan and the current one.',
      doNotBillDescription:
        "Don't charge anything now. Any adjustment will be applied on the next invoice.",
      inheritApplyChangeDescription:
        "Move the customer to the new plan even if the payment doesn't go through. You can collect the amount later.",
      preventChangeDescription:
        "Keep the customer on their current plan if the payment doesn't go through.",
      applyChangeDescription:
        "Move the customer to the new plan even if the payment doesn't go through. You can collect the amount later.",
      onUpgrade: 'On Upgrade',
      onDowngrade: 'On Downgrade',
      whenPlanStarts: 'When the new plan starts',
      howCharged: 'How the customer is charged',
      paymentFails: "If the customer's payment fails",
      inheritImmediately: 'Inherit from business · Immediately',
      inheritNextBillingDate: 'Inherit from business · Next billing date',
      inheritDifference: 'Inherit from business · Difference immediately',
      inheritApplyChange: 'Inherit from business · Apply plan change anyway',
      immediately: 'Immediately',
      nextBillingDate: 'Next billing date',
      proratedImmediately: 'Prorated immediately',
      fullImmediately: 'Full immediately',
      differenceImmediately: 'Difference immediately',
      doNotBill: 'Do not bill',
      preventChange: 'Prevent plan change',
      applyChange: 'Apply plan change anyway',
      preview: 'Preview',
      previewDescription:
        'See the payment page your customers land on when they click your payment link.',
      previewEmpty: 'Add products to preview the collection.',
      noProductsSelected: 'Add products customers can buy from this collection.',
      required: 'Collection name and brand are required.',
      nameRequired: 'Collection name is required.',
      brandRequired: 'Brand is required.',
      loadError: 'Could not load collections.',
      productsLoadError: 'Could not load products.',
      brandsLoadError: 'Could not load brands. Please try again.',
      saveError: 'Could not create collection.'
    },
    billing: {
      metadataTitle: 'Dashboard: Billing',
      title: 'Billing & Plans',
      description: 'Manage your subscription and usage limits for {{name}}',
      noOrganizationTitle: 'No Organization Selected',
      noOrganizationDescription:
        'Please select or create an organization to view billing information.',
      info: 'Plans and subscriptions are managed through Clerk Billing. Subscribe to a plan to unlock features and higher limits.',
      availablePlans: 'Available Plans',
      availablePlansDescription: "Choose a plan that fits your organization's needs"
    },
    notifications: {
      metadataTitle: 'Dashboard: Notifications',
      title: 'Notifications',
      description: 'View and manage all your notifications.',
      markAllAsRead: 'Mark all as read',
      empty: 'No notifications',
      emptyYet: 'No notifications yet',
      newCount: '{{count}} new',
      markAsReadError: 'Failed to mark notification as read.',
      markAllAsReadError: 'Failed to mark notifications as read.'
    },
    icons: {
      metadataTitle: 'Dashboard: Icons',
      title: 'Icons',
      browseTabler: 'Tabler Icons',
      searchPlaceholder: 'Search icons...',
      noResults: 'No icons found matching "{{query}}"'
    },
    forms: {
      basicMetadataTitle: 'Dashboard: Basic Form',
      basicTitle: 'Basic Form',
      basicDescription: 'A comprehensive form demo with all field types.',
      multiStepMetadataTitle: 'Dashboard: Multi-Step Form',
      multiStepTitle: 'Multi-Step Form',
      multiStepDescription: 'Multi-step wizard form pattern.',
      advancedMetadataTitle: 'Dashboard: Advanced Form Patterns',
      advancedTitle: 'Advanced Form Patterns',
      advancedDescription:
        'Linked fields, async validation, dynamic rows, nested objects, cross-field validation, and form-level errors.',
      sheetMetadataTitle: 'Dashboard: Sheet Form',
      sheetTitle: 'Sheet & Dialog Forms',
      sheetDescription: 'Form patterns inside sheets and dialogs with external submit buttons.'
    }
  },
  infoSidebar: {
    title: 'Documentation',
    gettingStarted: 'Getting Started',
    gettingStartedDescription: 'Learn how to get started with this application.',
    installationGuide: 'Installation Guide'
  },
  notifications: {
    justNow: 'Just now',
    items: {
      teamJoined: {
        title: 'New team member joined',
        body: 'Sarah Connor has joined the Engineering workspace.',
        action: 'View workspace'
      },
      productAdded: {
        title: 'New product added',
        body: 'A new product "Dashboard Pro" has been added to the catalog.',
        action: 'View products'
      },
      billingUpdated: {
        title: 'Billing cycle updated',
        body: 'Your Pro plan has been renewed. Next invoice on April 24, 2026.',
        action: 'View billing'
      },
      taskAssigned: {
        title: 'Task assigned to you',
        body: 'You have been assigned "Update dashboard analytics" on the overview board.',
        action: 'Open overview'
      },
      messageAlex: {
        title: 'New message from Alex',
        body: 'Alex sent you a message: "Hey, can we sync on the overview dashboard?"',
        action: 'Open overview'
      }
    }
  },
  languageSwitcher: {
    currentLocale: 'Current language'
  },
  orgSwitcher: {
    loading: 'Loading...',
    switching: 'Switching the selected business to {{name}}...',
    organizations: 'Organizations',
    createOrganization: 'Create organization',
    getStarted: 'Get started',
    organization: 'Organization',
    addOrganization: 'Add organization'
  },
  onboarding: {
    details: {
      title: 'Nice to meet you.',
      description:
        'Complete the required details to set up your Hakede account and create your first business.'
    },
    fields: {
      firstName: 'First name',
      lastName: 'Last name',
      businessName: 'Business name',
      websiteUrl: 'Website URL',
      productCategory: 'Product category',
      country: 'Where are you located?',
      referralSource: 'Where did you hear about us?'
    },
    placeholders: {
      firstName: 'John',
      lastName: 'Doe',
      businessName: 'Acme',
      websiteUrl: 'www.yoursite.com',
      productCategory: 'Select a product category',
      country: 'Select a country',
      referralSource: 'Select a source'
    },
    productCategories: {
      'saas-ai-digital-products': 'SaaS/AI or digital products',
      'education-technology': 'Education technology',
      services: 'Services',
      'financial-services': 'Financial services',
      'physical-products': 'Physical products',
      gaming: 'Gaming',
      marketplace: 'Marketplace',
      other: 'Other'
    },
    referralSources: {
      'twitter-x': 'Twitter/X',
      linkedin: 'LinkedIn',
      reddit: 'Reddit',
      'google-search': 'Google Search',
      chatgpt: 'ChatGPT',
      perplexity: 'Perplexity',
      youtube: 'YouTube',
      instagram: 'Instagram',
      tiktok: 'TikTok',
      rednote: 'RedNote',
      'friend-referral': 'Someone recommended it'
    },
    legal: {
      title: 'Legal notice',
      supportedTitle: 'Supported use cases',
      supportedDescription:
        'SaaS and AI products, digital products, courses and learning materials, templates, plugins, and similar offerings.',
      restrictedTitle: 'Unsupported use cases',
      restrictedDescription:
        'Physical goods, services, gaming, or anything listed in our restricted business categories.',
      regionsTitle: 'Unsupported regions',
      regionsDescription:
        'We do not support merchants from restricted countries or regions listed in our policy.',
      acceptance:
        'I have read and understood the restrictions above and I agree to Hakede seller policies, terms of service, and privacy policy.'
    },
    actions: {
      back: 'Go back',
      continue: 'Continue',
      createAccount: 'Create account',
      creating: 'Creating...'
    },
    validation: {
      firstNameRequired: 'Please enter your first name.',
      lastNameRequired: 'Please enter your last name.',
      businessNameRequired: 'Please enter your business name.',
      websiteUrlRequired: 'Please enter your website URL.',
      websiteUrlInvalid: 'Please enter a valid website URL.',
      productCategoryRequired: 'Please select your product category.',
      countryRequired: 'Please select your country.',
      referralSourceRequired: 'Please select where you heard about us.',
      legalConsentRequired: 'You must confirm the legal notice before continuing.',
      submitFailed: 'We could not complete onboarding right now. Please try again.'
    }
  },
  verification: {
    banner:
      'Complete verification to enable live payments and payouts. Most reviews are completed within 72 hours.',
    businessTypeLocked: '{{businessType}} Contact support if you would like to change this.',
    status: {
      unverified: 'Your account is currently unverified.'
    },
    caseStatuses: {
      statusLabel: 'Application status',
      reason: 'Reason',
      pending: 'Under review',
      pendingTitle: 'Your submission is under review',
      pendingHint:
        'Your submission is in the review queue. Most reviews are completed within 72 hours.',
      changes_requested: 'Changes requested',
      changes_requestedTitle: 'Your submission needs changes',
      changes_requestedHint:
        'Following our review, we need you to update some information and submit your application again.',
      approved: 'Approved',
      approvedTitle: 'This verification was approved',
      approvedHint:
        'You have completed this step successfully. No further action is needed for this verification.',
      rejected: 'Rejected',
      rejectedTitle: 'This verification was not approved',
      rejectedHint:
        'This submission was closed because it did not meet the verification requirements. You cannot submit this step again. For an appeal, contact compliance@hakede.com.',
      withdrawn: 'Withdrawn',
      superseded: 'Superseded'
    },
    selector: {
      title: 'Let us start with the basics',
      description:
        'To tailor verification to your setup, tell us how you operate today and choose the option that matches your business.',
      question: 'Are you an individual or a registered business?'
    },
    businessTypes: {
      individual: {
        title: 'Individual',
        selected: 'You are being verified as an individual.',
        points: {
          1: 'You are a creator or a sole operator.',
          2: 'Payments and payouts are tied to you personally.',
          3: 'You do not have a registered company or business tax number.'
        }
      },
      'registered-business': {
        title: 'Registered business',
        selected: 'You are being verified as a registered business.',
        points: {
          1: 'Your business is formally registered.',
          2: 'You have a business tax or company registration number.',
          3: 'You invoice customers under your company name.'
        }
      }
    },
    steps: {
      title: "Let's get you verified",
      description: 'Complete these steps so we can start accepting payments on your account.',
      reviewTitle: 'Your verification is under review',
      reviewDescription: 'Review may take up to 72 hours. We’ll notify you when it’s complete.',
      completedTitle: 'Live payments are active',
      completedDescription: 'You can now receive and pay out. Verification is complete.'
    },
    stepItems: {
      productInformation: {
        title: 'Product Information',
        description:
          'Tell us about the product you sell so we can review your payment use case. This usually takes around 2 minutes.'
      },
      identityVerification: {
        title: 'Identity Verification',
        description:
          'Verify your identity with an ID document and a selfie so we can confirm the account belongs to you.'
      },
      businessVerification: {
        title: 'Business Verification',
        description:
          'Share your registered company details and documents so we can verify your business entity.'
      },
      bankVerification: {
        title: 'Bank Verification',
        description:
          'Add the bank account where you want to receive payouts and make sure it matches your verified identity or business.'
      }
    },
    requirements: {
      ariaLabel: 'Show requirements',
      title: 'What you will need',
      subtitle: 'Please have these ready before opening the form',
      items: {
        productInformation: {
          1: 'The website or app URL where customers buy your product',
          2: 'A short description of what you sell',
          3: 'How you deliver it (instant download, email, subscription, etc.)',
          4: 'How you want to accept payments (payment links, API, or hosted checkout)',
          5: 'Your current payment provider, if you have one'
        },
        identityVerification: {
          1: 'A government-issued photo ID document (passport, driver license, etc.)',
          2: 'A camera-enabled device for a quick selfie',
          3: 'Your legal name exactly as it appears on your ID'
        },
        businessVerification: {
          1: 'Your registered company name and registration number',
          2: 'Your certificate of incorporation or similar registration document',
          3: 'Your tax number and a supporting tax document',
          4: 'Identity documents for directors and ultimate beneficial owners'
        },
        bankVerification: {
          1: 'An account holder name that matches your verified identity or business',
          2: 'Your account number, IBAN, or local equivalent',
          3: 'Your bank code, SWIFT/BIC, or IFSC depending on your country',
          4: 'Your payout currency and business address',
          5: 'A phone number we can use to verify the account'
        }
      }
    },
    actions: {
      edit: 'Edit',
      start: 'Start verification',
      continue: 'Continue',
      saving: 'Saving...',
      review: 'Review',
      submit: 'Submit'
    },
    productForm: {
      title: 'Product Information',
      description:
        'Tell us about your product so we can review your payment use case. This usually takes around 2 minutes.',
      fields: {
        websiteUrls: 'Tell us the website(s) where customers buy or access your product.',
        productDescription: 'Briefly describe what your product does',
        productCategory: 'Which category best describes your product?',
        fulfilment: 'How do customers receive the product after payment? (Select all that apply.)',
        fulfilmentDetails: 'Briefly describe the delivery flow',
        deliveryModel: 'Which option best describes how your product or service is delivered?',
        riskFlags: 'Does your product include any of the following? (Select all that apply.)',
        integrations: 'How do you plan to integrate with Hakede?',
        acquisition: 'How do you acquire customers?',
        acquisitionDetails: 'Describe your acquisition strategy',
        socialUrls: 'Social media links (product and founder)',
        productStage: 'What stage is your product at?',
        paymentProvider:
          'Which payment platform do you currently use? Enter NONE if you do not use one.'
      },
      placeholders: {
        productDescription:
          'For example, Hakede provides payment infrastructure for digital products.',
        selectCategory: 'Select a category',
        fulfilmentDetails: 'Briefly describe the delivery flow',
        selectDeliveryModel: 'Select a model',
        acquisitionOther: 'Describe your acquisition strategy',
        selectProductStage: 'Select a product stage',
        paymentProvider: 'For example, NONE, Stripe, PayPal'
      },
      categories: {
        saas: 'SaaS / AI or digital products',
        education: 'Education technology',
        services: 'Services',
        financial: 'Financial services',
        physical: 'Physical products',
        gaming: 'Gaming',
        marketplace: 'Marketplace',
        other: 'Other'
      },
      fulfilment: {
        instant: 'Instant access (login, download, etc.)',
        email: 'Delivery by email (attachments, license keys, etc.)',
        manual: 'Manual delivery',
        subscription: 'Ongoing subscription access'
      },
      deliveryModels: {
        digital: 'Digital product or software',
        service: 'Service or consulting',
        physical: 'Physical product',
        hybrid: 'Hybrid model'
      },
      riskFlags: {
        crypto: 'Crypto or blockchain-related products',
        health: 'Health, medical, or wellness claims',
        regulatedServices: 'Legal consulting or regulated professional services',
        adult: 'Adult / sexual / 18+ content',
        gambling: 'Gambling, betting, or games of chance with money or prizes',
        prohibited: 'Selling illegal products or services, or facilitating them',
        none: 'None of the above'
      },
      integrations: {
        paymentLinks: 'Payment links',
        embeddedCheckout: 'Embedded / overlay checkout',
        api: 'API / SDK / adapters',
        undecided: 'I am not sure / have not decided yet'
      },
      acquisition: {
        seo: 'Website and SEO',
        social: 'Social media',
        ads: 'Advertising',
        email: 'Email marketing',
        other: 'Other (please specify)'
      },
      productStages: {
        idea: 'Exploring ideas',
        mvp: 'Building an MVP',
        beta: 'Beta testing',
        live: 'Live with customers',
        scaling: 'Scaling'
      },
      policy: {
        prefix:
          'I confirm that the product information provided above is accurate, current, and complete. I will notify Hakede if it changes, and I accept that my product must comply with the',
        link: 'Acceptance Policy',
        suffix: '.'
      },
      actions: {
        back: 'Go back',
        addWebsite: 'Add website',
        addSocial: 'Add social media link',
        saveDraft: 'Save as draft',
        submitAndContinue: 'Save and continue'
      },
      draft: {
        restored: 'Draft restored',
        clear: 'Clear draft',
        clearing: 'Clearing...'
      },
      toast: {
        draftCleared: 'Draft cleared.',
        not_found: 'There is no draft to clear.',
        draftSaved: 'Product information draft saved.',
        formValid: 'All required fields are complete.',
        submitted: 'Your product information was submitted for review.',
        unauthorized: 'Sign in to save this draft.',
        invalid: 'The draft data is invalid. Check the URL fields.',
        locked: 'This verification is under review and the draft cannot be changed.',
        failed: 'The draft could not be saved. Please try again.'
      },
      validation: {
        required: 'This field is required.',
        url: 'Enter at least one valid HTTPS URL.',
        policyRequired: 'You must confirm this before submitting.'
      }
    },
    identityForm: {
      title: 'Identity verification',
      description:
        'Provide your legal identity details and a residence certificate so we can verify your account.',
      privacyNotice: {
        title: 'Why use the barcode code?',
        description:
          'To protect your security, we do not ask you to share the entire document. The barcode code is sufficient for us to complete the required address verification. This approach reduces the risk of storing personal document content and unnecessary data access in our systems.'
      },
      fields: {
        firstName: 'First name',
        lastName: 'Last name',
        nationalId: 'Turkish national identity number',
        birthDate: 'Date of birth',
        residenceCode: 'e-Government residence certificate barcode code'
      },
      help: {
        open: 'How do I find this code?',
        inputHint: 'Enter the 16-character code in XXXX-XXXX-XXXX-XXXX format.',
        title: 'How to find your residence certificate barcode code',
        description: 'You can find this code on your e-Government residence certificate.',
        step1: 'Sign in to turkiye.gov.tr.',
        step2: 'Open the “Yerleşim Yeri (İkametgâh) ve Diğer Adres Belgesi Sorgulama” service.',
        step3: 'Download or open the document you received from e-Government.',
        step4:
          'Enter the 16-character code shown below the barcode in the top-right area of the document.',
        imageAlt: 'Example residence certificate showing where to find the barcode code.',
        note: 'The code must contain letters or numbers in four groups of four characters, separated by hyphens.',
        whyTitle: 'Why is this document required?',
        whyDescription:
          'To enable payouts, we need to verify your account and check the identity and address information provided in your application. This document helps us verify your registered residence address.',
        whyRequirement:
          'Address verification may be required as part of payment infrastructure security and compliance checks. We do not store the PDF file; we only use its verification code.'
      },
      actions: {
        back: 'Go back',
        preview: 'Preview',
        remove: 'Remove',
        submitting: 'Submitting...',
        submitAndContinue: 'Save and continue'
      },
      validation: {
        required: 'This field is required.',
        nationalId: 'Enter a valid 11-digit Turkish national identity number.',
        birthDate: 'Enter a valid birth date. You must be at least 18 years old.',
        residenceCode: 'Enter the code in XXXX-XXXX-XXXX-XXXX format.'
      },
      toast: {
        submitted: 'Your identity verification details were saved as a draft.',
        failed: 'Your identity verification details could not be saved. Please try again.'
      }
    },
    bankForm: {
      title: 'Bank Verification',
      description:
        'Provide the payout bank account and contact information for the account holder.',
      securityNotice: 'All information you provide is encrypted and securely stored in our system.',
      sections: {
        requiredInformation: 'Required information',
        accountDetails: 'Account details'
      },
      fields: {
        phone: 'Phone number',
        registeredAddress: 'Enter your business’s complete registered address',
        bankAccountCountry: 'Bank account country',
        currency: 'Currency',
        transferMethod: 'Transfer method',
        iban: 'IBAN',
        accountHolderName: 'Account holder name',
        bankRegisteredAddress: 'Bank account registered address'
      },
      help: {
        phone: 'Contact number for payout-related updates',
        address: 'Enter the address exactly as it appears on your registration documents.',
        bankAccountCountry: 'Country where your bank account is registered',
        transferMethod: 'How your payouts are transferred to this account',
        legalFirstName: 'Your legal first name',
        legalLastName: 'Your legal last name',
        iban: 'International Bank Account Number',
        accountHolderName: 'Full name exactly as it appears on the bank account',
        bankRegisteredAddress: 'Enter the address where your bank account is registered.'
      },
      countries: { turkey: 'Turkey' },
      countryPicker: {
        search: 'Search country or code...',
        empty: 'No country found.'
      },
      placeholders: {
        currency: 'Select a currency',
        state: 'Select a province',
        addressLine: 'Address line',
        city: 'City',
        postalCode: 'ZIP / Postal code'
      },
      transferMethods: {
        local: 'Local',
        localDescription: 'Sent through the domestic banking network in Turkey.',
        swift: 'SWIFT',
        swiftDescription: 'Coming soon.'
      },
      actions: {
        back: 'Go back',
        submitting: 'Submitting...',
        submitAndContinue: 'Save and continue'
      },
      validation: {
        required: 'This field is required.',
        phone: 'Enter a valid phone number.',
        iban: 'Enter a valid IBAN.',
        swiftBic: 'Enter a valid SWIFT / BIC code.',
        fieldsToCheck: 'Fields to check',
        fieldLabels: {
          phoneCountryCode: 'Phone country code',
          phoneE164: 'Phone number',
          registeredAddressCountry: 'Business address country',
          registeredAddressLine1: 'Registered business address',
          registeredAddressCity: 'Registered business city',
          registeredAddressState: 'Registered business state or province',
          registeredAddressPostalCode: 'Registered business postal code',
          bankAccountCountry: 'Bank account country',
          payoutCurrency: 'Payout currency',
          transferMethod: 'Transfer method',
          accountHolderName: 'Account holder name',
          iban: 'IBAN',
          swiftBic: 'SWIFT / BIC code',
          bankAddressCountry: 'Bank address country',
          bankAddressLine1: 'Bank address',
          bankCity: 'Bank city',
          bankState: 'Bank state or province',
          bankPostalCode: 'Bank postal code'
        }
      },
      toast: {
        submitted: 'Your bank details were submitted for review.',
        failed: 'The bank verification application could not be submitted. Please try again.',
        validation: 'Please check the bank information fields.',
        prerequisite: 'Your identity verification must be approved before adding a bank account.'
      }
    },
    businessForm: {
      title: 'Business Verification',
      description:
        'Share your company details so we can verify your business. Keep your registration documents ready.',
      securityNotice: 'All information you provide is encrypted and securely stored in our system.',
      sections: {
        incorporation: 'Incorporation details',
        tax: 'Tax registration details',
        directors: 'Director/UBO information'
      },
      fields: {
        registeredName: 'Company registered name *',
        registrationNumber: 'Company MERSIS number *',
        registryNumber: 'Company registry number *',
        taxCountry: 'Country of tax registration *',
        taxNumber: 'Tax registration number *',
        taxDocument: 'Tax registration letter *',
        fullName: 'Full name *',
        identityNumber: 'ID number *',
        identityDocument: 'ID document *'
      },
      hints: {
        registeredName:
          'Enter your business’s full registered name exactly as shown on its official documents, including every letter and character.',
        registrationNumber: "Enter your company's MERSIS number. Example: 0123456789000005",
        registryNumber: 'Enter your company registry number. Example: 012345-6',
        taxNumber: 'Enter the official business tax ID issued by the tax authority.',
        taxDocument:
          'Upload a current tax registration letter issued by the Turkish Revenue Administration or Digital Tax Office as a PDF.',
        identityNumber: 'Enter a valid government-issued ID number for each director or UBO.',
        identityDocument: 'Upload a valid government-issued identity document.'
      },
      countries: { turkey: 'Turkey' },
      directors: {
        description:
          'Add registered directors and ultimate beneficial owners (UBOs). A UBO owns more than 10% of the business.',
        rolePrompt:
          'Select whether this person is a Director or an Ultimate Beneficial Owner (UBO). *',
        roles: { director: 'Director', directorAndUbo: 'Director and UBO' }
      },
      declaration:
        'I declare that the information provided in this form is accurate and complete, and agree to provide additional information if requested by an administrator.',
      upload: {
        uploadedDocument: 'Uploaded document',
        documentAttached: 'Document attached',
        chooseFile: 'Choose document',
        fileHint: 'PDF, JPG, PNG, DOC or DOCX, up to 5 MB.'
      },
      actions: {
        back: 'Go back',
        cancel: 'Cancel',
        remove: 'Remove',
        addDirector: 'Add Director/UBO',
        submitting: 'Submitting...',
        submitAndContinue: 'Save and continue'
      },
      errors: {
        invalidFile: 'Documents must be PDF, JPG, PNG, DOC or DOCX files and no larger than 5 MB.',
        mersis:
          'Enter a valid 16-digit MERSİS number. Company numbers must start with 0 and match the tax ID.',
        registryNumber: 'Enter a valid registry number. Example format: 012345-6',
        taxNumber: 'Enter a valid 10-digit tax number. Example: 1234567890',
        incomplete: 'Complete all required fields and documents.',
        failed: 'The application could not be submitted. Please try again.'
      },
      toast: { submitted: 'Business verification was submitted for review.' }
    },
    toast: {
      businessTypeUpdated: 'Business type updated successfully'
    },
    validation: {
      businessTypeRequired: 'Please choose whether you are an individual or a registered business.',
      saveFailed: 'We could not save your verification type right now. Please try again.'
    }
  },
  forms: {
    userSheet: {
      status: {
        active: 'Active',
        inactive: 'Inactive',
        invited: 'Invited'
      },
      editTitle: 'Edit User',
      createTitle: 'New User',
      editDescription: 'Update the user details below.',
      createDescription: 'Fill in the details to create a new user.',
      firstName: 'First Name',
      lastName: 'Last Name',
      email: 'Email',
      phone: 'Phone',
      role: 'Role',
      statusLabel: 'Status',
      selectRole: 'Select role',
      selectStatus: 'Select status',
      createSuccess: 'User created',
      createError: "Couldn't create user. Try again.",
      updateSuccess: 'User updated',
      updateError: "Couldn't update user. Try again.",
      createButton: 'Create User',
      updateButton: 'Update User'
    },
    tableActions: {
      update: 'Update',
      edit: 'Edit',
      duplicate: 'Duplicate',
      copyProductId: 'Copy Product ID',
      copyToLive: 'Copy to Live Mode',
      preview: 'Preview',
      delete: 'Delete',
      share: 'Share',
      archive: 'Archive',
      archiveProduct: 'Archive Product',
      archiveProductTitle: 'Archive this product?',
      archiveProductDescription:
        'The product will not be deleted. It will move to the archive and disappear from the active product list.',
      archiveProductSuccess: 'Product archived successfully',
      archiveProductError: 'Failed to archive product',
      restore: 'Restore',
      restoreProductSuccess: 'Product restored successfully',
      restoreProductError: 'Failed to restore product',
      duplicateProductSuccess: 'Product duplicated successfully',
      duplicateProductError: 'Failed to duplicate product',
      deleteUserSuccess: 'User deleted successfully',
      deleteUserError: 'Failed to delete user'
    }
  }
} as const;
