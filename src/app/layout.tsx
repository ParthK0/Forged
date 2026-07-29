import "@/styles/globals.css";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import CmdKQuickAdd from "@/components/layout/CmdKQuickAdd";

export const metadata = {
  title: "Forged — Personal Productivity & Visual Task Decomposition",
  description: "High-performance productivity app with hierarchical task trees, visual roadmap, and sound engine.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <Sidebar />
          <div className="main-content">
            <Header />
            <main className="page-container">{children}</main>
          </div>
        </div>
        <CmdKQuickAdd />
      </body>
    </html>
  );
}
