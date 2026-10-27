import { InfoButton } from '@/components/ui/info-button';
import type { InfobarContent } from '@/components/ui/infobar';
import { cn } from '@/lib/utils';

interface HeadingProps {
  title: string;
  description: string;
  infoContent?: InfobarContent;
  titleClassName?: string;
}

export function Heading({ title, description, infoContent, titleClassName }: HeadingProps) {
  return (
    <div>
      <div className='flex items-center gap-2'>
        <h2 className={cn('text-3xl font-bold tracking-tight', titleClassName)}>{title}</h2>
        {infoContent && (
          <div className='pt-1'>
            <InfoButton content={infoContent} />
          </div>
        )}
      </div>
      <p className='text-muted-foreground text-sm'>{description}</p>
    </div>
  );
}
