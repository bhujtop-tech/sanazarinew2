
import { analytics } from './firebase';
import { logEvent as firebaseLogEvent } from 'firebase/analytics';

export const logAnalyticsEvent = (eventName: string, eventParams?: { [key: string]: any }) => {
  analytics.then(analyticsInstance => {
    if (analyticsInstance) {
      firebaseLogEvent(analyticsInstance, eventName, eventParams);
    }
  });
};
