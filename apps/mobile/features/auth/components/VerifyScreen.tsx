import { AuthFlowError, type AuthErrorCode, sendSignInCode, verifyEmailCode } from '@freshcart/api';
import { Button, OTP_LENGTH, OtpInput, type OtpInputHandle } from '@freshcart/ui';
import { Redirect, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Text, View } from 'react-native';

import { authErrorMessage, RESEND_SECONDS, welcomeMessage } from '../messages';
import { useAuthStore } from '../store';
import { useCountdown } from '../useCountdown';

import { AuthScreen } from './AuthScreen';

import { showToast } from '@/features/feedback/toastStore';
import { supabase } from '@/lib/supabase';

/**
 * Verify (US-A4): six boxes, auto-submit on the sixth digit, wrong code clears the boxes,
 * resend after 30 s, "Use a different email" goes back. On success the auth gate takes the user
 * back to where they started, or Home (US-A5).
 */
export function VerifyScreen() {
  const { t } = useTranslation();
  const router = useRouter();
  const pending = useAuthStore((s) => s.pending);
  const otp = useRef<OtpInputHandle>(null);
  const [code, setCode] = useState('');
  const [failure, setFailure] = useState<AuthErrorCode | null>(null);
  const [verifying, setVerifying] = useState(false);
  const { remaining, restart } = useCountdown(RESEND_SECONDS);

  // Opened without a pending email (e.g. after an app restart): start again.
  if (!pending) return <Redirect href="/sign-in" />;

  const verify = async (token: string) => {
    if (verifying) return;
    setVerifying(true);
    setFailure(null);
    try {
      await verifyEmailCode(supabase, pending.email, token);
      // New accounts are greeted by name (US-A5); the gate now leaves the auth screens.
      if (pending.mode === 'signUp') showToast({ message: welcomeMessage(pending.fullName) });
    } catch (e) {
      setCode('');
      setFailure(e instanceof AuthFlowError ? e.code : 'unknown');
      otp.current?.focus();
    } finally {
      setVerifying(false);
    }
  };

  const resend = async () => {
    setFailure(null);
    try {
      // The account exists after the first code (sign up creates it), so both modes resend as
      // a sign-in code.
      await sendSignInCode(supabase, pending.email);
      restart();
      showToast({ message: t('auth.verify.resent') });
    } catch (e) {
      setFailure(e instanceof AuthFlowError ? e.code : 'unknown');
    }
  };

  return (
    <AuthScreen
      title={t('auth.verify.title')}
      subtitle={t('auth.verify.subtitle', { email: pending.email })}
    >
      <OtpInput
        ref={otp}
        label={t('auth.verify.codeLabel')}
        value={code}
        onChange={(next) => {
          setFailure(null);
          setCode(next);
        }}
        onComplete={(token) => void verify(token)}
        error={failure ? authErrorMessage(failure) : undefined}
        disabled={verifying}
        autoFocus
      />

      <Button
        label={t('auth.verify.submit')}
        size="lg"
        fullWidth
        disabled={code.length < OTP_LENGTH}
        loading={verifying}
        onPress={() => void verify(code)}
      />

      <View className="items-center gap-1">
        {remaining > 0 ? (
          <Text className="min-h-touch py-3 font-sans text-body text-ink-muted">
            {t('auth.verify.resendIn', { count: remaining })}
          </Text>
        ) : (
          <Button label={t('auth.verify.resend')} variant="ghost" onPress={() => void resend()} />
        )}
        <Button
          label={t('auth.verify.differentEmail')}
          variant="ghost"
          onPress={() => router.back()}
        />
      </View>
    </AuthScreen>
  );
}
