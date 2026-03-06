/**
 * Hook to manage notification permissions and scheduling.
 */
import { useCallback, useEffect, useState } from 'react';
import * as Notifications from 'expo-notifications';
import {
  requestNotificationPermissions,
  scheduleCheckInReminder,
  cancelCheckInReminder,
} from '../services/notification.service';

/**
 * Manages push notification permissions and provides scheduling helpers.
 */
export function useNotifications() {
  const [hasPermission, setHasPermission] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    void (async () => {
      const { status } = await Notifications.getPermissionsAsync();
      setHasPermission(status === 'granted');
      setIsChecking(false);
    })();
  }, []);

  /**
   * Request notification permissions from the user.
   */
  const requestPermissions = useCallback(async () => {
    const granted = await requestNotificationPermissions();
    setHasPermission(granted);
    return granted;
  }, []);

  /**
   * Schedule a daily check-in reminder for a commitment.
   */
  const scheduleReminder = useCallback(
    async (commitmentId: string, title: string, hour: number) => {
      if (!hasPermission) return null;
      return scheduleCheckInReminder(commitmentId, title, hour);
    },
    [hasPermission],
  );

  /**
   * Cancel a specific reminder by its notification identifier.
   */
  const cancelReminder = useCallback(async (identifier: string) => {
    await cancelCheckInReminder(identifier);
  }, []);

  return {
    hasPermission,
    isChecking,
    requestPermissions,
    scheduleReminder,
    cancelReminder,
  };
}
