import { Stack } from 'expo-router';
import { useTranslation } from 'react-i18next';

import { EditProfileScreen } from '@/features/account/components/EditProfileScreen';
import { pushedScreenOptions } from '@/lib/navigation';

/** Edit profile, pushed inside the Account tab, so it has a back button (ADR-045). */
export default function EditProfileRoute() {
  const { t } = useTranslation();
  return (
    <>
      <Stack.Screen options={{ ...pushedScreenOptions, title: t('account.editProfile') }} />
      <EditProfileScreen />
    </>
  );
}
