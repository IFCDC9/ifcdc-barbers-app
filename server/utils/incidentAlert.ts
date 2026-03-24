import { sendEmailNotifications } from "../notifications";

interface AdminAlert {
  type: string;
  actorId: number;
  metadata?: Record<string, any>;
}

const sendAdminAlert = async (alert: AdminAlert) => {
  console.log(`[ADMIN ALERT] Type: ${alert.type}, Actor: ${alert.actorId}`, alert.metadata);
};

export const evaluateIncident = async (action: string, actorId: number, metadata?: Record<string, any>) => {
  if (action === 'PROMOTED_USER' || action === 'ROLE_CHANGED') {
    await sendAdminAlert({
      type: 'ROLE_CHANGE',
      actorId,
      metadata
    });
  }
  
  if (action === 'DELETED_USER') {
    await sendAdminAlert({
      type: 'USER_DELETED',
      actorId,
      metadata
    });
  }
  
  if (action === 'SETTINGS_CHANGED') {
    await sendAdminAlert({
      type: 'SETTINGS_MODIFIED',
      actorId,
      metadata
    });
  }
};
