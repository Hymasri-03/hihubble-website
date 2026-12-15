import { useAppStore } from '@/store/useAppStore';
import { simulateNetworkDelay } from '@/utils/delay';

export const authService = {
  async login(payload) {
    await simulateNetworkDelay(350, 550);
    const cleanEmail = payload.email.trim();
    const displayName = cleanEmail.split('@')[0] || 'Hubbler';
    const session = {
      accessToken: `mock_access_${Date.now()}`,
      userId: 'usr_hymasri',
      email: cleanEmail,
      fullName: displayName,
      username: `@${displayName.toLowerCase().replace(/[^a-z0-9_]/g, '')}`,
      faceVerified: true,
      isGuest: false,
    };
    useAppStore.getState().setSession(session);
    return session;
  },

  async register() {
    await simulateNetworkDelay(350, 550);
    return {
      registrationToken: `mock_reg_${Date.now()}`,
      devOtpCode: '123456',
    };
  },

  async verifyOtp(code) {
    await simulateNetworkDelay(300, 480);
    if (code.trim() === '123456') {
      return { verified: true };
    }
    return { verified: false, message: 'Invalid verification code. Try 123456.' };
  },

  async verifyFace(payload) {
    await simulateNetworkDelay(400, 600);
    const session = {
      accessToken: `mock_face_${Date.now()}`,
      userId: `usr_${Date.now()}`,
      email: payload.email.trim(),
      fullName: payload.fullName.trim() || 'HiHubble User',
      username: payload.username?.trim() || '@hihubble_user',
      faceVerified: true,
      isGuest: false,
    };
    useAppStore.getState().setSession(session);
    useAppStore.getState().updateProfile({
      name: session.fullName,
      email: session.email,
      handle: session.username.startsWith('@') ? session.username : `@${session.username}`,
    });
    return session;
  },

  async enterGuestMode() {
    await simulateNetworkDelay(300, 450);
    const guestSession = {
      accessToken: 'guest_readonly',
      userId: 'guest',
      email: 'guest@hihubble.app',
      fullName: 'Guest Explorer',
      username: '@guest',
      faceVerified: false,
      isGuest: true,
    };
    useAppStore.getState().setSession(guestSession);
    return guestSession;
  },

  async logout() {
    await simulateNetworkDelay(300, 450);
    useAppStore.getState().setSession(null);
  },
};
