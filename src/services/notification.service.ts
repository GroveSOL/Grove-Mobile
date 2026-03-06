/**
 * Push notification service for GROVE.
 * Handles scheduling and sending of check-in reminders and pod verification alerts.
 */
import * as Notifications from 'expo-notifications';


Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

/**
 * Request push notification permissions.
 * @returns true if permissions were granted
 */
export async function requestNotificationPermissions(): Promise<boolean> {
  const { status: existingStatus } = await Notifications.getPermissionsAsync();
  if (existingStatus === 'granted') return true;

  const { status } = await Notifications.requestPermissionsAsync();
  return status === 'granted';
}

/**
 * Schedule a daily check-in reminder notification.
 * @param commitmentId - Commitment UUID
 * @param title - Commitment title
 * @param hour - UTC hour (0–23) for the reminder
 * @param minute - Minute for the reminder (default 0)
 */
export async function scheduleCheckInReminder(
  commitmentId: string,
  title: string,
  hour: number,
  minute = 0,
): Promise<string> {
  const identifier = await Notifications.scheduleNotificationAsync({
    content: {
      title: '🌿 Time to check in!',
      body: `Your commitment "${title}" check-in is due soon.`,
      data: { commitmentId, type: 'CHECK_IN_REMINDER' },
      sound: 'checkin.wav',
    },
    trigger: {
      type: 'daily',
      hour,
      minute,
      repeats: true,
    } as Notifications.DailyTriggerInput,

  });
  return identifier;
}

/**
 * Send an immediate local notification for a pod verification request.
 * @param checkInId - Check-in record UUID
 * @param committerName - Name of the person who submitted the check-in
 * @param commitmentTitle - Title of the commitment
 */
export async function sendVerificationAlert(
  checkInId: string,
  committerName: string,
  commitmentTitle: string,
): Promise<void> {
  await Notifications.scheduleNotificationAsync({
    content: {
      title: '👀 Verification needed',
      body: `${committerName} submitted a check-in for "${commitmentTitle}". Tap to verify.`,
      data: { checkInId, type: 'VERIFICATION_REQUEST' },
    },
    trigger: null,
  });
}

/**
 * Cancel a scheduled check-in reminder.
 * @param identifier - Notification identifier returned by scheduleCheckInReminder
 */
export async function cancelCheckInReminder(identifier: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(identifier);
}

/**
 * Cancel all scheduled notifications for the current user.
 */
export async function cancelAllReminders(): Promise<void> {
  await Notifications.cancelAllScheduledNotificationsAsync();
}
