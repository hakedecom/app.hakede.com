import React from 'react';
import PageContainer from '@/components/layout/page-container';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardAction,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle
} from '@/components/ui/card';
import { currentUser } from '@clerk/nextjs/server';
import { getServerI18n } from '@/i18n/server';

export default async function OverViewLayout({ children }: { children: React.ReactNode }) {
  const [user, { t }] = await Promise.all([currentUser(), getServerI18n()]);
  const name = user?.firstName ?? user?.fullName;

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-4'>
        <div className='flex items-center justify-between'>
          <h2 className='text-2xl font-bold tracking-tight'>
            {t('pages.overview.welcomeBack')}
            {name ? ` ${name}` : ''}
          </h2>
        </div>

        <div className='*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs md:grid-cols-2 lg:grid-cols-4'>
          <Card className='@container/card'>
            <CardHeader>
              <CardDescription>{t('pages.overview.totalRevenue')}</CardDescription>
              <CardTitle className='text-2xl font-semibold tabular-nums @[250px]/card:text-3xl'>
                $1,250.00
              </CardTitle>
              <CardAction>
                <Badge variant='outline'>
                  <Icons.trendingUp />
                  +12.5%
                </Badge>
              </CardAction>
            </CardHeader>
            <CardFooter className='flex-col items-start gap-1.5 text-sm'>
              <div className='line-clamp-1 flex gap-2 font-medium'>
                {t('pages.overview.trendingUp')} <Icons.trendingUp className='size-4' />
              </div>
              <div className='text-muted-foreground'>
                {t('pages.overview.visitorsLastSixMonths')}
              </div>
            </CardFooter>
          </Card>

          <Card className='@container/card'>
            <CardHeader>
              <CardDescription>{t('pages.overview.newCustomers')}</CardDescription>
              <CardTitle className='text-2xl font-semibold tabular-nums @[250px]/card:text-3xl'>
                1,234
              </CardTitle>
              <CardAction>
                <Badge variant='outline'>
                  <Icons.trendingDown />
                  -20%
                </Badge>
              </CardAction>
            </CardHeader>
            <CardFooter className='flex-col items-start gap-1.5 text-sm'>
              <div className='line-clamp-1 flex gap-2 font-medium'>
                {t('pages.overview.downThisPeriod')} <Icons.trendingDown className='size-4' />
              </div>
              <div className='text-muted-foreground'>
                {t('pages.overview.acquisitionNeedsAttention')}
              </div>
            </CardFooter>
          </Card>

          <Card className='@container/card'>
            <CardHeader>
              <CardDescription>{t('pages.overview.activeAccounts')}</CardDescription>
              <CardTitle className='text-2xl font-semibold tabular-nums @[250px]/card:text-3xl'>
                45,678
              </CardTitle>
              <CardAction>
                <Badge variant='outline'>
                  <Icons.trendingUp />
                  +12.5%
                </Badge>
              </CardAction>
            </CardHeader>
            <CardFooter className='flex-col items-start gap-1.5 text-sm'>
              <div className='line-clamp-1 flex gap-2 font-medium'>
                {t('pages.overview.strongUserRetention')} <Icons.trendingUp className='size-4' />
              </div>
              <div className='text-muted-foreground'>
                {t('pages.overview.engagementExceedsTargets')}
              </div>
            </CardFooter>
          </Card>

          <Card className='@container/card'>
            <CardHeader>
              <CardDescription>{t('pages.overview.growthRate')}</CardDescription>
              <CardTitle className='text-2xl font-semibold tabular-nums @[250px]/card:text-3xl'>
                4.5%
              </CardTitle>
              <CardAction>
                <Badge variant='outline'>
                  <Icons.trendingUp />
                  +4.5%
                </Badge>
              </CardAction>
            </CardHeader>
            <CardFooter className='flex-col items-start gap-1.5 text-sm'>
              <div className='line-clamp-1 flex gap-2 font-medium'>
                {t('pages.overview.steadyPerformanceIncrease')}{' '}
                <Icons.trendingUp className='size-4' />
              </div>
              <div className='text-muted-foreground'>
                {t('pages.overview.meetsGrowthProjections')}
              </div>
            </CardFooter>
          </Card>
        </div>

        {children}
      </div>
    </PageContainer>
  );
}
