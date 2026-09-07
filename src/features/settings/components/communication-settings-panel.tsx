'use client';

import { Button } from '@/components/ui/button';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from '@/components/ui/accordion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { saveBusinessCommunicationRecipients } from '@/features/settings/business-settings';
import { useI18n } from '@/i18n/provider';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

const CUSTOMER_EVENTS = [
  'paymentSucceeded',
  'subscriptionPlanChanged',
  'licenseKeyCreated',
  'refundSuccessful',
  'subscriptionTrialEnding',
  'subscriptionCancelled',
  'subscriptionSetToCancel',
  'upcomingRenewalReminder',
  'paymentFailed',
  'subscriptionRenewalFailed'
] as const;
const RECIPIENT_GROUPS = [
  {
    key: 'payments',
    events: ['paymentFailed', 'paymentReceived']
  },
  {
    key: 'payouts',
    events: [
      'payoutFailed',
      'payoutInProgress',
      'payoutInitiated',
      'payoutOnHold',
      'payoutProcessed'
    ]
  },
  {
    key: 'refunds',
    events: ['refundCompleted', 'refundFailed']
  },
  {
    key: 'subscriptions',
    events: ['subscriptionStarted']
  },
  {
    key: 'disputes',
    events: ['disputeCreated', 'disputeChallenged', 'disputeWon', 'disputeLost']
  }
] as const;
const defaultEvents = Object.fromEntries(
  RECIPIENT_GROUPS.flatMap((group) => group.events.map((key) => [key, true]))
);
type Recipient = { email: string; events: Record<string, boolean> };

export function CommunicationSettingsPanel({
  ownerEmail,
  initialRecipients
}: {
  ownerEmail: string;
  initialRecipients: Recipient[];
}) {
  const { t } = useI18n();
  const [recipients, setRecipients] = useState<Recipient[]>(
    initialRecipients.length ? initialRecipients : [{ email: ownerEmail, events: defaultEvents }]
  );
  const [email, setEmail] = useState('');
  const [, startTransition] = useTransition();
  function persist(next: Recipient[], showSuccess = false) {
    setRecipients(next);
    startTransition(async () => {
      if (!(await saveBusinessCommunicationRecipients({ recipients: next })).ok) {
        toast.error(t('settings.communication.saveFailed'));
        return;
      }

      if (showSuccess) toast.success(t('settings.communication.saved'));
    });
  }
  function addEmail() {
    const value = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(value)) return toast.error(t('settings.communication.invalidEmail'));
    if (recipients.some((item) => item.email === value))
      return toast.error(t('settings.communication.duplicateEmail'));
    persist([...recipients, { email: value, events: defaultEvents }]);
    setEmail('');
  }
  return (
    <div className='space-y-5'>
      <Card className='border-primary/20 bg-gradient-to-r from-primary/8 via-card to-card'>
        <CardHeader>
          <CardTitle>{t('settings.communication.title')}</CardTitle>
          <CardDescription>{t('settings.communication.description')}</CardDescription>
        </CardHeader>
      </Card>
      <Card>
        <Accordion>
          <AccordionItem value='customer-emails'>
            <AccordionTrigger className='px-5 py-4 hover:no-underline sm:px-6'>
              <span>
                <span className='block text-base font-semibold'>
                  {t('settings.communication.customerEmails.title')}
                </span>
                <span className='text-muted-foreground mt-1 block text-sm font-normal'>
                  {t('settings.communication.customerEmails.description')}
                </span>
              </span>
            </AccordionTrigger>
            <AccordionContent className='divide-y pb-0'>
              {CUSTOMER_EVENTS.map((key) => (
                <div key={key} className='flex items-center gap-5 px-5 py-2.5 sm:px-6'>
                  <div className='flex-1'>
                    <p className='text-sm font-medium'>
                      {t(`settings.communication.customerEvents.${key}.title`)}
                    </p>
                    <p className='text-muted-foreground mt-0.5 text-xs'>
                      {t(`settings.communication.customerEvents.${key}.description`)}
                    </p>
                  </div>
                  <Switch
                    defaultChecked
                    aria-label={t(`settings.communication.customerEvents.${key}.title`)}
                  />
                </div>
              ))}
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle className='text-base'>
            {t('settings.communication.yourEmails.title')}
          </CardTitle>
          <CardDescription>{t('settings.communication.yourEmails.description')}</CardDescription>
        </CardHeader>
        <CardContent className='space-y-4'>
          <div className='flex gap-2'>
            <Input
              type='email'
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder={t('settings.communication.emailPlaceholder')}
            />
            <Button onClick={addEmail}>{t('settings.communication.addEmail')}</Button>
          </div>
          <Accordion multiple className='rounded-lg border'>
            {recipients.map((recipient, index) => (
              <AccordionItem key={recipient.email} value={recipient.email}>
                <div className='flex items-center gap-2 border-b px-4'>
                  <AccordionTrigger className='w-full py-3 hover:no-underline'>
                    {recipient.email}
                  </AccordionTrigger>
                </div>
                <AccordionContent className='pb-0'>
                  <div className='flex gap-2 border-b px-4 py-3'>
                    <Button
                      size='sm'
                      variant='outline'
                      onClick={() =>
                        persist(
                          recipients.map((item, itemIndex) =>
                            itemIndex === index ? { ...item, events: defaultEvents } : item
                          ),
                          true
                        )
                      }
                    >
                      {t('settings.communication.enableAll')}
                    </Button>
                    <Button
                      size='sm'
                      variant='outline'
                      onClick={() =>
                        persist(
                          recipients.map((item, itemIndex) =>
                            itemIndex === index
                              ? {
                                  ...item,
                                  events: Object.fromEntries(
                                    Object.keys(defaultEvents).map((key) => [key, false])
                                  )
                                }
                              : item
                          ),
                          true
                        )
                      }
                    >
                      {t('settings.communication.disableAll')}
                    </Button>
                    <Button
                      variant='ghost'
                      size='sm'
                      className='ml-auto'
                      onClick={() => persist(recipients.filter((_, item) => item !== index))}
                    >
                      {t('settings.communication.removeEmail')}
                    </Button>
                  </div>
                  <Accordion multiple className='divide-y'>
                    {RECIPIENT_GROUPS.map((group) => (
                      <AccordionItem key={group.key} value={group.key}>
                        <AccordionTrigger className='bg-muted/30 px-4 py-3 hover:no-underline'>
                          {t(`settings.communication.recipientGroups.${group.key}.title`)}
                        </AccordionTrigger>
                        <AccordionContent className='divide-y pb-0'>
                          {group.events.map((key) => (
                            <div key={key} className='flex items-start gap-4 px-4 py-3'>
                              <div className='flex-1'>
                                <p className='text-sm font-medium'>
                                  {t(`settings.communication.recipientEvents.${key}.title`)}
                                </p>
                                <p className='text-muted-foreground text-xs'>
                                  {t(`settings.communication.recipientEvents.${key}.description`)}
                                </p>
                              </div>
                              <Switch
                                checked={recipient.events[key] ?? true}
                                onCheckedChange={(enabled) =>
                                  persist(
                                    recipients.map((item, itemIndex) =>
                                      itemIndex === index
                                        ? { ...item, events: { ...item.events, [key]: enabled } }
                                        : item
                                    )
                                  )
                                }
                              />
                            </div>
                          ))}
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>
    </div>
  );
}
