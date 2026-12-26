import { Layers } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../components/layout/PageHeader';
import { Card } from '../components/ui/Card';
import { EmptyState } from '../components/feedback/EmptyState';
import { Button } from '../components/ui/Button';

export function PlaceholderPage({ title, description, phase = 'Next UI Step' }) {
  return (
    <div className="space-y-6">
      <PageHeader
        breadcrumbs={[{ label: 'LoanSphere', to: '/' }, { label: title }]}
        title={title}
        subtitle={description}
      />

      <Card padding className="py-12">
        <EmptyState
          icon={Layers}
          title={`${title} is ready for implementation`}
          description={`Navigation, route wiring, and shared layout components are active. This page is scheduled for ${phase} in our incremental build plan.`}
          action={
            <Link to="/">
              <Button variant="outline">Back to Admin Dashboard</Button>
            </Link>
          }
        />
      </Card>
    </div>
  );
}
