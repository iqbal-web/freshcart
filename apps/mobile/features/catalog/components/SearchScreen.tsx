import { Chip, EmptyState, SearchField, sizes, spacing, useThemeColors } from '@freshcart/ui';
import { FlashList } from '@shopify/flash-list';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CloudOff, Search, SearchX, X } from 'lucide-react-native';
import { useEffect, useEffectEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { useCategories, useProducts } from '../hooks/useCatalog';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  parseSearchParams,
  resultCount,
  type SearchFilter,
  type SearchParams,
  SORT_OPTIONS,
} from '../logic/searchParams';

import { CardSkeleton } from './CardSkeleton';
import { CatalogCard } from './CatalogCard';

import { NetworkBanner } from '@/features/network/components/NetworkBanner';

/** US-02: the query runs once typing has paused this long. */
export const SEARCH_DEBOUNCE_MS = 200;
const SEARCH_ICONS = { search: Search, clear: X };
/** Half the grid gap on each inner edge, so both columns keep the same width. */
const HALF_GAP = spacing[3] / 2;

/**
 * Search tab (FC-16, US-02): debounced prefix search, category and sort chips, a 2-column
 * FlashList that loads 24 more near the end. Filters live in the route params, so the back
 * button and Home's category chips restore them.
 */
export function SearchScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const palette = useThemeColors();
  const filter = parseSearchParams(useLocalSearchParams<SearchParams>());
  const setFilter = (next: Partial<SearchFilter>) => router.setParams(next);

  const [text, setText] = useState(filter.q);
  const settled = useDebouncedValue(text.trim(), SEARCH_DEBOUNCE_MS);
  // Runs when the typed text settles, never when the route's q changes from elsewhere (a
  // suggestion chip clearing it): the stale text must not write the old query back.
  const pushQuery = useEffectEvent((q: string) => {
    if (q !== filter.q) router.setParams({ q });
  });
  useEffect(() => pushQuery(settled), [settled]);

  const categories = useCategories();
  const products = useProducts(filter);
  const items = products.data?.pages.flatMap((p) => p.items) ?? [];
  const total = products.data?.pages[0]?.total ?? null;

  const header = (
    <View className="gap-4 pb-4">
      <NetworkBanner />
      <SearchField
        label={t('common.searchProducts')}
        clearLabel={t('search.clear')}
        placeholder={t('common.searchPlaceholder')}
        icons={SEARCH_ICONS}
        value={text}
        onChangeText={setText}
        maxLength={60}
      />
      <ScrollView
        horizontal
        accessibilityLabel={t('common.categories')}
        showsHorizontalScrollIndicator={false}
        className="-mx-gutter"
        contentContainerClassName="gap-2 px-gutter"
      >
        <Chip
          label={t('search.all')}
          selected={filter.category === 'all'}
          onPress={() => setFilter({ category: 'all' })}
        />
        {categories.data?.map((c) => (
          <Chip
            key={c.id}
            label={c.name}
            selected={filter.category === c.slug}
            onPress={() => setFilter({ category: c.slug })}
          />
        ))}
      </ScrollView>
      <View accessibilityLabel={t('search.sort')} className="flex-row flex-wrap gap-2">
        {SORT_OPTIONS.map((o) => (
          <Chip
            key={o.value}
            label={t(o.labelKey)}
            selected={filter.sort === o.value}
            onPress={() => setFilter({ sort: o.value })}
          />
        ))}
      </View>
      {total !== null && items.length > 0 ? (
        <Text accessibilityLiveRegion="polite" className="font-sans text-caption text-ink-muted">
          {resultCount(total)}
        </Text>
      ) : null}
    </View>
  );

  const suggestions = (categories.data ?? []).filter((c) => c.slug !== filter.category).slice(0, 3);
  const empty = products.isPending ? (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={t('search.loading')}
      className="flex-row gap-3"
    >
      <CardSkeleton className="flex-1" />
      <CardSkeleton className="flex-1" />
    </View>
  ) : products.isError ? (
    <EmptyState
      icon={CloudOff}
      title={t('search.loadError')}
      body={t('common.checkConnection')}
      action={{ label: t('common.tryAgain'), onPress: () => void products.refetch() }}
    />
  ) : (
    <View className="gap-4">
      <EmptyState
        icon={SearchX}
        title={filter.q ? t('search.noMatches', { query: filter.q }) : t('search.nothingHere')}
        body={t('search.tryCategories')}
      />
      <View className="flex-row flex-wrap justify-center gap-2">
        {suggestions.map((c) => (
          <Chip
            key={c.id}
            label={c.name}
            selected={false}
            onPress={() => {
              setText('');
              setFilter({ q: '', category: c.slug });
            }}
          />
        ))}
      </View>
    </View>
  );

  return (
    <FlashList
      data={items}
      numColumns={2}
      keyExtractor={(p) => p.id}
      renderItem={({ item, index }) => (
        <View
          className="flex-1 pb-3"
          style={index % 2 === 0 ? { paddingRight: HALF_GAP } : { paddingLeft: HALF_GAP }}
        >
          <CatalogCard product={item} layout="grid" />
        </View>
      )}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ListFooterComponent={
        products.isFetchingNextPage ? (
          <ActivityIndicator
            accessibilityLabel={t('search.loadingMore')}
            color={palette.brand}
            className="py-4"
          />
        ) : null
      }
      onEndReached={() => {
        if (products.hasNextPage && !products.isFetchingNextPage) void products.fetchNextPage();
      }}
      onEndReachedThreshold={0.5}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      // Lets the iOS large title collapse as the results scroll (docs/05 §3).
      contentInsetAdjustmentBehavior="automatic"
      // FlashList is not a NativeWind component, so it takes token values as styles.
      style={{ flex: 1, backgroundColor: palette.surface }}
      contentContainerStyle={{ paddingHorizontal: sizes.gutter, paddingVertical: spacing[6] }}
    />
  );
}
