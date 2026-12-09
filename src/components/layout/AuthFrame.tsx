import { Fingerprint, LockKeyhole, ShieldCheck } from "lucide-react";
import { Outlet } from "react-router-dom";

export function AuthFrame() {
  return (
    <main className="auth-layout">
      <aside className="auth-aside">
        <div className="auth-brand"><span className="admin-brand-mark"><ShieldCheck size={24} aria-hidden /></span><span>HiRotoli</span></div>
        <div className="auth-illustration" aria-hidden>
          <div className="auth-orbit auth-orbit-outer" />
          <div className="auth-orbit auth-orbit-inner" />
          <div className="auth-shield-tile"><ShieldCheck size={65} strokeWidth={1.25} /></div>
          <span className="auth-satellite auth-satellite-top"><Fingerprint size={23} strokeWidth={1.6} /></span>
          <span className="auth-satellite auth-satellite-bottom"><LockKeyhole size={21} strokeWidth={1.6} /></span>
        </div>
        <div className="auth-aside-copy">
          <p>Staff workspace</p>
          <span>Moderation, community operations, and account support.</span>
        </div>
      </aside>
      <section className="auth-main">
        <div className="auth-mobile-brand"><ShieldCheck size={23} aria-hidden /> HiRotoli</div>
        <div className="auth-content"><Outlet /></div>
      </section>
    </main>
  );
}
