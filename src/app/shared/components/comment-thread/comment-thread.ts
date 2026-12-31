import { DatePipe, DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, inject, input, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import type { CommentRecord, CommentTargetType } from '../../../core/models/comment.model';
import { Auth } from '../../../core/services/auth';
import { Comments } from '../../../core/services/comments';

@Component({
  imports: [DatePipe, DecimalPipe, ReactiveFormsModule],
  selector: 'app-comment-thread',
  styleUrl: './comment-thread.scss',
  templateUrl: './comment-thread.html',
})
export class CommentThread implements OnInit {
  readonly targetType = input.required<CommentTargetType>();
  readonly targetId = input.required<string>();

  private readonly auth = inject(Auth);
  private readonly commentsService = inject(Comments);

  protected readonly comments = signal<CommentRecord[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly deletingCommentId = signal<string | null>(null);
  protected readonly editingCommentId = signal<string | null>(null);
  protected readonly confirmingDeleteId = signal<string | null>(null);
  protected readonly errorMessage = signal('');
  protected readonly commentLikeStates = signal<Record<string, boolean>>({});
  protected readonly likingCommentIds = signal<Set<string>>(new Set());
  protected readonly likeErrorMessage = signal('');
  protected readonly loadError = signal(false);
  protected readonly newCommentForm = new FormGroup({
    content: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
  });
  protected readonly editCommentForm = new FormGroup({
    content: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(200)],
    }),
  });

  ngOnInit(): void {
    this.loadComments();
  }

  protected submitComment(): void {
    const content = this.newCommentForm.controls.content.value.trim();
    if (!content || this.newCommentForm.invalid || this.saving()) {
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');
    this.commentsService.createComment(this.targetType(), this.targetId(), content).subscribe({
      next: ({ data }) => {
        this.comments.update((currentComments) => [data, ...currentComments]);
        this.newCommentForm.reset();
        this.saving.set(false);
      },
      error: (error: unknown) => this.handleActionError(error),
    });
  }

  protected beginEdit(comment: CommentRecord): void {
    if (!this.isOwnComment(comment) || this.saving()) {
      return;
    }

    this.confirmingDeleteId.set(null);
    this.editingCommentId.set(comment._id);
    this.editCommentForm.controls.content.setValue(comment.content);
  }

  protected cancelEdit(): void {
    this.editingCommentId.set(null);
    this.editCommentForm.reset();
    this.errorMessage.set('');
  }

  protected saveEdit(commentId: string): void {
    const content = this.editCommentForm.controls.content.value.trim();
    if (!content || this.editCommentForm.invalid || this.saving()) {
      return;
    }

    this.saving.set(true);
    this.errorMessage.set('');
    this.commentsService.updateComment(commentId, content).subscribe({
      next: ({ data }) => {
        this.comments.update((currentComments) =>
          currentComments.map((comment) => (comment._id === commentId ? data : comment)),
        );
        this.cancelEdit();
        this.saving.set(false);
      },
      error: (error: unknown) => this.handleActionError(error),
    });
  }

  protected requestDelete(comment: CommentRecord): void {
    if (!this.isOwnComment(comment) || this.saving()) {
      return;
    }

    this.editingCommentId.set(null);
    this.confirmingDeleteId.set(comment._id);
    this.errorMessage.set('');
  }

  protected cancelDelete(): void {
    this.confirmingDeleteId.set(null);
  }

  protected retryLoad(): void {
    this.loadComments();
  }

  protected deleteComment(commentId: string): void {
    if (this.confirmingDeleteId() !== commentId || this.saving()) {
      return;
    }

    this.deletingCommentId.set(commentId);
    this.saving.set(true);
    this.errorMessage.set('');
    this.commentsService.deleteComment(commentId).subscribe({
      next: () => {
        this.comments.update((currentComments) =>
          currentComments.filter((comment) => comment._id !== commentId),
        );
        this.confirmingDeleteId.set(null);
        this.deletingCommentId.set(null);
        this.saving.set(false);
      },
      error: (error: unknown) => {
        this.deletingCommentId.set(null);
        this.handleActionError(error);
      },
    });
  }

  protected isOwnComment(comment: CommentRecord): boolean {
    return comment.owner?._id === this.auth.currentUser()?._id;
  }

  protected isCommentLiked(commentId: string): boolean | null {
    return this.commentLikeStates()[commentId] ?? null;
  }

  protected isLikingComment(commentId: string): boolean {
    return this.likingCommentIds().has(commentId);
  }

  protected toggleCommentLike(commentId: string): void {
    if (this.isLikingComment(commentId)) {
      return;
    }

    this.likingCommentIds.update((ids) => new Set(ids).add(commentId));
    this.likeErrorMessage.set('');
    this.commentsService.toggleLike(commentId).subscribe({
      next: ({ message }) => {
        this.commentLikeStates.update((states) => ({
          ...states,
          [commentId]: message.startsWith('Liked '),
        }));
        this.likingCommentIds.update((ids) => {
          const nextIds = new Set(ids);
          nextIds.delete(commentId);
          return nextIds;
        });
      },
      error: (error: unknown) => {
        this.likeErrorMessage.set(this.getLikeErrorMessage(error));
        this.likingCommentIds.update((ids) => {
          const nextIds = new Set(ids);
          nextIds.delete(commentId);
          return nextIds;
        });
      },
    });
  }

  protected getErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'Unable to reach the server. Check your connection and try again.';
    }

    if (
      error instanceof HttpErrorResponse &&
      typeof error.error === 'object' &&
      error.error !== null &&
      'message' in error.error &&
      typeof error.error.message === 'string'
    ) {
      return error.error.message;
    }

    return 'Comments are unavailable right now. Please try again.';
  }

  private getLikeErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse && error.status === 0) {
      return 'Unable to update this like. Check your connection and try again.';
    }

    if (
      error instanceof HttpErrorResponse &&
      typeof error.error === 'object' &&
      error.error !== null &&
      'message' in error.error &&
      typeof error.error.message === 'string'
    ) {
      return error.error.message;
    }

    return 'Unable to update this like right now. Please try again.';
  }

  private loadComments(): void {
    this.loading.set(true);
    this.errorMessage.set('');
    this.loadError.set(false);
    this.commentsService.getComments(this.targetType(), this.targetId()).subscribe({
      next: ({ data }) => {
        this.comments.set(data.docs);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.getErrorMessage(error));
        this.loadError.set(true);
        this.loading.set(false);
      },
    });
  }

  private handleActionError(error: unknown): void {
    this.errorMessage.set(this.getErrorMessage(error));
    this.saving.set(false);
  }
}
