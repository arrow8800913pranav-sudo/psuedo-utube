import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { of } from 'rxjs';
import { Auth } from '../../../core/services/auth';
import { Comments } from '../../../core/services/comments';
import { CommentThread } from './comment-thread';

describe('CommentThread', () => {
  let fixture: ComponentFixture<CommentThread>;
  let getComments: ReturnType<typeof vi.fn>;
  let createComment: ReturnType<typeof vi.fn>;
  let updateComment: ReturnType<typeof vi.fn>;
  let deleteComment: ReturnType<typeof vi.fn>;
  let toggleLike: ReturnType<typeof vi.fn>;

  const ownComment = {
    _id: 'own-comment',
    content: 'My comment',
    owner: { _id: 'current-user', username: 'viewer', avatar: { url: '' } },
    createdAt: '2026-12-29T00:00:00.000Z',
    updatedAt: '2026-12-29T00:00:00.000Z',
  };
  const otherComment = {
    ...ownComment,
    _id: 'other-comment',
    content: 'Someone else’s comment',
    owner: { _id: 'other-user', username: 'creator', avatar: { url: '' } },
  };

  beforeEach(async () => {
    getComments = vi.fn().mockReturnValue(
      of({
        data: { docs: [ownComment, otherComment], page: 1, totalPages: 1, hasNextPage: false },
      }),
    );
    createComment = vi
      .fn()
      .mockReturnValue(of({ data: { ...ownComment, _id: 'new-comment', content: 'New comment' } }));
    updateComment = vi
      .fn()
      .mockReturnValue(
        of({ data: { ...ownComment, _id: 'new-comment', content: 'Edited comment' } }),
      );
    deleteComment = vi.fn().mockReturnValue(of({ success: true }));
    toggleLike = vi.fn().mockReturnValue(of({ message: 'Liked comment successfully' }));

    await TestBed.configureTestingModule({
      imports: [CommentThread],
      providers: [
        {
          provide: Auth,
          useValue: { currentUser: signal({ _id: 'current-user' }) },
        },
        {
          provide: Comments,
          useValue: { getComments, createComment, updateComment, deleteComment, toggleLike },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(CommentThread);
    fixture.componentRef.setInput('targetType', 'tweet');
    fixture.componentRef.setInput('targetId', 'tweet-id');
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('shows owner actions only for the current user and opens delete confirmation', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    expect(getComments).toHaveBeenCalledWith('tweet', 'tweet-id');
    expect(compiled.querySelectorAll('.comment-actions .text-action')).toHaveLength(2);
    expect(compiled.textContent).toContain('Someone else’s comment');

    compiled.querySelector<HTMLButtonElement>('.destructive-action')?.click();
    fixture.detectChanges();
    expect(compiled.querySelector('.delete-confirmation')?.textContent).toContain(
      'Delete this comment?',
    );

    compiled.querySelector<HTMLButtonElement>('.delete-confirmation .destructive-action')?.click();
    fixture.detectChanges();
    expect(deleteComment).toHaveBeenCalledWith('own-comment');
    expect(compiled.textContent).not.toContain('My comment');
  });

  it('creates and updates comments', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const newCommentInput = compiled.querySelector<HTMLTextAreaElement>('#new-comment');
    if (!newCommentInput) {
      throw new Error('Comment input was not rendered');
    }
    newCommentInput.value = ' New comment ';
    newCommentInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    compiled.querySelector<HTMLButtonElement>('.comment-composer .comment-submit')?.click();
    fixture.detectChanges();

    expect(createComment).toHaveBeenCalledWith('tweet', 'tweet-id', 'New comment');
    expect(compiled.textContent).toContain('New comment');

    const editButton = [
      ...compiled.querySelectorAll<HTMLButtonElement>('.comment-actions button'),
    ].find((button) => button.textContent?.trim() === 'Edit');
    editButton?.click();
    fixture.detectChanges();
    const editInput = compiled.querySelector<HTMLTextAreaElement>('.edit-form textarea');
    if (!editInput) {
      throw new Error('Edit input was not rendered');
    }
    editInput.value = 'Edited comment';
    editInput.dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    compiled.querySelector<HTMLButtonElement>('.edit-form .comment-submit')?.click();
    fixture.detectChanges();

    expect(updateComment).toHaveBeenCalledWith('new-comment', 'Edited comment');
    expect(compiled.textContent).toContain('Edited comment');
  });

  it('toggles a comment like and reflects the server result', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const likeButton = compiled.querySelector<HTMLButtonElement>('.like-button');

    likeButton?.click();
    fixture.detectChanges();

    expect(toggleLike).toHaveBeenCalledWith('own-comment');
    expect(likeButton?.getAttribute('aria-pressed')).toBe('true');
    expect(likeButton?.textContent).toContain('Liked');

    toggleLike.mockReturnValueOnce(of({ message: 'Like removed successfully' }));
    likeButton?.click();
    fixture.detectChanges();

    expect(likeButton?.getAttribute('aria-pressed')).toBe('false');
    expect(likeButton?.textContent).toContain('Like');
  });
});
