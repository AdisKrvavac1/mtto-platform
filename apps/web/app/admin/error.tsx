'use client';
import ErrorView from '@/components/site/ErrorView';

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <ErrorView error={error} reset={reset} area="cms" />;
}
