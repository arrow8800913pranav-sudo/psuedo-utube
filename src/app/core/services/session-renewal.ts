import { inject, Service } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router } from '@angular/router';
import { Observable, finalize, map, shareReplay, tap } from 'rxjs';
import { Auth } from './auth';
import { SessionRenewalDialog } from '../../shared/components/session-renewal-dialog/session-renewal-dialog';

@Service()
export class SessionRenewal {
  private readonly auth = inject(Auth);
  private readonly dialog = inject(MatDialog);
  private readonly router = inject(Router);

  private renewalInProgress$: Observable<boolean> | null = null;

  renewSession(): Observable<boolean> {
    if (this.renewalInProgress$) {
      return this.renewalInProgress$;
    }

    const dialogRef = this.dialog.open(SessionRenewalDialog, {
      width: 'min(28rem, calc(100vw - 2rem))',
      disableClose: true,
    });

    const renewal$ = dialogRef.afterClosed().pipe(
      map((renewed) => renewed === true),
      tap((renewed) => {
        if (!renewed) {
          this.auth.currentUser.set(null);
          void this.router.navigateByUrl('/login');
        }
      }),
      finalize(() => {
        this.renewalInProgress$ = null;
      }),
      shareReplay({ bufferSize: 1, refCount: false }),
    );
    this.renewalInProgress$ = renewal$;

    return renewal$;
  }
}
