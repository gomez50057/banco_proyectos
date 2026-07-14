import "./globals.css";
import Providers from "./providers";
import AppShell from "./app-shell";

export const metadata = {
  title: "BANCO DE PROYECTOS HIDALGO",
  description: "Banco de Proyectos Hidalgo",
  icons: {
    icon: "/img_banco/favicon.ico",
    shortcut: "/img_banco/favicon.ico",
    apple: "/img_banco/favicon.ico",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="es" suppressHydrationWarning>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
