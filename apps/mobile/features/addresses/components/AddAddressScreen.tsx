import { AddressError } from '@freshcart/api';
import {
  type Address,
  AddressForm,
  type AddressFormInput,
  type Coordinates,
} from '@freshcart/types';
import {
  Button,
  Checkbox,
  Chip,
  iconSize,
  spacing,
  TextField,
  useThemeColors,
} from '@freshcart/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { Check, LocateFixed, MapPin } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import MapView, { type Region } from 'react-native-maps';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAddAddress, useDeleteAddress, useUpdateAddress } from '../hooks/useAddresses';
import { fromGeocode, pinOf, START_REGION } from '../logic/addresses';

import { validationMessage } from '@/features/auth/messages';
import { showToast } from '@/features/feedback/toastStore';
import { NetworkBanner } from '@/features/network/components/NetworkBanner';

/**
 * Add an address (FC-22). The map moves under a fixed pin, which is easier to aim than dragging
 * a small marker; "Use my location" jumps to the device's position. Where the map stops, the
 * street and city are filled in, unless the shopper has typed their own. The pin is optional:
 * the form alone makes a complete address, so screen reader users never need the map.
 *
 * With `address`, the same screen edits it (FC-32): the fields and pin start from it, "make
 * default" is left to the list, and Delete asks first. An address an order used is archived by
 * the server rather than changed, so the order keeps it (ADR-046).
 */
