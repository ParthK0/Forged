import "@/styles/globals.css";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import CmdKQuickAdd from "@/components/layout/CmdKQuickAdd";
import { ForgedDataProvider } from "@/context/ForgedDataContext";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ToastProvider } from "@/context/ToastContext";

export const metadata = {
  title: "Forged — Personal Productivity & Visual Task Decomposition",
  description: "High-performance productivity app with hierarchical task trees, visual roadmap, and sound engine.",
  icons: {
    icon: "/logo.png",
    apple: "/logo.png",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <ErrorBoundary>
          <ToastProvider>
            <ForgedDataProvider>
              <div className="app-shell">
                <Sidebar />
                <div className="main-content">
                  <Header />
                  <main className="page-container">{children}</main>
                </div>
              </div>
              <CmdKQuickAdd />
            </ForgedDataProvider>
          </ToastProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
