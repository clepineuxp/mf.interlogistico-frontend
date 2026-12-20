import { Component, DestroyRef, WritableSignal, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { MainLayoutComponent } from '../../../shared/layouts/main-layout.component';
import { ButtonComponent } from '../../../shared/components/button/button.component';
import { FieldComponent } from '../../../shared/components/field/field.component';
import { InputComponent } from '../../../shared/components/input/input.component';
import { httpErrorMessage } from '../../../shared/http/http-error-message';
import { AuthenticationService } from '../services/authentication.service';
import { safeReturnUrl } from '../domain/authentication';

interface LoginControls {
  username: FormControl<string>;
  password: FormControl<string>;
}

@Component({
  selector: 'app-login-page',
  imports: [
    MainLayoutComponent,
    ReactiveFormsModule,
    ButtonComponent,
    FieldComponent,
    InputComponent,
    RouterLink,
  ],
  templateUrl: './login-page.component.html',
  styleUrl: './login-page.component.scss',
})
export class LoginPageComponent {
  private readonly service: AuthenticationService = inject(AuthenticationService);
  private readonly router: Router = inject(Router);
  private readonly route: ActivatedRoute = inject(ActivatedRoute);
  private readonly destroyRef: DestroyRef = inject(DestroyRef);
  public readonly pending: WritableSignal<boolean> = signal(false);
  public readonly passwordVisible: WritableSignal<boolean> = signal(false);
  public readonly error: WritableSignal<string | null> = signal<string | null>(null);
  public readonly expired: boolean = this.route.snapshot.queryParamMap.get('reason') === 'expired';
  public readonly form: FormGroup<LoginControls> = new FormGroup<LoginControls>({
    username: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.required,
        Validators.maxLength(100),
        Validators.pattern(/^[a-zA-Z0-9._-]+$/),
      ],
    }),
    password: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(128)],
    }),
  });

  public fieldError(field: keyof LoginControls): string | null {
    const control: FormControl<string> = this.form.controls[field];
    return control.touched && control.invalid
      ? field === 'username'
        ? 'Ingresa un usuario válido, sin espacios.'
        : 'Ingresa tu contraseña (máximo 128 caracteres).'
      : null;
  }

  public submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid || this.pending()) {
      return;
    }
    this.error.set(null);
    this.pending.set(true);
    this.service
      .login(this.form.getRawValue())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize((): void => this.pending.set(false)),
      )
      .subscribe({
        next: (): void => {
          this.form.controls.password.reset();
          void this.router.navigateByUrl(
            safeReturnUrl(this.route.snapshot.queryParamMap.get('returnUrl')),
          );
        },
        error: (error: unknown): void =>
          this.error.set(
            httpErrorMessage(error, 'No fue posible iniciar sesión. Intenta nuevamente.'),
          ),
      });
  }
}
