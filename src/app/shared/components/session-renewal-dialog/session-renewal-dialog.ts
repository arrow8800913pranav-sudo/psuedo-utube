import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import {
  MatDialogActions,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';
import { timer } from 'rxjs';
import { Auth } from '../../../core/services/auth';

@Component({
  imports: [MatButtonModule, MatDialogActions, MatDialogContent, MatDialogTitle],
  selector: 'app-session-renewal-dialog',
  styleUrl: './session-renewal-dialog.scss',
  templateUrl: './session-renewal-dialog.html',
})
export class SessionRenewalDialog {
  private readonly auth = inject(Auth);
  private readonly destroyRef = inject(DestroyRef);
  private readonly dialogRef = inject(MatDialogRef<SessionRenewalDialog>);

  protected readonly remainingSeconds = signal(120);
  protected readonly renewing = signal(false);
  protected readonly renewalError = signal('');

  constructor() {
    timer(0, 1000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((elapsedSeconds) => {
        const remainingSeconds = Math.max(120 - elapsedSeconds, 0);
        this.remainingSeconds.set(remainingSeconds);

        if (remainingSeconds === 0) {
          this.dialogRef.close(false);
        }
      });
  }

  protected renew(): void {
    if (this.renewing()) {
      return;
    }

    this.renewing.set(true);
    this.renewalError.set('');
    this.auth
      .renewSession()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => this.dialogRef.close(true),
        error: () => {
          this.renewing.set(false);
          this.renewalError.set('We couldn’t renew your session. Try again or sign in.');
        },
      });
  }

  protected cancel(): void {
    this.dialogRef.close(false);
  }
}
