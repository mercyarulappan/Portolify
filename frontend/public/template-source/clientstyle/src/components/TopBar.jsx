import Button from "../../Button.jsx";

export default function TopBar({ onToggleSidebar }) {
  return (
    <header className="top">
      <Button className="top__menu" onClick={onToggleSidebar} aria-label="Toggle collections">☰</Button>
      <span className="top__logo"><i /> Portfolio API</span>
      <span className="top__ws">My Workspace <b>/</b> v1</span>
      <span className="top__env"><i className="top__dot" /> Open to work</span>
    </header>
  );
}
