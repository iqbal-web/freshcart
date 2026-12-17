import { Chip, EmptyState, useThemeColors } from '@freshcart/ui';
import { useRouter } from 'expo-router';
import { Clock, CloudOff, Search } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { HomeSkeleton } from './HomeSkeleton';
import { SectionHeader } from './SectionHeader';

import { ProductGrid } from '@/features/catalog/components/ProductGrid';
import { ProductRail } from '@/features/catalog/components/ProductRail';
import {
  useBuyAgain,
  useCategories,
  useDeals,
  usePopular,
} from '@/features/catalog/hooks/useCatalog';
import { TabScreen } from '@/features/navigation/components/TabScreen';

/**
 * Home tab (FC-15, US-01): delivery promise, search entry, category chips, deals and buy-again
 * rails, popular grid. Skeletons show on first load only; afterwards cached data renders at once
 * and refreshes in the background.
 */
export function HomeScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const palette = useThemeColors();
  const categories = useCategories();
  const deals = useDeals();
  const popular = usePopular();
  const buyAgain = useBuyAgain();

  const queries = [categories, deals, popular];
  const isFirstLoad = queries.some((q) => q.isPending && q.fetchStatus !== 'idle');
  const hasFailed = queries.some((q) => q.isError && q.data === undefined);

  return (
    <TabScreen>
      {/* Delivery promise. The address picker joins with saved addresses at checkout. */}
      <View className="flex-row items-center gap-3 rounded-xl bg-surface-soft px-4 py-3">
        <Clock size={20} color={palette.brand} accessibilityElementsHidden />
        <View accessible className="flex-1">
          <Text className="font-sans text-label text-ink">{t('home.deliveryTime')}</Text>
          <Text className="font-sans text-caption text-ink-muted">{t('home.deliveryFrom')}</Text>
        </View>
      </View>

      <Pressable
        accessibilityRole="search"
        accessibilityLabel={t('common.searchProducts')}
        accessibilityHint={t('home.searchHint')}
        onPress={() => router.navigate('/search')}
        className="min-h-touch flex-row items-center gap-3 rounded-xl border border-line bg-surface px-4"
      >
        <Search size={20} color={palette['ink-muted']} />
        <Text className="font-sans text-body text-ink-muted">{t('common.searchPlaceholder')}</Text>
      </Pressable>

      {hasFailed ? (
        <EmptyState
          icon={CloudOff}
          title={t('home.loadError')}
          body={t('common.checkConnection')}
          action={{
            label: t('common.tryAgain'),
            onPress: () => queries.forEach((q) => void q.refetch()),
          }}
        />
      ) : isFirstLoad ? (
        <HomeSkeleton />
      ) : (
        <>
          {categories.data?.length ? (
            <ScrollView
              horizontal
              accessibilityLabel={t('common.categories')}
              showsHorizontalScrollIndicator={false}
              className="-mx-gutter"
              contentContainerClassName="gap-2 px-gutter"
            >
              {categories.data.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  selected={false}
                  onPress={() =>
                    router.navigate({ pathname: '/search', params: { category: c.slug } })
                  }
                />
              ))}
            </ScrollView>
          ) : null}

          {deals.data?.length ? (
            <View className="gap-3">
              <SectionHeader
                title={t('home.deals')}
                note={t('home.offers', { count: deals.data.length })}
              />
              <ProductRail label={t('home.deals')} products={deals.data} />
            </View>
          ) : null}

          {buyAgain.data?.length ? (
            <View className="gap-3">
              <SectionHeader title={t('home.buyAgain')} note={t('home.buyAgainNote')} />
              <ProductRail label={t('home.buyAgain')} products={buyAgain.data} />
            </View>
          ) : null}

          {popular.data?.length ? (
            <View className="gap-3">
              <SectionHeader title={t('home.popular')} />
              <ProductGrid products={popular.data} />
            </View>
          ) : null}
        </>
      )}
    </TabScreen>
  );
}
