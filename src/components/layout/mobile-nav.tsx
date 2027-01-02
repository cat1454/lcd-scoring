"use client";

import { Menu, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { type MouseEvent, type ReactNode, useEffect, useRef, useState } from "react";

import { findActiveItem, type Role } from "@/config/navigation";
import { cn } from "@/lib/utils";

const DRAWER_ID = "menu-chinh";
const FALLBACK_TITLE = "Chấm điểm thi đua";

/** Tên hiện trên thanh đầu trang ở điện thoại: mục menu đang mở, không khớp mục nào thì tên hệ thống. */
export function mobileBarTitle(role: Role, pathname: string): string {
  return findActiveItem(role, pathname)?.label ?? FALLBACK_TITLE;
}

interface MobileNavProps {
  role: Role;
  /** Logo nhỏ đầu thanh. */
  logo: ReactNode;
  /** Dòng bước hiện tại thu gọn, dưới thanh đầu trang. */
  stepLine: ReactNode;
  /** Nội dung menu bên: năm học, menu, thẻ bước, thẻ tài khoản. */
  children: ReactNode;
}

/** Chặn cuộn và không để phím Tab đi vào nội dung phía sau ngăn kéo. */
export function lockPage(page: Document) {
  const previousOverflow = page.body.style.overflow;
  const background = page.querySelectorAll<HTMLElement>("[data-menu-background]:not([inert])");
  page.body.style.overflow = "hidden";
  background.forEach((item) => (item.inert = true));
  return () => {
    page.body.style.overflow = previousOverflow;
    background.forEach((item) => (item.inert = false));
  };
}

function useDrawer() {
  const [open, setOpen] = useState(false);
  const openButton = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const trigger = openButton.current;
    closeButton.current?.focus();
    const desktop = window.matchMedia("(min-width: 48rem)");
    const onResize = () => setOpen(false);
    desktop.addEventListener("change", onResize);
    const restore = lockPage(document);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      desktop.removeEventListener("change", onResize);
      restore();
      trigger?.focus();
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function close() {
    setOpen(false);
  }

  /** Bấm một liên kết trong ngăn kéo thì đóng lại, để trang mới hiện ngay. */
  function closeOnLink(event: MouseEvent<HTMLElement>) {
    if (open && event.target instanceof Element && event.target.closest("a")) setOpen(false);
  }

  return { open, setOpen, openButton, closeButton, close, closeOnLink };
}

/**
 * Menu bên của khung. Từ màn `md` trở lên là cột cố định bên trái như cũ. Dưới `md` thu thành thanh đầu trang
 * có nút mở ngăn kéo, để nội dung trang nằm ngay dưới thanh thay vì dưới cả menu.
 */
export function MobileNav({ role, logo, stepLine, children }: MobileNavProps) {
  const { open, setOpen, openButton, closeButton, close, closeOnLink } = useDrawer();
  const title = mobileBarTitle(role, usePathname());
  return (
    <>
      <div data-menu-background="" className="sticky top-0 z-30 border-b bg-background md:hidden">
        <div className="flex h-14 items-center gap-2.5 px-3">
          {logo}
          <p className="min-w-0 flex-1 truncate font-bold">{title}</p>
          <button
            ref={openButton}
            type="button"
            aria-label="Mở menu"
            aria-expanded={open}
            aria-controls={DRAWER_ID}
            onClick={() => setOpen(true)}
            className="flex size-10 items-center justify-center rounded-lg text-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Menu className="size-5" aria-hidden />
          </button>
        </div>
        {stepLine}
      </div>
      {open && <div aria-hidden className="fixed inset-0 z-40 bg-foreground/30 md:hidden" onClick={close} />}
      <aside
        id={DRAWER_ID}
        aria-label="Menu"
        role={open ? "dialog" : undefined}
        aria-modal={open || undefined}
        onClick={closeOnLink}
        className={cn(
          "flex flex-col gap-5 bg-background px-3.5 py-5 md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0 md:overflow-y-auto",
          "max-md:fixed max-md:inset-y-0 max-md:left-0 max-md:z-50 max-md:w-[min(18rem,85vw)] max-md:overflow-y-auto max-md:shadow-xl max-md:transition-transform",
          !open && "max-md:invisible max-md:-translate-x-full",
        )}
      >
        <button
          ref={closeButton}
          type="button"
          aria-label="Đóng menu"
          onClick={close}
          className="absolute top-4 right-3 flex size-9 items-center justify-center rounded-lg text-muted-foreground outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring md:hidden"
        >
          <X className="size-5" aria-hidden />
        </button>
        {children}
      </aside>
    </>
  );
}
