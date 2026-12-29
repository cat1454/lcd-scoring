import type { db } from "@/prisma/db";

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Models = Transaction["orm"]["public"];
type JsonValue = NonNullable<Parameters<Models["AuditLog"]["create"]>[0]["oldValue"]>;

/** Đối tượng bị thay đổi: tên model trong contract.prisma và id của bản ghi. */
export interface AuditedEntity {
  entityType: keyof Models;
  entityId: string;
}

/** Nhật ký không sửa, xóa được: không đưa mật khẩu hay bản băm mật khẩu vào giá trị cũ, mới. */
export interface Change extends AuditedEntity {
  /** Tài khoản làm thay đổi. */
  actorId: string;
  /** Dạng "<đối tượng>.<việc>", ví dụ "entry.score". */
  action: string;
  /** null khi bản ghi vừa được tạo. */
  oldValue: JsonValue | null;
  /** null khi bản ghi vừa bị xóa. */
  newValue: JsonValue | null;
  reason: string;
}

/**
 * Ghi một thay đổi vào nhật ký, trong chính giao dịch làm thay đổi đó:
 * thay đổi thất bại thì nhật ký mất theo, ghi nhật ký thất bại thì thay đổi bị hủy.
 * Gọi sau khi đã ghi thay đổi, để thứ tự nhật ký đúng với thứ tự thay đổi.
 */
export async function recordChange(transaction: Transaction, change: Change): Promise<void> {
  const { actorId, action, entityType, entityId, oldValue, newValue } = change;
  const reason = change.reason.trim();
  if (!reason) throw new Error("Nhật ký phải có lý do thay đổi.");

  await transaction.orm.public.AuditLog.create({
    actorId, action, entityType, entityId, oldValue, newValue, reason,
    // Mặc định now() của CSDL là lúc mở giao dịch, làm sai thứ tự khi hai giao dịch chồng nhau.
    createdAt: new Date(),
  });
}

/**
 * Các thay đổi của một đối tượng, mới nhất trước.
 * Không tự kiểm tra quyền: nơi gọi phải kiểm tra người xem được đọc đối tượng này.
 */
export async function listChanges(database: Pick<typeof db, "orm">, { entityType, entityId }: AuditedEntity) {
  return database.orm.public.AuditLog.where({ entityType, entityId })
    .orderBy([(log) => log.createdAt.desc(), (log) => log.id.desc()])
    .select("id", "action", "oldValue", "newValue", "reason", "createdAt")
    .include("actor", (actor) => actor.select("id", "username", "role", "unitId"))
    .all();
}
