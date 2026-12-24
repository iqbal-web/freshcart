/**
 * Order status pushes on the device (FC-28, ADR-040, ADR-041): the Android channel, the
 * permission, the Expo push token and the link a tapped push opens. The only file that talks to
 * expo-notifications, so the rest of the app reads plain values.
 */
import { isRunningInExpoGo } from 'expo';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import i18n from '@/lib/i18n';

/** Must match `channelId` in the notify Edge Function. */
export const ORDERS_CHANNEL = 'orders';

/** `undetermined`: never asked, so asking shows the system prompt. `denied`: only Settings can change it. */
export type PushPermission = 'granted' | 'undetermined' | 'denied';

/**
 * Whether this build can use push at all: a phone, and not Expo Go on Android, which has had no
 * remote pushes since SDK 53 and throws when they are touched (a development build has them).
 * Read on each call, so tests can switch platform.
 */
function supported(): boolean {
  if (Platform.OS === 'ios') return true;
  return Platform.OS === 'android' && !isRunningInExpoGo();
}

/** Pushes that arrive while the app is open show as a banner too. Call once, at start-up. */
export function configureNotifications(): void {
  if (!supported()) return;
  Notifications.setNotificationHandler({
    handleNotification: () =>
      Promise.resolve({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
  });
}

/**
 * Android only. Must exist before the permission prompt (Android 13 shows none without a
 * channel) and before the token is read.
 */
async function ensureOrdersChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(ORDERS_CHANNEL, {
    name: i18n.t('notifications.channel'),
    importance: Notifications.AndroidImportance.HIGH,
  });
}

function toPermission(status: Notifications.NotificationPermissionsStatus): PushPermission {
  const provisional = status.ios?.status === Notifications.IosAuthorizationStatus.PROVISIONAL;
  if (status.granted || provisional) return 'granted';
  return status.status === 'undetermined' && status.canAskAgain ? 'undetermined' : 'denied';
}

export async function getPushPermission(): Promise<PushPermission> {
  if (!supported()) return 'denied';
  return toPermission(await Notifications.getPermissionsAsync());
}

/** Shows the system prompt when it still can; otherwise returns the current answer. */
export async function requestPushPermission(): Promise<PushPermission> {
  if (!supported()) return 'denied';
  await ensureOrdersChannel();
  return toPermission(await Notifications.requestPermissionsAsync());
}

function easProjectId(): string | null {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: unknown } } | undefined;
  const id = extra?.eas?.projectId ?? Constants.easConfig?.projectId;
  return typeof id === 'string' && id !== '' ? id : null;
}

/**
 * This device's Expo push token, or `null` when there is none to have: no permission, no EAS
 * project (Expo Go and local builds before `eas init`), or Expo could not be reached. Never asks
 * for permission and never throws.
 */
export async function getPushToken(): Promise<string | null> {
  const projectId = easProjectId();
  if (!supported() || projectId === null) return null;
  try {
    if ((await getPushPermission()) !== 'granted') return null;
    await ensureOrdersChannel();
    return (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  } catch {
    return null;
  }
}

const TRACKING_PATH =
  /^\/orders\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\/track$/i;

/**
 * The order whose tracking a tapped push opens, and nothing else: its `url` must be exactly
 * `/orders/{uuid}/track` (as notify sends it), since a push's data is not ours to trust.
 */
export function trackedOrderFrom(data: unknown): string | null {
  const url = (data as { url?: unknown } | null | undefined)?.url;
  if (typeof url !== 'string') return null;
  return TRACKING_PATH.exec(url)?.[1] ?? null;
}

/**
 * Calls `open` with the order id of each tapped push: the one that started the app, then later
 * ones.
 */
export function onPushOpened(open: (orderId: string) => void): () => void {
  if (!supported()) return () => undefined;
  // The tap that started the app can come both from the last response and the listener.
  const opened = new Set<string>();
  const handle = (response: Notifications.NotificationResponse | null) => {
    if (response?.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) return;
    const { identifier, content } = response.notification.request;
    if (opened.has(identifier)) return;
    opened.add(identifier);
    const orderId = trackedOrderFrom(content.data);
    if (orderId) open(orderId);
  };

  let active = true;
  // Taps on a push that started the app arrive before anyone listens; read the last one once
  // and clear it, so a later restart does not open it again.
  void Notifications.getLastNotificationResponseAsync()
    .then((response) => {
      if (!active || !response) return;
      handle(response);
      return Notifications.clearLastNotificationResponseAsync();
    })
    .catch(() => undefined);
  const subscription = Notifications.addNotificationResponseReceivedListener(handle);
  return () => {
    active = false;
    subscription.remove();
  };
}

/** Calls `changed` when the system hands the app a new push token. */
export function onPushTokenChanged(changed: () => void): () => void {
  if (!supported()) return () => undefined;
  const subscription = Notifications.addPushTokenListener(() => changed());
  return () => subscription.remove();
}
