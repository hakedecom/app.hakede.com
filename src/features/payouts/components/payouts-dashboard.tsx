import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { HelpTooltip } from '@/components/ui/help-tooltip';
import { ActionButton } from '@/components/ui/action-button';

const chartValues = [26, 38, 50, 61, 78, 94];
const chartMonths = ['May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct'];
type Language = 'tr' | 'en';
type PayoutFrequency = 'weekly' | 'bi-monthly' | 'monthly';

const copy = {
  en: {
    balance: 'Payout Balance',
    details: 'View Details',
    available: 'Available',
    incoming: 'Incoming',
    balanceHelp:
      'The amount that will be sent in your next scheduled payout, covering your current payout cycle.',
    availableHelp: 'Cleared funds eligible for your next payout.',
    incomingHelp: 'Funds that are expected but have not settled yet.',
    banksHelp: 'Bank accounts connected as destinations for your payouts.',
    minimum: "You haven't reached your minimum payout yet.",
    schedule: 'Payout Schedule & Settings',
    edit: 'Edit',
    manage: 'Manage',
    cycle: 'Payout Cycle',
    frequency: 'Payout Frequency',
    weekly: 'Weekly',
    biMonthly: 'Bi-monthly',
    monthly: 'Monthly',
    next: 'Next Payout',
    chart: 'Growth Chart',
    chartDescription: 'Monthly payout volume over last 6 months',
    banks: 'Linked Bank Accounts',
    add: '+ Add',
    active: 'Active bank account',
    other: 'Other bank accounts',
    addAnother: 'Add another bank account',
    addDescription:
      'You can add up to 6 bank accounts to ensure your payouts always have a destination.',
    addBank: '+ Add bank account',
    history: 'Payout History',
    report: 'Build report',
    columns: 'Edit columns',
    noPayouts: 'No payouts yet',
    noPayoutsDescription:
      'Your payout history will appear here once your first payout has been processed.',
    amount: 'Payout Amount',
    status: 'Status',
    fees: 'Payout Fees',
    method: 'Payment Method',
    created: 'Created At',
    inProgress: 'In progress',
    bankTransfer: 'Bank transfer'
  },
  tr: {
    balance: 'Hakediş bakiyesi',
    details: 'Detayları görüntüle',
    available: 'Kullanılabilir',
    incoming: 'Bekleyen',
    balanceHelp: 'Mevcut hakediş döneminizde bir sonraki planlı hakedişle gönderilecek tutar.',
    availableHelp: 'Bir sonraki hakediş için uygun, kesinleşmiş tutarlar.',
    incomingHelp: 'Henüz kesinleşmemiş ancak beklenen tutarlar.',
    banksHelp: 'Hakedişlerinizin gönderileceği bağlı banka hesapları.',
    minimum: 'Henüz minimum hakediş tutarınıza ulaşmadınız.',
    schedule: 'Hakediş takvimi ve ayarları',
    edit: 'Düzenle',
    manage: 'Yönet',
    cycle: 'Hakediş dönemi',
    frequency: 'Hakediş sıklığı',
    weekly: 'Haftalık',
    biMonthly: 'İki aylık',
    monthly: 'Aylık',
    next: 'Sonraki hakediş',
    chart: 'Büyüme grafiği',
    chartDescription: 'Son 6 aydaki aylık hakediş hacmi',
    banks: 'Bağlı banka hesapları',
    add: '+ Ekle',
    active: 'Aktif banka hesabı',
    other: 'Diğer banka hesapları',
    addAnother: 'Başka banka hesabı ekle',
    addDescription:
      'Hakedişlerinizin her zaman bir hedefi olması için en fazla 6 banka hesabı ekleyebilirsiniz.',
    addBank: '+ Banka hesabı ekle',
    history: 'Hakediş geçmişi',
    report: 'Rapor oluştur',
    columns: 'Sütunları düzenle',
    noPayouts: 'Henüz hakediş yok',
    noPayoutsDescription: 'İlk hakedişiniz işlendiğinde hakediş geçmişiniz burada görünecek.',
    amount: 'Hakediş tutarı',
    status: 'Durum',
    fees: 'Hakediş ücretleri',
    method: 'Ödeme yöntemi',
    created: 'Oluşturulma tarihi',
    inProgress: 'Devam ediyor',
    bankTransfer: 'Banka transferi'
  }
} as const;
type PayoutLabels = (typeof copy)['en'] | (typeof copy)['tr'];

