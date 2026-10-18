import { AreaGraph } from '@/features/overview/components/area-graph';
import { BarGraph } from '@/features/overview/components/bar-graph';
import { PieGraph } from '@/features/overview/components/pie-graph';
import { RecentSales } from '@/features/overview/components/recent-sales';

export default function OverviewPage() {
  return (
    <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7'>
      <div className='col-span-4'>
        <AreaGraph />
      </div>
      <div className='col-span-4 md:col-span-3'>
        <RecentSales />
      </div>
      <div className='col-span-4'>
        <BarGraph />
      </div>
      <div className='col-span-4 min-h-0 md:col-span-3'>
        <PieGraph />
      </div>
    </div>
  );
}
