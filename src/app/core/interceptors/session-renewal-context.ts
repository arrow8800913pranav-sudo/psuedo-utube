import { HttpContextToken } from '@angular/common/http';

export const SKIP_SESSION_RENEWAL = new HttpContextToken(() => false);
export const HANDLE_SESSION_EXPIRY = new HttpContextToken(() => false);
