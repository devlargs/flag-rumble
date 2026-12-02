import { messages } from '@flag-rumble/kid-copy';

/** Friendly words for server error codes (contracts/battle-api.md). */
export function errorText(code: string | null): string | null {
  switch (code) {
    case null:
      return null;
    case 'NOT_FOUND':
    case 'ROOM_CLOSED':
      return messages.battle.join.notFound;
    case 'ROOM_FULL':
      return messages.battle.join.full;
    case 'RATE_LIMITED':
      return messages.battle.join.slowDown;
    case 'BAD_NICKNAME':
      return messages.nickname.notAllowed;
    case 'OFFLINE':
      return messages.battle.offline;
    case 'WRONG_PASSWORD':
      return messages.account.delete.wrongPassword;
    case 'WEAK_PASSWORD':
      return messages.account.signup.weakPassword;
    case 'SAME_PASSWORD':
      return messages.account.reset.samePassword;
    case 'RESET_EXPIRED':
      return messages.account.reset.expired;
    case 'EMAIL_TAKEN':
      return messages.account.signup.emailTaken;
    case 'BAD_EMAIL':
      return messages.account.signup.badEmail;
    case 'AGE_NOT_CONFIRMED':
      return messages.account.signup.over13;
    case 'WRONG_LOGIN':
    case 'EMAIL_NOT_CONFIRMED':
      return messages.account.wrongLogin;
    default:
      return messages.battle.offline;
  }
}
