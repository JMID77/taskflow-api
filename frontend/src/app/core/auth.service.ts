import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { AuthUser, MessageResponse, SignInCredentials, SignUpCredentials } from './auth.models';
import { AcceptedInvitation } from './organization.models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/v1';
  readonly authenticatedUser = signal<AuthUser | null>(null);

  signIn(credentials: SignInCredentials): Observable<AuthUser> {
    return this.http
      .post<AuthUser>(`${this.apiUrl}/auth/sign-in`, credentials, {
        withCredentials: true,
      })
      .pipe(tap((user) => this.authenticatedUser.set(user)));
  }

  signUp(credentials: SignUpCredentials): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${this.apiUrl}/auth/sign-up`, credentials);
  }

  verifyEmail(token: string): Observable<MessageResponse> {
    return this.http.get<MessageResponse>(`${this.apiUrl}/auth/verify-email`, {
      params: { token },
    });
  }

  resendVerification(email: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.apiUrl}/auth/resend-verification`, { email });
  }

  forgotPassword(email: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.apiUrl}/auth/forgot-password`, { email });
  }

  resetPassword(token: string, password: string): Observable<MessageResponse> {
    return this.http.post<MessageResponse>(`${this.apiUrl}/auth/reset-password`, {
      token,
      password,
    });
  }

  acceptInvitation(
    token: string,
    account?: { displayName?: string; password?: string },
  ): Observable<AcceptedInvitation> {
    return this.http.post<AcceptedInvitation>('/api/v1/organizations/invitations/accept', {
      token,
      ...account,
    });
  }

  signOut(): Observable<MessageResponse> {
    return this.http
      .post<MessageResponse>(`${this.apiUrl}/auth/sign-out`, {}, { withCredentials: true })
      .pipe(tap(() => this.authenticatedUser.set(null)));
  }

  clearAuthenticatedUser(): void {
    this.authenticatedUser.set(null);
  }

  currentUser(): Observable<AuthUser> {
    return this.http
      .get<AuthUser>(`${this.apiUrl}/me`, {
        withCredentials: true,
      })
      .pipe(tap((user) => this.authenticatedUser.set(user)));
  }
}
