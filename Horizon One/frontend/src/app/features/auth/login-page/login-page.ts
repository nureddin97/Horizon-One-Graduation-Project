import { CommonModule } from '@angular/common';
import { ChangeDetectorRef, Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { getApiErrorMessage } from '../../../shared/utils/api-error.util';

@Component({
  selector: 'app-login-page',
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './login-page.html',
  styleUrls: ['./login-page.scss'],
})
export class LoginPage {
  email = '';
  password = '';
  formError = '';
  isLoading = false;

  constructor(
    private authService: AuthService,
    private router: Router,
    private cdr: ChangeDetectorRef,
  ) {}

  async login(): Promise<void> {
    if (this.isLoading) {
      return;
    }

    this.formError = '';

    const normalizedEmail = this.email.trim().toLowerCase();
    const password = this.password.trim();

    if (!normalizedEmail) {
      this.formError = 'Email is required.';
      this.cdr.detectChanges();
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(normalizedEmail)) {
      this.formError = 'Enter a valid email address.';
      this.cdr.detectChanges();
      return;
    }

    if (!password) {
      this.formError = 'Password is required.';
      this.cdr.detectChanges();
      return;
    }

    this.isLoading = true;
    this.cdr.detectChanges();

    try {
      await firstValueFrom(this.authService.login(normalizedEmail, password));
      await this.router.navigate(['/dashboard']);
    } catch (error: any) {
      this.formError = getApiErrorMessage(error, 'Email or password is incorrect.');
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
}