export default function PayoutsDashboard({
  filled,
  language,
  payoutFrequency = 'bi-monthly',
  minimumPayoutCents = 10000
}: {
  filled: boolean;
  language: Language;
  payoutFrequency?: PayoutFrequency;
  minimumPayoutCents?: number;
}) {
  const labels = copy[language];
  return (
    <div className='space-y-6'>
      <div className='grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,0.7fr)]'>
        <BalanceCard filled={filled} labels={labels} minimumPayoutCents={minimumPayoutCents} />
        <ScheduleCard
          filled={filled}
          labels={labels}
          payoutFrequency={payoutFrequency}
          minimumPayoutCents={minimumPayoutCents}
        />
      </div>
      <div className='grid gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(320px,0.7fr)]'>
        <GrowthChart filled={filled} labels={labels} />
        <BankAccounts filled={filled} labels={labels} />
      </div>
      <PayoutHistory filled={filled} labels={labels} />
    </div>
  );
}

function BalanceCard({
  filled,
  labels,
  minimumPayoutCents
}: {
  filled: boolean;
  labels: PayoutLabels;
  minimumPayoutCents: number;
}) {
  return (
    <Card className='gap-0 py-0'>
      <CardContent className='p-5 md:p-6'>
        <div className='flex items-start justify-between gap-4'>
          <div>
            <p className='text-muted-foreground text-sm'>
              {labels.balance}{' '}
              <HelpTooltip
                titleKey='help.payouts.balance.title'
                descriptionKey='help.payouts.balance.description'
              />
            </p>
            <p className='mt-1 text-3xl font-semibold tracking-tight'>
              {filled ? '$12,450.75' : '$0.00'}
            </p>
          </div>
          <ActionButton href='/business/balances'>{labels.details}</ActionButton>
        </div>
        <div className='bg-muted mt-6 h-2 overflow-hidden rounded-full'>
          <div
            className='h-full rounded-full bg-lime-500 transition-all'
            style={{ width: filled ? '68%' : '0%' }}
          />
        </div>
        <div className='mt-5 space-y-4 text-sm'>
          <MetricRow
            color='bg-lime-500'
            label={labels.available}
            helpKey='available'
            value={filled ? '$12,450.75' : '—'}
          />
          <MetricRow
            color='bg-muted-foreground/20'
            label={labels.incoming}
            helpKey='incoming'
            value={filled ? '$6,299.65' : '$0.00'}
          />
        </div>
      </CardContent>
      {!filled && (
        <div className='bg-muted/40 text-muted-foreground border-t px-5 py-3 text-xs md:px-6'>
          <Icons.info className='mr-1 inline size-3.5 align-[-2px]' /> {labels.minimum} ($
          {minimumPayoutCents / 100})
        </div>
      )}
    </Card>
  );
}

function MetricRow({
  color,
  label,
  value,
  helpKey
}: {
  color: string;
  label: string;
  value: string;
  helpKey: 'available' | 'incoming';
}) {
  return (
    <div className='flex items-center justify-between gap-4'>
      <span className='flex items-center gap-2'>
        <span className={`size-3 rounded-full ${color}`} />
        {label}
        <HelpTooltip
          titleKey={`help.payouts.${helpKey}.title`}
          descriptionKey={`help.payouts.${helpKey}.description`}
        />
      </span>
      <span className='font-medium'>{value}</span>
    </div>
  );
}

