import {
  ApiRequestError,
  clearSession,
  forgotPassword as apiForgotPassword,
  getAccessToken,
  getCurrentUser,
  login as apiLogin,
  logout as apiLogout,
  resendVerification as apiResendVerification,
  register as apiRegister,
  resetPassword as apiResetPassword,
  verifyEmail as apiVerifyEmail,
  type RecoveryResult,
  type RegistrationResult,
  type AuthUser,
} from "./api";

export type MobileAuthUser = AuthUser;
export { getAccessToken };

export async function getStoredUser(): Promise<MobileAuthUser | null> {
  if (!(await getAccessToken())) return null;
  try {
    return await getCurrentUser();
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 401) {
      await clearSession();
      return null;
    }
    throw error;
  }
}

export async function login(email: string, password: string): Promise<MobileAuthUser> {
  const session = await apiLogin(email, password);
  if (!session.user) throw new Error("The authentication response did not include a user.");
  return session.user;
}

export async function register(input: {
  displayName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}): Promise<RegistrationResult> {
  return apiRegister(input);
}

export async function logout(): Promise<void> {
  await apiLogout();
}

export async function verifyEmail(token: string): Promise<void> {
  await apiVerifyEmail(token);
}

export async function resendVerification(email: string): Promise<RecoveryResult> {
  return apiResendVerification(email);
}

export async function forgotPassword(email: string): Promise<RecoveryResult> {
  return apiForgotPassword(email);
}

export async function resetPassword(input: {
  token: string;
  password: string;
  confirmPassword: string;
}): Promise<void> {
  await apiResetPassword(input);
}
