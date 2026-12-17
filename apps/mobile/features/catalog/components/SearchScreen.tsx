import { EmptyState } from '@freshcart/ui';
import { Search } from 'lucide-react-native';

import { TabScreen } from '@/features/navigation/components/TabScreen';

/** Search tab. Placeholder until product search lands (FC-16). */
export function SearchScreen() {
  return (
    <TabScreen>
      <EmptyState
        icon={Search}
        title="Search is coming soon"
        body="You'll find products by name, category and price here."
      />
    </TabScreen>
  );
}
