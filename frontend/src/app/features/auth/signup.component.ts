import { Component, inject, signal } from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { describeAuthError } from '../../core/auth-error';
import { AuthService } from '../../core/auth.service';

const passwordsMatch: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const password = control.get('password')?.value;
  const confirmation = control.get('confirmPassword')?.value;

  if (!password || !confirmation || password === confirmation) {
    return null;
  }

  return { passwordMismatch: true };
};

const optionalTrimmedNameLength: ValidatorFn = (
  control: AbstractControl,
): ValidationErrors | null => {
  const name = typeof control.value === 'string' ? control.value.trim() : '';

  if (!name || (name.length >= 5 && name.length <= 100)) {
    return null;
  }

  return name.length < 5
    ? { minlength: { requiredLength: 5, actualLength: name.length } }
    : { maxlength: { requiredLength: 100, actualLength: name.length } };
};

@Component({
  selector: 'app-signup',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './signup.component.html',
  styleUrl: './auth-shell.scss',
})
export class SignupComponent {
  private readonly formBuilder = inject(FormBuilder);
  private readonly authService = inject(AuthService);

  protected readonly isSubmitting = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly createdEmail = signal('');
  protected readonly form = this.formBuilder.nonNullable.group(
    {
      displayName: ['', optionalTrimmedNameLength],
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(12), Validators.maxLength(128)]],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );

  protected submit(): void {
    if (this.form.invalid || this.isSubmitting()) {
      this.form.markAllAsTouched();
      return;
    }

    this.errorMessage.set('');
    this.isSubmitting.set(true);

    const { displayName, email, password } = this.form.getRawValue();
    this.authService
      .signUp({
        email,
        password,
        ...(displayName.trim() ? { displayName: displayName.trim() } : {}),
      })
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: (user) => this.createdEmail.set(user.email),
        error: (error: unknown) =>
          this.errorMessage.set(
            describeAuthError(error, 'La création du compte a échoué. Réessayez.', {
              409: 'Un compte existe déjà pour cette adresse e-mail.',
            }),
          ),
      });
  }
}
