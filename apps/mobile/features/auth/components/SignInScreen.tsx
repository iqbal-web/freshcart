import { AuthFlowError, type AuthErrorCode, sendSignInCode } from '@freshcart/api';
import { Email, EmailForm, type EmailFormInput } from '@freshcart/types';
import { Button, TextField } from '@freshcart/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { authErrorMessage } from '../messages';
import { useAuthStore } from '../store';

import { AuthScreen } from './AuthScreen';
import { SocialButtons } from './SocialButtons';

import { supabase } from '@/lib/supabase';

/** Sign in (US-A3): email, then a 6-digit code. Send code stays disabled until valid. */
export function SignInScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const startVerification = useAuthStore((s) => s.startVerification);
  const [failure, setFailure] = useState<AuthErrorCode | null>(null);
  const {
    control,
    handleSubmit,
    getValues,
    formState: { isValid, isSubmitting },
  } = useForm<EmailFormInput, unknown, EmailForm>({
    resolver: zodResolver(EmailForm),
    mode: 'onChange',
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setFailure(null);
    try {
      await sendSignInCode(supabase, email);
      startVerification({ email, mode: 'signIn' });
      router.push('/verify');
    } catch (e) {
      setFailure(e instanceof AuthFlowError ? e.code : 'unknown');
    }
  });

  return (
    <AuthScreen title={t('auth.signIn')} subtitle={t('auth.signInScreen.subtitle')}>
      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <TextField
            ref={field.ref}
            label={t('auth.email')}
            value={field.value}
            onChangeText={(v) => {
              setFailure(null);
              field.onChange(v);
            }}
            onBlur={field.onBlur}
            placeholder={t('auth.emailPlaceholder')}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="send"
            onSubmitEditing={() => void onSubmit()}
          />
        )}
      />

      {failure ? (
        <View className="gap-1">
          <Text accessibilityLiveRegion="polite" className="font-sans text-body text-danger">
            {authErrorMessage(failure)}
          </Text>
          {failure === 'rate_limited' ? (
            // A code sent earlier still works for an hour, even while sending is limited.
            <Button
              label={t('auth.signInScreen.haveCode')}
              variant="ghost"
              onPress={() => {
                const email = Email.safeParse(getValues('email')).data ?? getValues('email');
                startVerification({ email, mode: 'signIn' });
                router.push('/verify');
              }}
            />
          ) : null}
          {failure === 'no_account' ? (
            <Button
              label={t('auth.signInScreen.createWithEmail')}
              variant="ghost"
              onPress={() =>
                router.replace({ pathname: '/sign-up', params: { email: getValues('email') } })
              }
            />
          ) : null}
        </View>
      ) : null}

      <Button
        label={t('auth.signInScreen.sendCode')}
        size="lg"
        fullWidth
        disabled={!isValid}
        loading={isSubmitting}
        onPress={() => void onSubmit()}
      />

      <SocialButtons />

      <View className="flex-row flex-wrap items-center justify-center">
        <Text className="font-sans text-body text-ink-muted">{t('auth.signInScreen.newHere')}</Text>
        <Button
          label={t('auth.createAccount')}
          variant="ghost"
          onPress={() => router.replace('/sign-up')}
        />
      </View>
    </AuthScreen>
  );
}
