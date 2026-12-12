import ThemeToggle from "@/components/ThemeToggle";
import Year from "@/components/Year";

export default function WritingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="frame">
      <div className="cell writing">{children}</div>
      <footer className="cell writing-footer">
        <span>© <Year /> Agrim Jaimini</span>
        <ThemeToggle />
      </footer>
    </main>
  );
}
