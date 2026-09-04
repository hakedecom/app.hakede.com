export default function Loading() {
  return (
    <main
      className='bg-background fixed inset-0 z-50 flex min-h-screen items-center justify-center px-6'
      aria-busy='true'
      aria-label='Loading dashboard'
    >
      <div className='w-full max-w-56 overflow-hidden rounded-full bg-muted p-px'>
        <div className='bg-primary h-1 w-2/5 animate-pulse rounded-full' />
      </div>
    </main>
  );
}