export function AddAddressScreen({ address }: { address?: Address } = {}) {
  const { t } = useTranslation();
  const router = useRouter();
  const palette = useThemeColors();
  const insets = useSafeAreaInsets();
  const add = useAddAddress();
  const update = useUpdateAddress();
  const remove = useDeleteAddress();
  const save = address ? update : add;
  const startPin: Coordinates | null =
    address?.lat != null && address.lng != null ? { lat: address.lat, lng: address.lng } : null;

  const map = useRef<MapView>(null);
  /** True once the shopper touched the map or asked for their location; the first region event is the map settling. */
  const following = useRef(false);
  const [pin, setPin] = useState<Coordinates | null>(startPin);
  const [locating, setLocating] = useState(false);
  const [locationNote, setLocationNote] = useState<string | null>(null);

  const { control, handleSubmit, setValue, getFieldState, formState } = useForm<
    AddressFormInput,
    unknown,
    AddressForm
  >({
    resolver: zodResolver(AddressForm),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: true,
    defaultValues: address
      ? {
          label: address.label,
          line1: address.line1,
          line2: address.line2 ?? '',
          city: address.city,
          makeDefault: false,
        }
      : {
          label: t('addresses.nameHome'),
          line1: '',
          line2: '',
          city: '',
          makeDefault: false,
        },
  });
  const { errors } = formState;

  async function fillFrom(region: Region) {
    try {
      const [place] = await Location.reverseGeocodeAsync({
        latitude: region.latitude,
        longitude: region.longitude,
      });
      if (!place) return;
      const found = fromGeocode(place);
      for (const field of ['line1', 'city'] as const) {
        const value = found[field];
        // Typing marks a field dirty; values filled in here do not, so the next pin may replace them.
        if (value && !getFieldState(field).isDirty) setValue(field, value);
      }
    } catch {
      // No geocoder or no network: the shopper types the address instead.
    }
  }

  function onRegionChangeComplete(region: Region) {
    if (!following.current) return;
    setPin(pinOf(region));
    void fillFrom(region);
  }

  async function locateMe() {
    setLocating(true);
    setLocationNote(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== Location.PermissionStatus.GRANTED) {
        setLocationNote(t('addresses.locationDenied'));
        return;
      }
      const { coords } = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      following.current = true;
      map.current?.animateToRegion({
        ...START_REGION,
        latitude: coords.latitude,
        longitude: coords.longitude,
      });
    } catch {
      setLocationNote(t('addresses.locationFailed'));
    } finally {
      setLocating(false);
    }
  }

  const onSubmit = handleSubmit(({ makeDefault, ...form }) => {
    const done = (message: string) => () => {
      showToast({ message });
      router.back();
    };
    if (address) {
      update.mutate(
        { id: address.id, edit: { ...form, pin } },
        { onSuccess: done(t('addresses.updatedToast')) },
      );
    } else {
      add.mutate({ ...form, makeDefault, pin }, { onSuccess: done(t('addresses.savedToast')) });
    }
  });

  function confirmDelete() {
    if (!address) return;
    Alert.alert(t('addresses.deleteTitle', { name: address.label }), t('addresses.deleteBody'), [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('addresses.delete'),
        style: 'destructive',
        onPress: () =>
          remove.mutate(address.id, {
            onSuccess: () => {
              showToast({ message: t('addresses.deletedToast') });
              router.back();
            },
          }),
      },
    ]);
  }

  const saveError = save.error
    ? save.error instanceof AddressError && save.error.code === 'invalid_address'
      ? t('addresses.invalid')
      : t('addresses.saveFailed')
    : remove.isError
      ? t('addresses.deleteFailed')
      : null;

  return (
    <View className="flex-1 bg-surface">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-4 pb-6"
      >
        <NetworkBanner className="px-gutter" />
        <View
          testID="address-map-area"
          className="aspect-video bg-surface-soft"
          onTouchStart={() => {
            following.current = true;
          }}
        >
          <MapView
            ref={map}
            testID="address-map"
            style={StyleSheet.absoluteFill}
            initialRegion={
              startPin
                ? { ...START_REGION, latitude: startPin.lat, longitude: startPin.lng }
                : START_REGION
            }
            onRegionChangeComplete={onRegionChangeComplete}
            showsUserLocation
            showsMyLocationButton={false}
            toolbarEnabled={false}
            accessibilityLabel={t('addresses.map')}
          />
          {/* The pin's tip marks the map centre, so it sits one icon height above it. */}
          <View
            pointerEvents="none"
            className="absolute inset-0 items-center justify-center"
            style={{ paddingBottom: iconSize.illustration }}
            importantForAccessibility="no-hide-descendants"
          >
            <MapPin
              size={iconSize.illustration}
              color={palette.brand}
              fill={palette.surface}
              strokeWidth={iconSize.strokeWidth}
            />
          </View>
        </View>

        <View className="gap-4 px-gutter">
          <View className="gap-2">
            <Button
              label={t('addresses.useMyLocation')}
              icon={LocateFixed}
              variant="secondary"
              loading={locating}
              onPress={() => void locateMe()}
              fullWidth
            />
            {locationNote ? (
              <Text
                accessibilityLiveRegion="polite"
                className="font-sans text-caption text-ink-muted"
              >
                {locationNote}
              </Text>
            ) : null}
          </View>

          <Controller
            control={control}
            name="label"
            render={({ field }) => (
              <View className="gap-2">
                <TextField
                  ref={field.ref}
                  label={t('addresses.name')}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  error={validationMessage(errors.label?.message)}
                  maxLength={30}
                  autoCapitalize="words"
                />
                <View className="flex-row gap-2">
                  {(['nameHome', 'nameWork'] as const).map((key) => (
                    <Chip
                      key={key}
                      label={t(`addresses.${key}`)}
                      selected={field.value === t(`addresses.${key}`)}
                      onPress={() => field.onChange(t(`addresses.${key}`))}
                    />
                  ))}
                </View>
              </View>
            )}
          />
          <Controller
            control={control}
            name="line1"
            render={({ field }) => (
              <TextField
                ref={field.ref}
                label={t('addresses.line1')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={validationMessage(errors.line1?.message)}
                maxLength={120}
                autoComplete="street-address"
                textContentType="streetAddressLine1"
              />
            )}
          />
          <Controller
            control={control}
            name="line2"
            render={({ field }) => (
              <TextField
                ref={field.ref}
                label={t('addresses.line2')}
                value={field.value ?? ''}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={validationMessage(errors.line2?.message)}
                maxLength={120}
                textContentType="streetAddressLine2"
              />
            )}
          />
          <Controller
            control={control}
            name="city"
            render={({ field }) => (
              <TextField
                ref={field.ref}
                label={t('addresses.city')}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
                error={validationMessage(errors.city?.message)}
                maxLength={60}
                autoComplete="postal-address-locality"
                textContentType="addressCity"
              />
            )}
          />
          {/* Editing leaves the default to the list's choice cards. */}
          {address ? null : (
            <Controller
              control={control}
              name="makeDefault"
              render={({ field }) => (
                <Checkbox
                  label={t('addresses.makeDefault')}
                  checked={field.value}
                  onChange={field.onChange}
                  icon={Check}
                />
              )}
            />
          )}
        </View>
      </ScrollView>

      {/* Outside the scroll view, so it never covers the last field (docs/05 sticky footer). */}
      <View
        className="gap-2 border-t border-line bg-surface px-gutter pt-3"
        style={{ paddingBottom: insets.bottom + spacing[3] }}
      >
        {saveError ? (
          <Text accessibilityLiveRegion="polite" className="font-sans text-body text-danger">
            {saveError}
          </Text>
        ) : null}
        <Button
          label={t('addresses.save')}
          size="lg"
          fullWidth
          loading={save.isPending}
          onPress={() => void onSubmit()}
        />
        {address ? (
          <Button
            label={t('addresses.delete')}
            variant="ghost"
            fullWidth
            loading={remove.isPending}
            onPress={confirmDelete}
          />
        ) : null}
      </View>
    </View>
  );
}
