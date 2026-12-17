import { AuthFlowError, type AuthErrorCode, sendSignUpCode } from '@freshcart/api';
import { SignUpForm, type SignUpFormInput } from '@freshcart/types';
import { Button, Checkbox, TextField } from '@freshcart/ui';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';

import { authErrorMessage } from '../messages';
import { useAuthStore } from '../store';

import { AuthScreen } from './AuthScreen';
import { SocialButtons } from './SocialButtons';

import { supabase } from '@/lib/supabase';

/**
 * Create account (US-A2): name, email, optional phone, terms. Errors show inline on submit and
 * focus moves to the first invalid field.
 */
export function SignUpScreen() {
  const router = useRouter();
  // Prefilled when sign in found no account for this email.
  const { email: emailParam } = useLocalSearchParams<{ email?: string }>();
  const startVerification = useAuthStore((s) => s.startVerification);
  const [failure, setFailure] = useState<AuthErrorCode | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormInput, unknown, SignUpForm>({
    resolver: zodResolver(SignUpForm),
    // Errors appear on submit, then update as the user fixes them.
    mode: 'onSubmit',
    reValidateMode: 'onChange',
    shouldFocusError: true,
    defaultValues: { fullName: '', email: emailParam ?? '', phone: '', acceptTerms: false },
  });

  const onSubmit = handleSubmit(async (form) => {
    setFailure(null);
    try {
      await sendSignUpCode(supabase, form);
      startVerification({ email: form.email, mode: 'signUp', fullName: form.fullName });
      router.push('/verify');
    } catch (e) {
      setFailure(e instanceof AuthFlowError ? e.code : 'unknown');
    }
  });

  return (
    <AuthScreen
      title="Create account"
      subtitle="Save your addresses, track orders and keep a wishlist."
    >
      <View className="gap-4">
        <Controller
          control={control}
          name="fullName"
          render={({ field }) => (
            <TextField
              ref={field.ref}
              label="Full name"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.fullName?.message}
              autoComplete="name"
              textContentType="name"
              autoCapitalize="words"
              returnKeyType="next"
            />
          )}
        />
        <Controller
          control={control}
          name="email"
          render={({ field }) => (
            <TextField
              ref={field.ref}
              label="Email"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.email?.message}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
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
              label="Phone (optional, for the rider)"
              value={field.value ?? ''}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              error={errors.phone?.message}
              placeholder="+880 1711-000000"
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
            />
          )}
        />
        <Controller
          control={control}
          name="acceptTerms"
          render={({ field }) => (
            <Checkbox
              label="I agree to the Terms of Service and Privacy Policy"
              checked={field.value}
              onChange={field.onChange}
              icon={Check}
              error={errors.acceptTerms?.message}
            />
          )}
        />
      </View>

      {failure ? (
        <Text accessibilityLiveRegion="polite" className="font-sans text-body text-danger">
          {authErrorMessage(failure)}
        </Text>
      ) : null}

      <Button
        label="Create account"
        size="lg"
        fullWidth
        loading={isSubmitting}
        onPress={() => void onSubmit()}
      />

      <SocialButtons />

      <View className="flex-row flex-wrap items-center justify-center">
        <Text className="font-sans text-body text-ink-muted">Already have an account?</Text>
        <Button label="Sign in" variant="ghost" onPress={() => router.replace('/sign-in')} />
      </View>
    </AuthScreen>
  );
}
