import { type Profile, ProfileForm, type ProfileFormInput } from '@freshcart/types';
import { Button, TextField } from '@freshcart/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { ScrollView, Text, View } from 'react-native';

import { useProfile, useUpdateProfile } from '../hooks/useProfile';

import { validationMessage } from '@/features/auth/messages';
import { useSession } from '@/features/auth/session';
import { showToast } from '@/features/feedback/toastStore';
import { NetworkBanner } from '@/features/network/components/NetworkBanner';

/**
 * Edit profile (FC-32, US-50), pushed from Account: name and phone with the sign-up rules, the
 * email shown but not editable (it is the sign-in identity). Saves, then goes back with a toast.
 * Waits for the profile, so the fields never start empty over a saved name.
 */
export function EditProfileScreen() {
  const profile = useProfile().data;
  return profile ? <ProfileFormView profile={profile} /> : null;
}

function ProfileFormView({ profile }: { profile: Profile }) {
  const { t } = useTranslation();
  const router = useRouter();
  const session = useSession();
  const email = session.status === 'signedIn' ? (session.session.user.email ?? '') : '';
  const save = useUpdateProfile();
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormInput, unknown, ProfileForm>({
    resolver: zodResolver(ProfileForm),
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: true,
    defaultValues: { fullName: profile.fullName ?? '', phone: profile.phone ?? '' },
  });

  const onSubmit = handleSubmit((form) => {
    save.mutate(form, {
      onSuccess: () => {
        showToast({ message: t('account.profileSaved') });
        router.back();
      },
    });
  });

  return (
    <View className="flex-1 bg-surface">
      <ScrollView
        contentInsetAdjustmentBehavior="automatic"
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="gap-4 px-gutter py-6"
      >
        <NetworkBanner />
        <Controller
          control={control}
          name="fullName"
          render={({ field }) => (
            <TextField
              ref={field.ref}
              label={t('auth.signUpScreen.fullName')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={validationMessage(errors.fullName?.message)}
              autoComplete="name"
              textContentType="name"
              autoCapitalize="words"
              returnKeyType="next"
            />
          )}
        />
        <Controller
          control={control}
          name="phone"
          render={({ field }) => (
            <TextField
              ref={field.ref}
              label={t('auth.signUpScreen.phone')}
              value={field.value ?? ''}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={validationMessage(errors.phone?.message)}
              placeholder="+880 1711-000000"
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
            />
          )}
        />
        <View className="gap-1">
          <Text className="font-sans text-caption text-ink-muted">{t('auth.email')}</Text>
          <Text className="font-sans text-body text-ink">{email}</Text>
          <Text className="font-sans text-caption text-ink-muted">{t('account.emailNote')}</Text>
        </View>
      </ScrollView>

      {/* Outside the scroll view, so it never covers the last field (docs/05 sticky footer). */}
      <View className="gap-2 border-t border-line bg-surface px-gutter py-3">
        {save.isError ? (
          <Text accessibilityLiveRegion="polite" className="font-sans text-body text-danger">
            {t('account.profileSaveFailed')}
          </Text>
        ) : null}
        <Button
          label={t('account.saveProfile')}
          size="lg"
          fullWidth
          loading={save.isPending}
          onPress={() => void onSubmit()}
        />
      </View>
    </View>
  );
}
