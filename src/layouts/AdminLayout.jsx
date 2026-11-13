import { useEffect, useRef, useState } from "react";
import AdminIcon from "../features/admin/AdminIcon.jsx";
import DemoNotice from "../features/admin/DemoNotice.jsx";
import Sidebar from "./admin/Sidebar.jsx";
import Topbar from "./admin/Topbar.jsx";

export default function AdminLayout({ route, title, mainRef, children }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dialog = useRef(null);
  const toggle = useRef(null);
  const closeMenu = () => dialog.current?.close();

  useEffect(() => {
    closeMenu();
  }, [route]);
  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.current.showModal();
    const media = window.matchMedia("(min-width: 1000px)");
    const resize = () => { if (media.matches) closeMenu(); };
    media.addEventListener("change", resize);
    return () => {
      document.body.style.overflow = previousOverflow;
      media.removeEventListener("change", resize);
    };
  }, [menuOpen]);

  return (
    <div className="admin-shell">
      <a className="admin-skip" href="#admin-main" onClick={event => { event.preventDefault(); mainRef.current?.focus(); }}>Skip to admin content</a>
      <div className="admin-desktop-sidebar"><Sidebar path={route} /></div>
      <div className="admin-workspace">
        <Topbar title={title} toggleRef={toggle} menuOpen={menuOpen} onOpenMenu={() => setMenuOpen(true)} />
        <main className="admin-main" id="admin-main" ref={mainRef} tabIndex={-1}>
          <DemoNotice compact>{["/admin/organizers", "/admin/tournaments", "/admin/registrations", "/admin/teams", "/admin/matches"].includes(route) ? "Temporary browser-local management data. Changes persist here only; frontend access checks are not production security." : null}</DemoNotice>
          {children}
          <div className="admin-workspace-footer"><span>SK TOURNA <span aria-hidden="true">/</span> Organizer workspace</span><span>Barangay Manga, Matanao</span></div>
        </main>
      </div>
      <dialog id="admin-mobile-navigation" ref={dialog} className="admin-mobile-menu" aria-label="Admin menu" onClose={() => setMenuOpen(false)} onClick={event => { if (event.target === event.currentTarget) closeMenu(); }}>
        <button className="admin-icon-button admin-menu-close" aria-label="Close admin navigation" onClick={closeMenu}><AdminIcon name="close" /></button>
        <Sidebar path={route} onNavigate={closeMenu} />
      </dialog>
    </div>
  );
}
