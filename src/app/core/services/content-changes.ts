import { Service } from '@angular/core';
import { Subject } from 'rxjs';

export interface ContentChange {
  resource: 'tweet' | 'video';
  id: string;
  action: 'created' | 'updated' | 'deleted';
}

@Service()
export class ContentChanges {
  private readonly changesSubject = new Subject<ContentChange>();
  readonly changes = this.changesSubject.asObservable();

  notify(change: ContentChange): void {
    this.changesSubject.next(change);
  }
}
