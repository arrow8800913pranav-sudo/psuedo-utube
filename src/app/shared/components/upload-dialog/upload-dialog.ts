import { Component, inject, signal } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import {
  MatDialogActions,
  MatDialogClose,
  MatDialogContent,
  MatDialogRef,
  MatDialogTitle,
} from '@angular/material/dialog';

@Component({
  imports: [MatButtonModule, MatDialogActions, MatDialogClose, MatDialogContent, MatDialogTitle],
  selector: 'app-upload-dialog',
  templateUrl: './upload-dialog.html',
  styleUrl: './upload-dialog.scss',
})
export class UploadDialog {
  private readonly dialogRef = inject(MatDialogRef<UploadDialog>);
  protected readonly selectedFileName = signal('');

  protected selectFile(event: Event): void {
    const input = event.target;
    if (input instanceof HTMLInputElement) {
      this.selectedFileName.set(input.files?.[0]?.name ?? '');
    }
  }

  protected close(): void {
    this.dialogRef.close();
  }
}
