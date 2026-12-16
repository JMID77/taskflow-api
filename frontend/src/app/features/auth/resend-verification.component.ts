import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { describeAuthError } from '../../core/auth-error';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-resend-verification',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './resend-verification.component.html',
  styleUrl: './auth-shell.scss',
})
export class ResendVerificationComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly requestSent = signal(false);
  protected readonly form = this.formBuilder.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
  });

  protected submit(): void {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    this.isSubmitting.set(true);
    this.authService
      .resendVerification(this.form.controls.email.value)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => this.requestSent.set(true),
        error: (error: unknown) =>
          this.errorMessage.set(describeAuthError(error, "La demande n'a pas abouti. Réessayez.")),
      });
  }
}