function ScheduleCard({
  filled,
  labels,
  payoutFrequency,
  minimumPayoutCents
}: {
  filled: boolean;
  labels: PayoutLabels;
  payoutFrequency: PayoutFrequency;
  minimumPayoutCents: number;
}) {
  const frequencyLabel =
    payoutFrequency === 'weekly'
      ? labels.weekly
      : payoutFrequency === 'monthly'
        ? labels.monthly
        : labels.biMonthly;
  return (
    <Card className='py-0'>
      <CardHeader className='flex w-full flex-row flex-nowrap items-center justify-between gap-2 px-5 pt-5'>
        <CardTitle className='min-w-0 text-sm font-semibold'>{labels.schedule}</CardTitle>
        <ActionButton
          href='/settings?tab=payouts&from=payouts'
          icon={<Icons.settings className='size-3.5' />}
        >
          {filled ? labels.edit : labels.manage}
        </ActionButton>
      </CardHeader>
      <CardContent className='space-y-0 px-5 pb-5'>
        <ScheduleRow label='Minimum Payout' value={`$${minimumPayoutCents / 100}`} />
        <ScheduleRow
          label={labels.cycle}
          value={filled ? '1st July – 31st July' : '16th October – 31st October'}
        />
        <ScheduleRow label={labels.frequency} value={frequencyLabel} />
        <ScheduleRow label={labels.next} value={filled ? '11th August, 2026' : '—'} />
      </CardContent>
    </Card>
  );
}

function ScheduleRow({ label, value }: { label: string; value: string }) {
  return (
    <div className='flex items-center justify-between gap-4 border-t py-4 text-sm first:border-t-0 first:pt-0 last:pb-0'>
      <span className='text-muted-foreground'>{label}</span>
      <span className='text-right font-medium'>{value}</span>
    </div>
  );
}

