import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { describeAuthError } from '../../core/auth-error';
import { AuthService } from '../../core/auth.service';
import { AcceptedInvitation } from '../../core/organization.models';

@Component({
  selector: 'app-accept-invitation',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './accept-invitation.component.html',
  styleUrl: './auth-shell.scss',
})
export class AcceptInvitationComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);
  private readonly token = this.route.snapshot.queryParamMap.get('token');

  protected readonly isLoading = signal(true);
  protected readonly needsAccountSetup = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly acceptedInvitation = signal<AcceptedInvitation | null>(null);
  protected readonly form = this.formBuilder.nonNullable.group({
    displayName: ['', [Validators.minLength(5), Validators.maxLength(100)]],
    password: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]],
  });

  constructor() {
    if (!this.token) {
      this.isLoading.set(false);
      this.errorMessage.set('Le lien d’invitation est incomplet ou invalide.');
      return;
    }

    this.accept();
  }

  protected createAccountAndAccept(): void {
    if (!this.token || this.form.invalid || this.isLoading()) {
      this.form.markAllAsTouched();
      return;
    }

    const displayName = this.form.controls.displayName.value.trim();
    this.isLoading.set(true);
    this.errorMessage.set('');
    this.authService
      .acceptInvitation(this.token, {
        password: this.form.controls.password.value,
        ...(displayName ? { displayName } : {}),
      })
      .subscribe({
        next: (invitation) => {
          this.acceptedInvitation.set(invitation);
          this.isLoading.set(false);
        },
        error: (error: unknown) => {
          this.errorMessage.set(
            describeAuthError(error, 'Impossible d’accepter cette invitation.', {
              400: 'Ce lien est invalide, expiré ou a déjà été utilisé.',
            }),
          );
          this.isLoading.set(false);
        },
      });
  }

  private accept(): void {
    const token = this.token;
    if (!token) {
      this.isLoading.set(false);
      this.errorMessage.set('Le lien d’invitation est incomplet ou invalide.');
      return;
    }

    this.authService.acceptInvitation(token).subscribe({
      next: (invitation) => {
        this.acceptedInvitation.set(invitation);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        if (this.requiresPassword(error)) {
          this.needsAccountSetup.set(true);
          this.isLoading.set(false);
          return;
        }

        this.errorMessage.set(
          describeAuthError(error, 'Impossible d’accepter cette invitation.', {
            400: 'Ce lien est invalide, expiré ou a déjà été utilisé.',
          }),
        );
        this.isLoading.set(false);
      },
    });
  }

  private requiresPassword(error: unknown): boolean {
    if (!(error instanceof HttpErrorResponse) || error.status !== 400) {
      return false;
    }

    const body: unknown = error.error;
    if (typeof body !== 'object' || body === null || !('message' in body)) {
      return false;
    }

    const message = body.message;
    const messages = Array.isArray(message) ? message : [message];
    return messages.some(
      (item) => typeof item === 'string' && item.toLowerCase().includes('password is required'),
    );
  }
}
