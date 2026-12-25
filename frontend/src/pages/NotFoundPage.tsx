import { SearchX } from 'lucide-react';
import { ButtonLink } from '../components/Button';
import { Card } from '../components/Card';
import { EmptyState } from '../components/EmptyState';
import { PageHeader } from '../components/PageHeader';

export function NotFoundPage() {
  return (
    <>
      <PageHeader title="Page not found" />
      <Card>
        <EmptyState
          icon={SearchX}
          title="We can't find that page"
          description="The link may be old or mistyped."
          action={
            <ButtonLink variant="primary" to="/">
              Back to home
            </ButtonLink>
          }
        />
      </Card>
    </>
  );
}
