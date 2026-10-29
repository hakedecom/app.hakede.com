import { type VerificationCaseStatus } from '@/features/verification/case-status';
import { Icons } from '@/components/icons';
import { useI18n } from '@/i18n/provider';
import { cn } from '@/lib/utils';

export function SubmissionStatusCard({
  status,
  reviewNote
}: {
  status?: VerificationCaseStatus | null;
  reviewNote?: string | null;
}) {
  const { t } = useI18n();
  if (!status || status === 'draft' || status === 'disabled') return null;
  const details =
    status === 'pending'
      ? {
          label: t('verification.caseStatuses.pending'),
          icon: Icons.clock,
          style:
            'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-100'
        }
      : status === 'changes_requested'
        ? {
            label: t('verification.caseStatuses.changes_requested'),
            icon: Icons.edit,
            style:
              'border-blue-200 bg-blue-50 text-blue-900 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-100'
          }
        : status === 'approved'
          ? {
              label: t('verification.caseStatuses.approved'),
              icon: Icons.check,
              style:
                'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-950 dark:text-emerald-100'
            }
          : status === 'rejected'
            ? {
                label: t('verification.caseStatuses.rejected'),
                icon: Icons.close,
                style:
                  'border-red-200 bg-red-50 text-red-900 dark:border-red-800 dark:bg-red-950 dark:text-red-100'
              }
            : {
                label: t('verification.caseStatuses.withdrawn'),
                icon: Icons.close,
                style:
                  'border-border bg-muted text-muted-foreground dark:border-border dark:bg-muted/40'
              };
  const Icon = details.icon;
  return (
    <div className={cn('rounded-lg border px-3 py-2 text-sm', details.style)}>
      <div className='flex items-center gap-2 font-medium'>
        <Icon className='size-4' />
        {t('verification.caseStatuses.statusLabel')}: {details.label}
      </div>
      {reviewNote && (status === 'changes_requested' || status === 'rejected') ? (
        <p className='mt-1 border-t border-current/15 pt-1 text-xs leading-5'>
          {t('verification.caseStatuses.reason')}: {reviewNote}
        </p>
      ) : null}
    </div>
  );
}
