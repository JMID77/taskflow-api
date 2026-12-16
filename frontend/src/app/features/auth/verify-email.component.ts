import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { describeAuthError } from '../../core/auth-error';
import { AuthService } from '../../core/auth.service';

@Component({
  selector: 'app-verify-email',
  imports: [RouterLink],
  templateUrl: './verify-email.component.html',
  styleUrl: './auth-shell.scss',
})
export class VerifyEmailComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly authService = inject(AuthService);

  protected readonly isLoading = signal(true);
  protected readonly errorMessage = signal('');
  protected readonly isVerified = signal(false);

  constructor() {
    const token = this.route.snapshot.queryParamMap.get('token');
    if (!token) {
      this.isLoading.set(false);
      this.errorMessage.set('Le lien de vérification est incomplet ou invalide.');
      return;
    }

    this.authService.verifyEmail(token).subscribe({
      next: () => {
        this.isVerified.set(true);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(
          describeAuthError(error, 'Ce lien de vérification est invalide ou a expiré.', {
            400: 'Ce lien de vérification est invalide ou a expiré.',
          }),
        );
        this.isLoading.set(false);
      },
    });
  }
}
