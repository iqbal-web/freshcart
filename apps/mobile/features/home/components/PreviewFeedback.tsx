import { EmptyState, ListRow, QuantityStepper, Skeleton, Toast, Button } from '@freshcart/ui';
import {
  Bell,
  ChevronRight,
  MapPin,
  Minus,
  Plus,
  ShoppingBasket,
  Trash2,
} from 'lucide-react-native';
import { useState } from 'react';
import { Switch, Text, View } from 'react-native';

/** Design-system preview, part 2: stepper, rows, skeleton, empty state, toast (FC-07 batch B). */
export function PreviewFeedback() {
  const [qty, setQty] = useState(2);
  const [isNotifying, setIsNotifying] = useState(true);
  const [toast, setToast] = useState<string | null>(null);

  const changeQty = (next: number) => {
    if (next === 0) {
      setToast('Bananas removed');
      return;
    }
    setQty(next);
  };

  return (
    <View className="gap-6">
      <View className="gap-3">
        <Text className="font-sans text-headline text-ink">Quantity stepper (max 5)</Text>
        <QuantityStepper
          value={qty}
          max={5}
          onChange={changeQty}
          icons={{ increase: Plus, decrease: Minus, remove: Trash2 }}
          labels={{
            increase: 'Add one more Bananas',
            decrease: 'Remove one Bananas',
            remove: 'Remove Bananas from cart',
            value: (n) => `${n} Bananas in cart`,
          }}
        />
      </View>

      <View className="gap-1 overflow-hidden rounded-xl border border-line">
        <ListRow
          title="Addresses"
          meta="2 saved"
          icon={MapPin}
          chevron={ChevronRight}
          onPress={() => setToast('Addresses')}
        />
        <ListRow
          title="Notifications"
          icon={Bell}
          right={
            <Switch
              value={isNotifying}
              onValueChange={setIsNotifying}
              accessibilityLabel="Notifications"
            />
          }
        />
      </View>

      <View className="gap-3">
        <Text className="font-sans text-headline text-ink">Skeleton</Text>
        <View className="flex-row gap-3">
          <Skeleton shape="circle" className="h-10 w-10" />
          <View className="flex-1 gap-2">
            <Skeleton shape="text" className="w-3/4" />
            <Skeleton shape="text" className="w-1/2" />
          </View>
        </View>
        <Skeleton className="aspect-video w-full" />
      </View>

      <View className="rounded-xl border border-line">
        <EmptyState
          icon={ShoppingBasket}
          title="Your cart is empty"
          body="Add something fresh to get started."
          action={{ label: 'Show a toast', onPress: () => setToast('Added to cart') }}
        />
      </View>

      <Button
        label="Show undo toast"
        variant="secondary"
        onPress={() => setToast('Bananas removed')}
      />

      {toast ? (
        <Toast
          message={toast}
          {...(toast === 'Bananas removed'
            ? { action: { label: 'Undo', onPress: () => setQty(1) } }
            : {})}
          onDismiss={() => setToast(null)}
        />
      ) : null}
    </View>
  );
}
