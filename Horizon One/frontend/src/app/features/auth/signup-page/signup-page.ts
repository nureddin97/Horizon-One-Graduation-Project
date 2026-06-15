import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';

@Component({
  selector: 'app-signup-page',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './signup-page.html',
  styleUrls: ['../login-page/login-page.scss', './signup-page.scss'],
})
export class SignupPage {
  companyName = '';
  adminName = '';
  email = '';
  password = '';
  confirmPassword = '';
  formError = '';
  isLoading = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  async signup(): Promise<void> {
    if (this.isLoading) {
      return;
    }

    this.formError = '';
    const companyName = this.companyName.trim();
    const adminName = this.adminName.trim();
    const normalizedEmail = this.email.trim().toLowerCase();
    const password = this.password.trim();
    const confirmPassword = this.confirmPassword.trim();

    if (!companyName || !adminName || !normalizedEmail || !password) {
      this.formError = 'Please complete all required fields.';
      this.cdr.detectChanges();
      return;
    }

    if (password !== confirmPassword) {
      this.formError = 'Passwords do not match.';
      this.cdr.detectChanges();
      return;
    }

    this.isLoading = true;
    this.cdr.detectChanges();

    try {
      await firstValueFrom(
        this.authService.signup({
          companyName,
          adminName,
          email: normalizedEmail,
          password,
          confirmPassword,
        }),
      );
      await this.router.navigate(['/dashboard']);
    } catch (error: any) {
      this.formError = getApiErrorMessage(
        error,
        'Could not create the workspace. Please try again.',
      );
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
}