function GrowthChart({ filled, labels }: { filled: boolean; labels: PayoutLabels }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{labels.chart}</CardTitle>
        <p className='text-muted-foreground text-sm'>{labels.chartDescription}</p>
      </CardHeader>
      <CardContent>
        <div className='relative h-64 pt-2'>
          <div className='absolute inset-0 flex flex-col justify-between pb-7 pt-2'>
            {[400, 300, 200, 100, 0].map((value) => (
              <div
                key={value}
                className='flex items-center gap-3 text-[11px] text-muted-foreground/70'
              >
                <span className='w-8 text-right'>${value}K</span>
                <span className='h-px flex-1 bg-border/70' />
              </div>
            ))}
          </div>
          <div className='absolute inset-x-12 bottom-7 top-4 flex items-end justify-between gap-3'>
            {chartValues.map((value, index) => (
              <div key={chartMonths[index]} className='flex h-full flex-1 items-end justify-center'>
                <div
                  className={`w-full max-w-20 rounded-t-lg bg-lime-500/40 ${filled ? '' : 'opacity-20'}`}
                  style={{ height: `${filled ? value : 0}%` }}
                />
              </div>
            ))}
          </div>
          <div className='absolute inset-x-12 bottom-0 flex justify-between text-[11px] text-muted-foreground/70'>
            {chartMonths.map((month) => (
              <span key={month}>{month}</span>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function BankAccounts({ filled, labels }: { filled: boolean; labels: PayoutLabels }) {
  return (
    <Card>
      <CardHeader className='flex-row items-center justify-between'>
        <CardTitle>
          {labels.banks}{' '}
          <HelpTooltip
            titleKey='help.payouts.banks.title'
            descriptionKey='help.payouts.banks.description'
          />
        </CardTitle>
        <ActionButton>{filled ? labels.add : labels.manage}</ActionButton>
      </CardHeader>
      <CardContent className='space-y-4'>
        <BankGroup title={labels.active}>
          <BankAccount
            name={filled ? 'Acme Labs Inc.' : 'Ulaş Eren Bayraktar'}
            digits={filled ? '6789' : undefined}
            status='Active'
          />
        </BankGroup>
        {filled ? (
          <BankGroup title={labels.other}>
            <BankAccount name='Acme Labs Pvt Ltd' digits='4321' status='Under review' />
            <BankAccount name='Acme Labs UK Ltd' digits='9876' status='Verified' />
          </BankGroup>
        ) : (
          <EmptyBankAccounts labels={labels} />
        )}
      </CardContent>
    </Card>
  );
}

function BankGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <div className='bg-muted/50 border-b px-4 py-3 text-xs font-semibold uppercase tracking-wide'>
        {title}
      </div>
      <div className='divide-y'>{children}</div>
    </div>
  );
}

function BankAccount({ name, digits, status }: { name: string; digits?: string; status: string }) {
  return (
    <div className='flex items-center gap-3 px-4 py-3'>
      <span className='bg-muted flex size-8 items-center justify-center rounded-md'>
        <Icons.billing className='size-4' />
      </span>
      <span className='min-w-0 flex-1 text-sm font-medium'>
        {name}
        {digits && <span className='text-muted-foreground block text-xs'>••{digits}</span>}
      </span>
      <Badge variant='outline' className='border-emerald-300 text-emerald-700'>
        {status}
      </Badge>
    </div>
  );
}

function EmptyBankAccounts({ labels }: { labels: PayoutLabels }) {
  return (
    <div className='px-4 py-8 text-center'>
      <p className='text-sm font-medium'>{labels.addAnother}</p>
      <p className='text-muted-foreground mt-2 text-xs leading-5'>{labels.addDescription}</p>
      <span className='mt-4 inline-flex rounded-md bg-foreground px-3 py-2 text-xs font-medium text-background'>
        {labels.addBank}
      </span>
    </div>
  );
}

function PayoutHistory({ filled, labels }: { filled: boolean; labels: PayoutLabels }) {
  return (
    <Card>
      <CardHeader className='flex-row items-center justify-between'>
        <CardTitle>{labels.history}</CardTitle>
        <div className='flex gap-2'>
          <span className='bg-muted rounded-md px-3 py-2 text-xs font-medium'>{labels.report}</span>
          <span className='bg-muted rounded-md px-3 py-2 text-xs font-medium'>
            <Icons.settings className='mr-1 inline size-3.5' /> {labels.columns}
          </span>
        </div>
      </CardHeader>
      <CardContent>
        {filled ? (
          <div className='overflow-x-auto'>
            <table className='w-full min-w-[720px] text-left text-sm'>
              <thead>
                <tr className='bg-muted/50 text-muted-foreground border-y text-xs'>
                  <th className='px-4 py-3 font-medium'>Name</th>
                  <th className='px-4 py-3 font-medium'>{labels.amount}</th>
                  <th className='px-4 py-3 font-medium'>{labels.status}</th>
                  <th className='px-4 py-3 font-medium'>{labels.fees}</th>
                  <th className='px-4 py-3 font-medium'>{labels.method}</th>
                  <th className='px-4 py-3 font-medium'>{labels.created}</th>
                </tr>
              </thead>
              <tbody>
                <tr className='border-b last:border-0'>
                  <td className='px-4 py-4'>Acme Labs Inc.</td>
                  <td className='px-4 py-4'>$14,600.00</td>
                  <td className='px-4 py-4'>
                    <Badge variant='outline' className='border-amber-300 text-amber-700'>
                      {labels.inProgress}
                    </Badge>
                  </td>
                  <td className='px-4 py-4'>$438.00</td>
                  <td className='px-4 py-4'>{labels.bankTransfer}</td>
                  <td className='px-4 py-4'>30 Jun, 9:30 pm</td>
                </tr>
              </tbody>
            </table>
          </div>
        ) : (
          <div className='flex min-h-44 flex-col items-center justify-center text-center'>
            <p className='text-muted-foreground text-sm font-medium'>{labels.noPayouts}</p>
            <p className='text-muted-foreground/70 mt-2 max-w-sm text-sm'>
              {labels.noPayoutsDescription}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
