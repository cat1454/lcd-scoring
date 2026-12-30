/** Số lần sai cho phép với một tài khoản, tính riêng từng địa chỉ mạng để người ngoài không khóa được tài khoản của LCĐ. */
export const MAX_FAILURES_PER_ACCOUNT = 5;
/** Số lần sai cho phép của cả một địa chỉ mạng; cao hơn vì nhiều LCĐ có thể dùng chung mạng của trường. */
export const MAX_FAILURES_PER_IP = 30;
/** Mỗi lần sai được tính trong khoảng này. */
export const WINDOW_MS = 15 * 60 * 1000;

interface Attempt {
  ip: string;
  username: string;
  expiresAt: number;
}

interface LoginSlot {
  /** Bằng 0 khi được thử, ngược lại là số mili giây phải chờ. */
  waitMs: number;
  /** Gọi khi lượt này không phải là một lần sai: đăng nhập đúng, hoặc lỗi hệ thống. */
  release: () => void;
}

/** Đếm số lần đăng nhập sai. Giữ trong bộ nhớ vì web chỉ chạy một bản; khởi động lại thì đếm lại từ đầu. */
export class LoginLimiter {
  /** Xếp theo thời gian, cũ trước. */
  private attempts: readonly Attempt[] = [];

  constructor(private readonly getTime: () => number = Date.now) {}

  get size(): number {
    return this.attempts.length;
  }

  /**
   * Gọi trước khi so mật khẩu. Tính luôn là một lần sai, để gửi nhiều yêu cầu cùng lúc không vượt được giới hạn;
   * không phải lần sai thì gọi `release` để trả lại.
   */
  start(ip: string, username: string): LoginSlot {
    const now = this.getTime();
    this.attempts = this.attempts.filter(({ expiresAt }) => expiresAt > now);

    const ofIp = this.attempts.filter((attempt) => attempt.ip === ip);
    const ofAccount = ofIp.filter((attempt) => attempt.username === username);
    const freeAt = Math.max(freeTime(ofIp, MAX_FAILURES_PER_IP), freeTime(ofAccount, MAX_FAILURES_PER_ACCOUNT));
    if (freeAt > now) return { waitMs: freeAt - now, release: () => {} };

    const current: Attempt = { ip, username, expiresAt: now + WINDOW_MS };
    this.attempts = [...this.attempts, current];
    return {
      waitMs: 0,
      release: () => {
        this.attempts = this.attempts.filter((attempt) => attempt !== current);
      },
    };
  }
}

/** Lúc số lần sai còn hiệu lực xuống dưới giới hạn; 0 khi đang dưới giới hạn. */
function freeTime(attempts: readonly Attempt[], max: number): number {
  return attempts.at(-max)?.expiresAt ?? 0;
}
